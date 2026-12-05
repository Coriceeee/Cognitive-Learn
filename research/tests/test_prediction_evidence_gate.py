import json
import tempfile
import unittest
from pathlib import Path

from research.src.prediction_evidence_gate import inspect, VERSION


class PredictionEvidenceGateTests(unittest.TestCase):
    def test_absent_observational_cohort_is_not_evaluable_not_a_fake_zero_result(self):
        with tempfile.TemporaryDirectory() as tmp:
            report = inspect(Path(tmp))
        self.assertEqual(report["gateVersion"], VERSION)
        self.assertEqual(report["status"], "NOT_EVALUABLE")
        self.assertIsNone(report["metrics"])
        self.assertFalse(report["modelPromotionAllowed"])
        self.assertIn("synthetic or external", " ".join(report["blockers"]))

    def test_partial_intake_is_blocked(self):
        with tempfile.TemporaryDirectory() as tmp:
            Path(tmp, "cohort.csv").write_text("participant_id\n", encoding="utf-8")
            report = inspect(Path(tmp), acknowledge_reviewed_source=True)
        self.assertEqual(report["status"], "BLOCKED")
        self.assertIsNone(report["metrics"])

    def test_source_review_acknowledgement_is_required_before_reading_cohort(self):
        with tempfile.TemporaryDirectory() as tmp:
            Path(tmp, "cohort.csv").write_text("private rows are not printed", encoding="utf-8")
            Path(tmp, "manifest.json").write_text("{}", encoding="utf-8")
            report = inspect(Path(tmp), acknowledge_reviewed_source=False)
        self.assertEqual(report["status"], "BLOCKED")
        self.assertIn("explicit human acknowledgement", " ".join(report["blockers"]))

    def test_synthetic_fixture_is_never_eligible(self):
        import hashlib
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            raw = b"participant_id,data_scope,research_allowed,t0_time,feature_available_at,t1_time,gpa_t0,study_hours_week,completion_rate,gpa_t1\n"
            (root / "cohort.csv").write_bytes(raw)
            manifest = {
                "schema": "cla.longitudinal.adaptive-ml.v1",
                "source_sha256": hashlib.sha256(raw).hexdigest(),
                "dataset_version": "UNIT_TEST_ONLY",
            }
            (root / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
            report = inspect(root, acknowledge_reviewed_source=True)
        self.assertEqual(report["status"], "BLOCKED")
        self.assertIn("never eligible", " ".join(report["blockers"]))

    def test_manifest_hash_mismatch_blocks_without_exposing_rows(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "cohort.csv").write_text("private row content", encoding="utf-8")
            (root / "manifest.json").write_text(json.dumps({"schema": "cla.longitudinal.adaptive-ml.v1", "source_sha256": "wrong"}), encoding="utf-8")
            report = inspect(root, acknowledge_reviewed_source=True)
        self.assertEqual(report["status"], "BLOCKED")
        self.assertNotIn("private row content", json.dumps(report))


if __name__ == "__main__":
    unittest.main()
