# CLA Research — structure and execution status

Nguồn code hiện hành: CP30 chat-readability source. Research assets are separate from the React/Vite app.

- `registry/`: source/model/license registers and data cards. A listed source is not automatically approved for every use.
- `protocol/`: research scope, validation protocol and candidate SAP. The SAP candidate is not frozen or approved.
- `data/synthetic_demo/`: synthetic fixtures for technical tests only; never use them to train/evaluate student outcomes.
- `data/external/`: intake instructions only. Raw datasets are not committed.
- `src/`: reproducible Python analysis and data-scope scripts.
- `tests/`: technical tests for gates and leakage-aware scripts.
- `benchmarks/`: 120-case LLM inventory, draft only; no gold review/model evaluation yet.
- `evidence/`: machine-readable validation results and technical evidence; not human-subject results.
- `logs/`: templates/readme for append-only decision, negative-result, AI-usage and contribution logs.

## Data scope gate

```bash
python research/src/audit_dataset.py --input research/data/synthetic_demo/scope_gate_smoke.csv --output research/evidence/DATA_SCOPE_GATE_SMOKE_RESULT.json
python -m unittest discover -s tests -p "test_research_scope.py" -v
```

Expected: `BLOCKED`, eligible=0 because every row is synthetic/demo. This is a successful privacy/validity gate, not a missing model result to work around.

## LLM benchmark inventory

```bash
python research/src/validate_benchmark.py
```

This validates 120 draft case IDs and module counts only. It does not evaluate a model.

## External Hugging Face baseline (UCI Student Performance)

The UCI Student Performance mirror is CC BY 4.0 and may be used for an external-domain methods baseline with attribution. It is not Vietnamese CLA outcome evidence. Download files manually using the instructions in `data/external/README.md`, pin the full HF commit SHA, record SHA-256 and review the license before running.

```bash
python research/src/baseline_uci_student_performance.py \
  --input research/data/external/uci_student_performance/student-mat.csv \
  --subject math \
  --source-revision FULL_HF_COMMIT_SHA \
  --source-verified \
  --output research/evidence/uci_math_external_baseline.json
```

Run `student-mat.csv` and `student-por.csv` separately. The script separates context/behavior-only, +G1, and +G1+G2 information cutoffs; it does not mix subjects. Its 100-row technical floor is not a power calculation. The output must be labelled external-domain feasibility only.

```bash
python -m unittest discover -s research/tests -p "test_uci_baseline.py" -v
```

## Research boundaries

- Do not use CLA Firestore student records until lawful basis, consent/assent, pseudonymization, retention and access review are verified.
- Keep T (technical), S (synthetic), O (observational) and E (external) evidence separate.
- Do not report psychometric validity, ML performance, Adaptive effectiveness or causal effects without eligible outcomes and an approved design.

## Closed-loop synthetic technical replay

```bash
node --experimental-strip-types research/src/closed_loop_replay_demo.mjs
node --experimental-strip-types --test research/tests/closed_loop_replay_demo.test.mjs
```

This runs the current Orion strategy engine through eight traceable demo stages. Every input and the outcome are synthetic; the outcome is marked `SIMULATED_NOT_OBSERVED`, `dataScope=synthetic`, and `complete=false`. It is not persisted to Firestore and is not a learning-effectiveness result.


## CLA prediction outcome readiness gate (CP115)

Run:

```bash
python research/src/prediction_evidence_gate.py
python -m unittest research.tests.test_prediction_evidence_gate -v
```

The current committed report is NOT_EVALUABLE because no approved observational CLA cohort is present in the private intake. The gate emits no metrics and never promotes a model. Synthetic/demo fixtures and external Hugging Face/UCI datasets cannot substitute for CLA student outcomes. Only after source rights, consent/assent, retention, instrument and protocol review may a reviewer explicitly acknowledge the intake for a READY_FOR_INDEPENDENT_REVIEW status.


## Pinned Hugging Face external ML comparison (CP116)

The workflow `.github/workflows/cla-hf-external-benchmark.yml` retrieves the two public files at the immutable revision in the fetch script, validates row counts/schema/license metadata and runs Ridge, Random Forest and XGBoost comparisons. It uploads only the source manifest and aggregate JSON reports; raw CSV files stay in the ephemeral runner's gitignored private directory and are never committed or uploaded.

Run locally after reviewing the CC BY 4.0 attribution:

```bash
python -m pip install -r research/requirements-cp82-ml.txt
python research/huggingface/uci_student_performance/fetch_eval.py --accept-cc-by-4.0 --evaluate
python research/src/uci_ml_comparison.py --acknowledge-source-rights
python -m unittest research.tests.test_uci_ml_comparison -v
```

This is E_EXTERNAL method-feasibility evidence only. Predictor-signature grouping does not establish participant-level separation because the public files contain no participant ID. Results must not be presented as Vietnamese THPT/CLA performance or causal effects. Public UI export remains disabled until independent review.


### CP118 — Human review required before public external-evidence export

The external benchmark workflow prepares a PENDING review packet bound to the exact aggregate SHA-256, pinned HF revision and per-subject source hashes. Public export is blocked unless a human reviewer completes every checklist item, supplies a traceable approval reference and uses the required reviewer role. The review JSON is not a cryptographic signature; the school/research team remains responsible for retaining the underlying signed approval record.

```bash
python research/src/uci_ml_comparison.py --acknowledge-source-rights --prepare-review
# After independent human review, preserve the completed file in the private intake:
python research/src/uci_ml_comparison.py --acknowledge-source-rights --publish-reviewed
```

A PENDING template is never sufficient for publication. Do not commit the private review file or raw dataset.


## CP140 — Immutable Research Evidence contract (not yet persisted)

See `docs/CP140_IMMUTABLE_RESEARCH_EVIDENCE.md` for the versioned snapshot/result contracts, SHA-256 integrity checks, research-only consent gate, and client-deny candidate Rules.

The current code validates and fingerprints records only. It does not write research records, create pseudonyms, verify guardian consent, or enroll students. Product consent (`researchConsent: false`) is never treated as research consent. Real-student research intake remains blocked until ethics, consent/assent, retention, withdrawal, privacy and server-access controls are approved.
