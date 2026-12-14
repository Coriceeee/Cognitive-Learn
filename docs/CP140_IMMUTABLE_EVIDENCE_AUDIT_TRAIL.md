# CP140 — Immutable Evidence & Research Audit Trail

**Baseline:** `cp139-noesis-evidence-record`  
**Baseline commit:** `9e180847c48cb9ee5dd2e33301dd82a52aa1ac72`  
**Branch:** `cp140-immutable-evidence-audit-trail`  
**Archive schema:** `cla-noesis-evidence-archive-v1`  
**Status:** IMPLEMENTED AS A GATED CANDIDATE — NOT ENABLED FOR PRODUCTION

## 1. Objective

CP140 adds a versioned, hash-linked archive contract for NOESIS results. It is the next step after CP139's session-only viewer:

`server-confirmed current profile → NOESIS input snapshot → CognitiveEngine result → immutable record hash → read-back integrity check`

The increment includes a paired erasure receipt so an owner can request deletion of a record and its input snapshot without permitting silent edits.

## 2. Source requirements

The Final Supplement Specification defines an Evidence Record with result ID/type, input snapshot ID, engine/version, formula/model, factors/weights, confidence/uncertainty, evidence references, creation time and limitations.

The Research Validation Master Protocol expands the record with participant pseudonym, dataset/feature/model versions, source versions, code commit hash, UTC timestamp and human override. It also requires immutable raw data, versioned transformations, consent/assent, retention and withdrawal controls, and a reproducible run manifest.

CP140 implements the available NOESIS product evidence path only. It does not claim the full research schema is complete.

## 3. Product evidence is not research participation

Every CP140 archive document is fixed to:

- `purpose = PRODUCT_EXPLANATION`
- `researchConsent = false`
- `researchUse = NOT_AUTHORIZED`
- `dataScope = student | demo`

The existing student consent contract is product consent only. It explicitly does not verify a guardian, create research assent, or authorize research participation. CP140 does not change that contract and does not add students to a research cohort.

Demo records remain explicitly `dataScope=demo`. They must not be mixed into a research dataset.

## 4. Storage layout

All documents are scoped below the authenticated owner's `users/{uid}` path:

| Collection | Purpose | Client mutation policy |
|---|---|---|
| `users/{uid}/noesis_evidence_records/{recordId}` | One immutable document containing the result and a separately identified `inputSnapshot` object | Create once; update denied |
| `users/{uid}/noesis_evidence_erasure_receipts/{recordId}` | Minimal receipt linking the erased record/snapshot hashes and user-request reason code | Create once; update/delete denied |

The input snapshot is a distinct, versioned object embedded inside the Evidence Record rather than a second Firestore document. This preserves its own snapshot ID and hash while avoiding a multi-document Rules evaluation that exceeded Firestore's 1,000-expression budget in the Emulator. The single Evidence Record is created once and cannot be updated by the client.

The result ID and record ID are the same random UUID. The embedded snapshot has its own UUID and also stores the paired record ID. The result contains the snapshot ID and snapshot hash. Both snapshot and result payloads are covered by their respective SHA-256 digests.

## 5. Integrity model

- JSON is normalized recursively with sorted object keys.
- Unsupported values (undefined, non-finite numbers, circular references, non-plain objects and unsafe property names) are rejected.
- SHA-256 is computed over the canonical snapshot payload and the canonical result payload.
- The server-generated `createdAt` timestamp is intentionally outside the client-computed hash. Firestore Rules require `createdAt == request.time`.
- On save, the client reads both documents back from the server and recomputes both hashes before returning `VERIFIED`.
- On history read, the client verifies the record hash, snapshot hash, IDs, scope and cross-reference.

Firestore Rules check that ID/hash fields have the expected lengths and that the document schema/scope is allowed; they do not recompute SHA-256. The application recomputes the digest after server read-back. This split keeps the Rules expression budget within Firestore's limit. The client builder generates UUIDs and lowercase hexadecimal SHA-256 strings, but Rules do not independently attest their character-level format.

A matching hash demonstrates that the archived payload has not changed relative to the stored digest. It is **not** a digital signature, does not prove the student's self-report is true, does not prove the source was independently verified, and does not prevent a privileged Admin SDK process from changing data outside Firestore Rules.

## 6. Data minimization

The archive builder takes only the current NOESIS evidence view. It persists:

- The seven indicator values and status.
- Production input values in a fixed 24-slot numeric array, identified by `inputFieldSchemaVersion`; each indicator stores a numeric source-field bitmask that maps to the same fixed schema. No free-form field names or text are stored in the snapshot.
- The production mapping and NOESIS specification versions.
- Composite output and factor contributions only when the existing trace is `TRACE_MATCH`.
- Uncertainty as `NOT_CALIBRATED`, never as a probability.
- Fixed limitation codes and evidence reference codes.

It does not persist student name, class, email, Firebase UID, student ID, arbitrary free text, source notes or profile objects. The owner UID is represented by the Firestore path, not duplicated in the document body.

The input values are still personal educational data. Owner-scoped access and the release gate remain mandatory.

## 7. Erasure and retention

A user-requested erasure is an atomic batch:
1. Create one append-only erasure receipt under the record ID.
2. Delete the single Evidence Record document, which also removes its embedded input snapshot.

Candidate Rules allow those two deletes only when the matching receipt is created in the same batch and its IDs/hashes match the existing documents. The erasure operation does not require the content hash to verify first: an owner must still be able to delete a record whose integrity check has failed. It requires the owner/scope and linked ID/hash metadata to be present so the minimal receipt can identify the record. The receipt records the stored digest values; it does not certify that the payload is valid.

The receipt contains no raw input values or result score.

This verifies deletion from the Firestore primary documents at read-back time only. It does not prove deletion from backups, exports, browser downloads, logs or other external copies.

**Retention is not yet approved.** CP140 does not invent a retention duration or backup schedule. Until the project owner/privacy reviewer approves retention, backup expiry, account closure and erasure procedures, archive writes remain disabled.

## 8. Version and reproducibility fields

- `mappingVersion`: actual CognitiveAdapter mapping version.
- `specificationVersion` / `featureVersion`: NOESIS specification version.
- `codeCommitHash`: included only when the build supplies a valid 40- or 64-character Git hash. GitHub Actions now injects `github.sha` into the verification build. A Vercel build still needs its own reviewed environment configuration.
- `datasetVersion`: `null`; no dataset registry is currently attached to this product result.
- `modelVersion`: `null`; this path records the deterministic CognitiveEngine proxy, not a trained ML model.
- `humanOverride`: `null`; no override workflow is connected to this result.

A record without a dataset version is not a research-grade reproducibility artifact.

## 9. Security and release gates

The new candidate is stored in `firestore.rules.CANDIDATE_CP140`. The isolated local Emulator config is `firebase.emulator.cp140.json`.

The repository's default `firebase.json` is deliberately unchanged and does not select this candidate. No Firebase Rules deployment is performed by CP140.

The code-level release gate is hard-closed:

`ARCHIVE_RELEASE_APPROVED = false`

Setting an environment variable alone cannot enable writes. Before a separate release increment may open this gate, all of the following must be evidenced:

1. Firestore Emulator tests pass against `firestore.rules.CANDIDATE_CP140`.
2. The actual deployed Firebase Rules are identified and reviewed; they must match the reviewed policy.
3. Product-consent and account-scope behavior passes on staging.
4. A retention, backup expiry, account closure and erasure SOP is approved.
5. A privacy/security review approves the stored input values and access model.
6. A separate research-consent/guardian/assent/ethics process exists before any research use.
7. The deployed build records a real code commit hash; missing dataset versions remain explicit.

## 10. Code map

- `src/lib/noesisEvidenceArchive.ts`: canonical JSON, SHA-256, snapshot/result schema, builder and verifier.
- `src/lib/noesisEvidenceArchiveRepository.ts`: owner checks, product-consent check, single-document create, server read-back, bounded history read and receipt-backed erasure.
- `src/lib/buildProvenance.ts`: validates an injected Git commit hash.
- `src/page/noesis/components/NoesisEvidenceArchivePanel.tsx`: student-facing archive panel, currently locked.
- `src/page/noesis/components/NoesisEvidenceRecord.tsx`: integrates archive panel into the existing NOESIS evidence view.
- `src/page/lumen/LumenPage.tsx`: passes authenticated UID and server-confirmed data scope.
- `firestore.rules.CANDIDATE_CP140`: owner-scoped append-only rules and receipt-backed erasure rules for the embedded-snapshot record.
- `firebase.emulator.cp140.json`: isolated local Emulator rules configuration.
- `tests/cp140-immutable-evidence.test.mjs`: canonicalization, privacy, schema, hash, missingness and linkage tests.
- `tests/cp140-firestore-rules-static.test.cjs`: static Rules/deployment-isolation contracts.
- `tests/firestore.rules.cp140.test.mjs`: local Emulator authorization suite.
- `src/styles/74-cp140-noesis-immutable-archive.css`: responsive archive panel styling.

## 11. Verification commands

Software contracts and static Rules checks:

```powershell
npm run test:cp140:archive
npm run test:cp140:rules:static
npm run check:layout
npm test
npm run build
```

Firestore Emulator authorization tests (run only against the dedicated local emulator):

```powershell
firebase emulators:exec --project demo-cla-cp140-evidence --config firebase.emulator.cp140.json --only firestore "npm run test:cp140:rules:emulator"
```

The Emulator test command requires Firebase CLI to be installed locally. It must not be pointed at a real Firebase project.

CI success for the schema/static tests and build is not a substitute for the Emulator authorization suite, deployed Rules review, privacy approval or research ethics approval.

## 12. Explicit non-goals

- No production Firestore Rules activation or deployment.
- No archive write is enabled in the website.
- No research consent is collected or inferred.
- No data is exported to a research cohort.
- No change to SCI/MAS/CSL/CRI formulas, thresholds or model behavior.
- No claim of psychometric validity, prediction accuracy, causal effect or independently verified input.
- No merge to `main`, Vercel deployment or Firebase deployment.
