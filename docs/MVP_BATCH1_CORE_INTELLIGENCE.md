# MVP Batch 1 — Core Intelligence (CP140–CP142)

## Scope

This branch implements the first large MVP batch without changing the six-module navigation, Firebase architecture, or production deployment state.

## CP140 — Career Intelligence

Implemented in:
- `src/lib/careerExploration.ts`
- `src/page/atlas/components/AtlasCareerExploration.tsx`

The career exploration output now separates:
1. Student self-reported interest (0–4, normalized to 0–100).
2. Same-semester academic evidence from ORIGO, only when all mapped subjects are present.
3. Example career areas to explore.
4. Skills the student can try developing.
5. Personal-condition reflection questions.
6. Explicit limitations.

The optional priority index remains a weighted exploration aid. It is not a validated career-fit scale, occupational assessment, or probability of success. Missing subject scores remain missing; non-applicable domains are not assigned a fabricated academic score. SCI/MAS/CSL are not used as career-fit probabilities.

## CP141 — National Admission Database

Implemented in:
- `src/data/officialAdmissionSources.ts`
- `src/lib/institutionDiscovery.ts`
- `src/page/atlas/components/OfficialAdmissionsExplorer.tsx`
- `src/lib/nationalCoverageAudit.ts`
- `tools/prepare_moet_directory_review.mjs`
- `tools/atlas_national_coverage.mjs`
- `docs/CP141_NATIONAL_DIRECTORY_IMPORT.md`

The UI distinguishes:
- Source years already represented in CLA (2024–2026).
- The 2027 planning/search option.
- The 2027 coverage slot, which currently has no verified record in the CLA registry.
- A partial 99-name discovery transcription.
- The Ministry portal's reported total of 405 units as of 2026-11-25.

The 405 units have **not** been imported as a verified local directory. The import tool accepts a CSV export, validates unit codes and names, rejects duplicates, and creates a review manifest. It never guesses local IDs or admission programmes. A declared-complete manifest remains labelled operator-declared and not independently verified; national coverage remains null until an appropriate independent denominator and review exist.

Vocational programme codes must be crosswalked against Thông tư 77/2026/TT-BGDĐT, effective 2026-12-01. Historical codes are not silently reused.

## CP142 — Aspiration Strategy

Implemented in:
- `src/lib/atlasAspirationDraftRepository.ts`
- `src/page/atlas/components/AtlasAspirationDraftEditor.tsx`
- `firestore.rules.CANDIDATE_CP142` (isolated aspiration candidate; frozen CP21 and CP31 baselines remain unchanged)
- `firebase.emulator.cp142.json`
- `tools/firestoreSecurityGateCP142.cjs`
- `tests/firestore.rules.cp142.test.mjs`
- `tests/cp142.rules.contract.test.cjs`

The 2026 worksheet is now explicitly historical/reference-only. Drafts are stored under the authenticated UID in `atlas_aspiration_drafts/{uid}`, with:
- server-backed load;
- monotonic revision and transaction-based compare-and-swap;
- a maximum of 15 entries;
- strict owner checks in the client and candidate Firestore Rules;
- explicit sync status and JSON export fallback;
- no automatic official application submission.

The CP142 candidate Rules have not been deployed. CP21/CP31 historical candidates remain frozen. Production persistence will not work until the reviewed Rules are approved and deployed through the authorized release process. No deployment is performed by this branch.

## Acceptance evidence — verified 2026-12-14

Code state verified at `3fd033b6dbf4d910d741240bf77cd53207662e87`.

- MVP Batch 1 focused tests: **PASS**.
- Full offline regression suite: **PASS**.
- Isolated CP142 Firestore Rules emulator: **PASS**.
- TypeScript/API and production build: **PASS**.
- CP21 source/security workflow: **PASS**; frozen CP21/CP31 rules and tests remain byte-for-byte unchanged.
- CP140 research consent registry workflow: **PASS**.
- Full source ZIP artifact: uploaded by the CI run.
- Vercel production status/API preflight: **SKIPPED**; no production deployment was performed.

Decision-roadmap evidence: https://github.com/Coriceeee/Cognitive-Learn/actions/runs/49272295998

## Remaining blockers — Batch 1 is not closed yet

- Import and human-review the Ministry's reported 405-unit directory export. CLA currently has only a partial 99-name discovery list and 32 institutions in the admission-source registry; do not claim national coverage.
- Crosswalk university/college unit codes and vocational programme codes; keep unmatched records in discovery-only state.
- Add year-specific 2027 admission methods, programmes, combinations, quotas, cutoffs, tuition and conditions only from verified official sources.
- Complete structured personal-condition handling and career-path comparison; current career rubric remains an exploratory aid, not a validated occupational assessment.
- The persistent aspiration worksheet is explicitly 2026 historical/reference data. A 2027 strategy cannot be treated as verified until 2027 policy and source records are available.
- Complete real-browser Student/Admin QA for the career, institution-directory and aspiration flows. CI build and offline tests are not browser acceptance.

No merge to `main`, Firebase deployment, Vercel deployment, or production data migration is included.
