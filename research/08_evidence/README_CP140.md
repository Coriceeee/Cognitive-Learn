# CP140 — Evidence Record v1 schema

**Status:** DRAFT / NOT ENABLED / NOT APPROVED FOR STUDENT DATA.

The adjacent `evidence_record.schema.json` is a proposed contract. It aligns the field vocabulary in:

- `COGNITIVE_LEARN_RESEARCH_VALIDATION_MASTER_PROTOCOL.docx`, section 26.1 and the Evidence Record requirements in section 12;
- `COGNITIVE_LEARN_FINAL_SUPPLEMENT_SPEC.docx`, section 4 and its Evidence Record table;
- CP139's current NOESIS session-view boundary.

## 1. Field mapping

| Schema field | Source requirement |
|---|---|
| `resultId`, `resultType` | Master Protocol EvidenceRecord template |
| `participantPseudonym`, `consentRef` | Master Protocol pseudonymization and consent/assent requirements |
| `inputSnapshotId`, `inputSnapshotHash` | Immutable input snapshot and CP140 integrity extension |
| `engine`, `formulaOrModel`, `datasetVersion`, `featureVersion`, `modelVersion`, `codeCommitHash` | Full lineage/versioning and reproducibility |
| `output`, `probabilityCalibrationRef`, `uncertainty` | Separate score/probability/confidence/uncertainty; probability only when calibrated |
| `factors`, `evidenceRefs`, `limitations`, `sourceVersions` | Explanation, provenance and limitation statement |
| `humanOverride` | Human-in-the-loop decision trail |
| `integrityHash`, `previousRecordHash` | CP140 tamper-evidence extension |

The `evidenceClass` values are T (technical), S (synthetic/demo), O (observational participant data), and E (external). Only O records may carry a participant pseudonym and research consent reference. Demo/synthetic evidence must never be represented as participant observations.

## 2. Integrity semantics

- `inputSnapshotHash` is the SHA-256 digest of a canonical serialization of the exact allowlisted input snapshot.
- `integrityHash` is the SHA-256 digest of the canonical immutable record envelope, excluding the `integrityHash` field itself.
- The proposed version is `cla-json-c14n-v1`, implemented in `functions-privacy/src/evidenceIntegrity.mjs`. It sorts plain-object keys by JavaScript UTF-16 code-unit order, preserves array order, normalizes negative zero to zero, uses JSON primitive serialization, and rejects non-finite numbers, undefined, BigInt, functions, symbols, dates/non-plain objects, sparse arrays, accessors, cycles and unpaired UTF-16 surrogates. Do not describe this as RFC 8785/JCS. Cross-language golden vectors and independent review are still required before production use.
- A hash can detect a changed payload when recomputed against a trusted digest. It does not prove that the source data was true, independently verified, consented, scientifically valid or causally meaningful.
- `previousRecordHash` is optional. Do not implement a chain until transaction ordering, concurrent writes, recovery and verification are tested.

## 3. Privacy boundaries

- No raw name, email, phone, school class, student UID, full transcript or free-form chat belongs in this schema.
- The identity-to-pseudonym map must be stored separately with stricter authorization.
- Do not expose participant pseudonyms in public reports or client-side query parameters.
- A pseudonymized record remains sensitive and must have access, retention and withdrawal controls.
- For evidence classes T/S/E, both participant and consent references are null. For O, both are required.

## 4. Probability and human override

- `output.probability` must be null unless an outcome-labelled model has passed the prespecified validation and calibration gate. A numeric probability requires a calibration evidence reference.
- `uncertainty.type = NOT_CALIBRATED` means no calibrated confidence is available; do not render a placeholder as 0%.
- Store factors/weights/attributions only when the production trace and explanation method support them. Do not interpret feature importance as causal effect.
- Human override records who acted by protected reference, why, when, and the before/after values. Never put an actor's name or account UID in a research export.

## 5. Storage is deliberately not implemented

This schema does not authorize writes. No Firestore collection, client write path, API endpoint, consent registry, participant pseudonymization service or Research/Admin UI is created by this commit.

The existing CP139 view remains `LIVE_SESSION_VIEW / NOT_PERSISTED`. The existing `pipeline_evidence` is a technical lineage record and must not be repurposed.


## 6. Integrity helper (implementation draft)

`functions-privacy/src/evidenceIntegrity.mjs` contains pure Node.js hashing helpers:

- `canonicalizeEvidenceValue(value)`
- `computeSha256(value)`
- `computeEvidenceIntegrityHash(record)`
- `verifyEvidenceIntegrityHash(record)`

The helper has no Firestore dependency and performs no writes. The record hash excludes only `integrityHash`; all other envelope fields, including schema and canonicalization versions, remain covered. Hash verification detects payload changes relative to a trusted stored digest; it is not authentication, source verification or a digital signature.

Run `node --test tests/cp140-evidence-integrity.test.mjs` in the project environment. Tests have been authored but must be executed before this helper is marked PASS. A production implementation also requires schema validation, trusted server-side metadata, authorization, idempotency, storage preconditions and withdrawal/retention controls.
