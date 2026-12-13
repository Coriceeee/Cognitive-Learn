# CP139 — NOESIS Evidence Record & Explainability Experience

**Baseline:** `cp138-noesis-transparency`  
**Branch:** `cp139-noesis-evidence-record`  
**View model version:** `cla-noesis-evidence-view-v1`  
**Specification version:** `cla-noesis-transparency-v1`

## 1. Objective

Provide a student-facing, read-only Evidence Record viewer for one current NOESIS result. The viewer makes the path visible:

`current input fields → production proxy calculation → composite factors → output → limitations`

This increment implements the viewer and a validated in-memory view model. It does **not** claim to implement a complete immutable research Evidence Record.

## 2. Source alignment

The viewer follows the Final Supplement Specification's Explainability & Evidence Layer: important results should be explainable through input snapshot, factors, engine/version, uncertainty, limitations and evidence references.

It also follows the Research Validation Master Protocol's Evidence Record concept. The protocol's full schema includes identifiers and version fields such as result ID, input snapshot ID, dataset version, model/engine version, factors, uncertainty, evidence references, code commit hash, timestamp and human override.

CP139 deliberately leaves fields unavailable when the current production result does not carry them. It does not invent a snapshot ID, dataset version, commit hash, participant pseudonym or calibrated confidence.

## 3. What the current viewer displays

- Composite output and whether the production engine says a score is available.
- Whether the composite formula trace is an exact match. Factor contributions are shown only when `explainCognitiveComposite` returns `TRACE_MATCH`.
- All seven indicator states: available, missing, derived, direct stored value, legacy source metadata unavailable or inconsistent metadata.
- Source label, source field names, values, units, production formula and notes when those values are present in the current vector.
- Research-only fields are identified as not being used by the production adapter.
- Mapping version, NOESIS specification version, vector-generation timestamp and scientific status.
- Missingness, uncertainty and explicit limitations.

The viewer reads the current `CognitiveResult` and its `vector.sourceDetails`. It does not fall back to current profile fields to reconstruct a historical result when source metadata is absent; that could falsely attribute a newer input to an older score.

## 4. What the viewer does not claim

| Field / property | Current treatment |
|---|---|
| Record ID | `null`; no identifier is fabricated |
| Input snapshot ID | `null`; no immutable snapshot exists in this flow |
| Persistence | `NOT_PERSISTED`; session-only view |
| Dataset version | `null`; not attached to this production result |
| Code commit hash | `null`; not attached to this production result |
| Confidence | `NOT_CALIBRATED`; engine placeholder 0 is not displayed as 0% |
| Source verification | `NOT_INDEPENDENTLY_VERIFIED`; saved/self-reported data is not assumed to be independently verified |
| Trend | `UNKNOWN` from a single current vector |

A source field's presence is not evidence that the student response is accurate or independently verified. A directly stored proxy is not a validated measurement. A derived field is not a causal explanation.

## 5. Privacy and data handling

- No new Firestore collection, write, security rule or retention policy is introduced.
- The viewer performs no persistence and makes no external AI request.
- It does not render student name, class, account UID or student ID in the Evidence Record.
- Numeric fields already present in the current cognitive vector are rendered with their source labels and units.
- A legacy record without source metadata is labelled as such; current ORIGO values are not substituted into its historical explanation.
- No demo/synthetic record is presented as empirical student evidence.

## 6. Formula and trace integrity

The overall composite uses the existing production formula. CP139 does not alter weights or score calculation.

The viewer only displays factor contributions when the existing composite trace verifies:
- mapping version matches;
- required dimensions are available;
- top-level, vector and dimension values agree; and
- recomputed composite equals the displayed overall score.

If the trace is inconsistent or insufficient, the output may remain visible as the engine result, but the viewer withholds factor contributions and labels the trace status. It does not reverse-engineer a plausible decomposition.

## 7. Code map

- `src/lib/noesisEvidenceRecord.ts`: typed, privacy-minimized session view model and missingness/trace handling.
- `src/page/noesis/components/NoesisEvidenceRecord.tsx`: student-facing Evidence Record viewer.
- `src/page/lumen/LumenPage.tsx`: integrates the viewer into the existing NOESIS Evidence workspace.
- `src/styles/73-cp139-noesis-evidence-record.css`: responsive light/dark presentation.
- `src/styles.css`: registers CP139 styles.
- `tests/cp139-noesis-evidence-record.test.mjs`: trace, provenance, missingness, zero, legacy metadata, privacy and UI contracts.

## 8. Verification

```powershell
npm run test:cp139:noesis-evidence-record
npm run test:cp138:noesis-transparency
npm run check:layout
npm test
npm run build
```

CI success confirms software contracts and build behavior only. It does not validate SCI/MAS/CSL, the composite weights, prediction quality, intervention effectiveness or causal impact.

## 9. Remaining gate before immutable Evidence Records

A persisted research-grade record requires a separate approved increment covering:
1. a documented and versioned input snapshot source;
2. dataset and feature version registry;
3. immutable result and code/model version linkage;
4. student/parent consent and assent, access control, retention and withdrawal rules;
5. a pseudonymization and privacy review;
6. append-only storage and read-back verification;
7. audit tests proving records cannot be silently rewritten or misattributed.

Do not repurpose `pipeline_evidence`: it is a separate privacy-minimized technical-lineage record that intentionally excludes scores and outcomes.

## 10. Explicit non-goals

- No change to production cognitive formulas, weights or thresholds.
- No changes to Firebase schema, Firestore Rules, Auth, data retention or student profile.
- No claim that this session viewer is an immutable or research-grade Evidence Record.
- No calibrated confidence, probability, validity or reliability claim.
- No merge to `main`, Vercel deployment or Firebase deployment.
