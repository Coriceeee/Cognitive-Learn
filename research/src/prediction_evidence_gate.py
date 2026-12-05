"""CP115: strict readiness gate for approved CLA longitudinal prediction outcomes.

This gate never trains/evaluates a model. It validates eligibility and temporal
cohort structure, then emits READY_FOR_INDEPENDENT_REVIEW only.
"""
from __future__ import annotations
import argparse
import csv
import hashlib
import json
import math
import re
from datetime import datetime, timezone
from pathlib import Path

VERSION = "cla-prediction-outcome-gate-v1"
SCHEMA = "cla.longitudinal.adaptive-ml.v1"
COLUMNS = [
    "participant_id", "data_scope", "research_allowed", "t0_time",
    "feature_available_at", "t1_time", "gpa_t0", "study_hours_week",
    "completion_rate", "gpa_t1",
]
MIN_COUNTS = (60, 30, 30)  # Engineering gates, NOT a power calculation.
HORIZON_DAYS = (60, 180)
PLACEHOLDERS = {"", "TBD", "VERIFY", "PENDING", "UNKNOWN", "UNIT_TEST_ONLY"}


def sha(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()


def utc(value: str) -> datetime:
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z", value):
        raise ValueError("UTC timestamp required (seconds, Z)")
    return datetime.strptime(value, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)


def numeric(value: str, low: float, high: float) -> float:
    try:
        result = float(value)
    except (TypeError, ValueError):
        raise ValueError("Missing or invalid numeric field") from None
    if not math.isfinite(result) or not low <= result <= high:
        raise ValueError("Numeric field outside the approved range")
    return result


def base_report(status: str, blockers: list[str]) -> dict:
    return {
        "gateVersion": VERSION,
        "status": status,
        "evidenceClass": "O_NOT_PRESENT" if status == "NOT_EVALUABLE" else "O_PENDING_REVIEW",
        "cohortCounts": None,
        "excludedCutoffCrossings": None,
        "sourceSha256": None,
        "manifestSha256": None,
        "datasetVersion": None,
        "metrics": None,
        "modelPromotionAllowed": False,
        "claimScope": "NO_CLA_PREDICTION_VALIDITY_OR_EFFECTIVENESS_CLAIM",
        "blockers": blockers,
        "limitations": [
            "Cohort count thresholds are engineering gates, not a statistical power calculation.",
            "A passed intake gate is not model evaluation, independent review, or permission to deploy.",
            "Synthetic/demo and external datasets cannot substitute for CLA learner outcomes.",
        ],
    }


def inspect(raw_dir: Path, acknowledge_reviewed_source: bool = False) -> dict:
    cohort_path = raw_dir / "cohort.csv"
    manifest_path = raw_dir / "manifest.json"
    if not cohort_path.exists() and not manifest_path.exists():
        return base_report("NOT_EVALUABLE", [
            "No approved observational cohort is present in the private research intake.",
            "Do not replace missing CLA outcomes with synthetic or external benchmark rows.",
        ])
    if not cohort_path.exists() or not manifest_path.exists():
        return base_report("BLOCKED", ["The cohort CSV and its manifest must be supplied together."])
    if not acknowledge_reviewed_source:
        return base_report("BLOCKED", [
            "An explicit human acknowledgement of source rights, consent/assent, and retention review is required."
        ])

    try:
        raw = cohort_path.read_bytes()
        manifest_raw = manifest_path.read_bytes()
        manifest = json.loads(manifest_raw.decode("utf-8"))
        if not isinstance(manifest, dict):
            raise ValueError("Manifest must be a JSON object.")
        if manifest.get("schema") != SCHEMA or manifest.get("source_sha256") != sha(raw):
            raise ValueError("Manifest schema or cohort SHA-256 does not match.")
        dataset_version = manifest.get("dataset_version")
        if not isinstance(dataset_version, str) or any(token in dataset_version.lower() for token in ("test", "fixture", "synthetic", "demo")):
            raise ValueError("Synthetic/test/demo dataset versions are never eligible as observational evidence.")
        if manifest.get("approved_use") != "RESEARCH_ONLY" or manifest.get("data_scope") != "APPROVED_OBSERVATIONAL_ONLY":
            raise ValueError("Approved observational research source required.")
        required_refs = ("source_id", "source_url", "license", "permission_ref", "instrument_ref",
                         "protocol_ref", "retention_policy_ref", "reviewed_by", "reviewed_at")
        for key in required_refs:
            value = manifest.get(key)
            if not isinstance(value, str) or value.strip().upper() in PLACEHOLDERS or not value.strip():
                raise ValueError("Missing independent approval/provenance reference: " + key)
        reviewed_at = manifest.get("reviewed_at")
        if not isinstance(reviewed_at, str) or not reviewed_at.strip():
            raise ValueError("Missing source review date.")
        if manifest.get("feature_contract") != "T0_GPA_AND_PRE_T0_7D_SELF_REPORT_V1":
            raise ValueError("Feature contract must be reviewed and version-pinned.")
        if manifest.get("outcome_contract") != "NEXT_TERM_GPA_0_10_SAME_INSTRUMENT_V1":
            raise ValueError("Outcome contract must be reviewed and version-pinned.")

        cuts = [utc(manifest.get(key)) for key in ("calibration_start", "test_start", "observation_end")]
        if not cuts[0] < cuts[1] < cuts[2]:
            raise ValueError("Temporal cohort cutoffs are invalid.")

        rows_by_cohort = [0, 0, 0]
        excluded = 0
        seen = set()
        reader = csv.DictReader(raw.decode("utf-8-sig").splitlines())
        if reader.fieldnames != COLUMNS:
            raise ValueError("CSV header does not match the approved minimal schema.")
        for row in reader:
            if None in row or any(value is None or value == "" for value in row.values()):
                raise ValueError("Malformed row or missing value; missing must not be imputed to zero.")
            participant = row["participant_id"]
            if not re.fullmatch(r"[A-Za-z0-9_-]{8,80}", participant) or participant in seen:
                raise ValueError("Invalid or duplicate participant pseudonym.")
            seen.add(participant)
            if row["data_scope"] != "research" or row["research_allowed"] != "true":
                raise ValueError("Unapproved/non-research row found; quarantine before intake.")
            t0, feature_time, t1 = (utc(row[key]) for key in ("t0_time", "feature_available_at", "t1_time"))
            if not feature_time <= t0 < t1:
                raise ValueError("Feature timestamp must not occur after prediction time.")
            horizon = (t1 - t0).total_seconds() / 86400
            if not HORIZON_DAYS[0] <= horizon <= HORIZON_DAYS[1]:
                raise ValueError("Outcome horizon is outside the prespecified 60–180 day window.")
            numeric(row["gpa_t0"], 0, 10)
            numeric(row["study_hours_week"], 0, 168)
            numeric(row["completion_rate"], 0, 1)
            numeric(row["gpa_t1"], 0, 10)
            if t0 >= cuts[2]:
                raise ValueError("T0 falls outside the frozen observation window.")
            index = 0 if t0 < cuts[0] else 1 if t0 < cuts[1] else 2
            if t1 >= cuts[index]:
                excluded += 1
                continue
            rows_by_cohort[index] += 1

        if any(count < minimum for count, minimum in zip(rows_by_cohort, MIN_COUNTS)):
            raise ValueError("Temporal cohorts are below engineering minimums; empirical evaluation is not ready.")
        return {
            **base_report("READY_FOR_INDEPENDENT_REVIEW", []),
            "evidenceClass": "O",
            "cohortCounts": dict(zip(("train", "calibration", "test"), rows_by_cohort)),
            "excludedCutoffCrossings": excluded,
            "sourceSha256": sha(raw),
            "manifestSha256": sha(manifest_raw),
            "datasetVersion": dataset_version,
            "limitations": [
                "Counts are engineering gates, not a statistical power calculation.",
                "Independent reviewer must verify the source, consent, instrument equivalence, retention and protocol references.",
                "This report validates intake only; metrics remain null until the frozen evaluation pipeline is run and reviewed.",
                "No individual predictions, production model, probability or causal claim is authorized.",
            ],
        }
    except (UnicodeDecodeError, json.JSONDecodeError, OSError, ValueError, TypeError, KeyError) as exc:
        return base_report("BLOCKED", [str(exc)])


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--raw-dir", type=Path, default=Path(__file__).resolve().parents[1] / "data" / "raw_private" / "longitudinal_v4")
    parser.add_argument("--acknowledge-reviewed-source", action="store_true")
    parser.add_argument("--out", type=Path, default=Path(__file__).resolve().parents[1] / "evidence" / "CP115_PREDICTION_READINESS.json")
    args = parser.parse_args()
    report = inspect(args.raw_dir, args.acknowledge_reviewed_source)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    tmp = args.out.with_suffix(args.out.suffix + ".tmp")
    tmp.write_text(json.dumps(report, ensure_ascii=False, indent=2, allow_nan=False) + "\n", encoding="utf-8")
    tmp.replace(args.out)
    print("CP115_" + report["status"] + ": metrics=null; modelPromotionAllowed=false")
    return 2 if report["status"] == "BLOCKED" else 0


if __name__ == "__main__":
    raise SystemExit(main())
