# CLA CP110–CP120 Development Journal

## 2026-12-05 — Source audit and isolated handover work

### Source verification
- Repository: `https://github.com/Coriceeee/Cognitive-Learn`
- Branch: `main`
- Baseline commit/tree: `cf25d9ecf9b6039623c7f7660442ceb0f968ea7f`
- Retrieved source from the successful `cla-decision-roadmap` workflow artifact.
- The workflow run for the baseline commit completed successfully. The separate Vercel status contexts reported a build-rate-limit failure; this is distinct from the repository test workflow.

### Environment
- Isolated workspace created from the verified source artifact.
- Local Git initialized only to track a checkpoint; no remote configured for writes.
- `npm ci --offline --no-audit --no-fund` could not install because required packages were absent from the local npm cache.
- A direct `git clone` could not resolve GitHub DNS from the container. No network retry or remote write was attempted.

### Tests executed locally
- CP110 Astryx foundation/integration/workspace tests.
- ORIGO workspace tests.
- Student first-run and UX-V7 contracts.
- Guided navigation, unified navigation, product polish, Vietnamese module-name, student journey integration tests.
- Handover CP113 ATLAS scholarship route tests.
- Handover CP114 PRONOIA route, disclosure and finance scenario tests.
- Result: 36 CommonJS tests passed and 55 ESM tests passed (91 passed, 0 failed across the two test batches).
- Full `npm test` and production build remain NOT RUN because dependencies are unavailable in this isolated environment.

### Safety record
- No Firebase schema, Firestore Rules, user records, API secrets or production settings changed.
- No Git push, Pull Request, merge, Vercel deployment or Firebase deployment performed.

### Next checkpoint
- CP115 EVIDENTIA: inspect existing `pipeline_evidence`, decision snapshots, owner checks and persistence contracts before designing a Decision Passport. Do not add a new production collection or alter Rules without a separately approved migration and security plan.

### Handover CP115 — EVIDENTIA
- Inspected the existing `learning_journeys/{uid}/cycles` record, `JourneyEvidenceRecord`, owner-bound `useClosedLoopJourney` hook, history pagination and candidate Rules contracts.
- Built a read-only EVIDENTIA page on top of the existing persistent cycles. The page does not add a Firestore collection, change the cycle schema or write to Firestore.
- Added T0, input, check-in, reassessment, evidence-record version/source/limitation and adaptive-decision trace views.
- Added explicit disclosures that the evidence is self-reported, code commit is not recorded, the pseudonym is cycle-local and the replay audit is not independent verification or causal evidence.
- Added `/evidentia` route, student access gate, direct-entry rewrite, lazy loading, PRONOIA/student links, responsive/accessibility CSS and contract tests.
- Remaining: export/report and broader source provenance for decisions made outside the closed-loop learning-cycle path.

### Next checkpoint
- CP116 PRAXIS: consolidate Pulse/closed-loop actions, check-ins, T0/T1 and multi-cycle reassessment while retaining the existing `learning_journeys` owner, transaction, revision and history contracts. Do not alter deployed Firestore Rules or schema without a separately approved compatibility plan.


## 2026-12-05 — CP111 ORIGO refresh integrated into the main isolated workspace

### Source changes
- Applied the ORIGO refresh to `/mnt/data/cla-workspace` so the updated profile form is in the same source tree as the CP113–CP116 handover work.
- Added `src/styles/65-cla-origo-profile-refresh.css` to the existing style stack without replacing the later EVIDENTIA layer or the updated six-module navigation.
- Updated `StudentProfilePage`, curriculum catalogue, academic identity parsing and transaction validation.
- Added Technology Industry, Technology Agriculture and Economic and Legal Education to the 2026 exam elective catalogue. Options are selectable only when the subject is declared in the grade-12 curriculum; foreign-language options retain the permitted exception.
- The two exam subjects are a revisable planning pair. The four elective subjects and school foreign-language choice remain stable.
- Added explicit `null` persistence when clearing the pair so Firestore merge writes do not retain a stale nested value.
- Updated ORIGO overview copy and the CP111/CP118 test contracts to match the canonical module architecture.

### Tests run
- CP111 exam-choice + academic identity + transaction tests: 28 passed, 0 failed.
- CP111 ORIGO workspace tests: 6 passed, 0 failed.
- CP110 Astryx tests: 11 passed, 0 failed.
- CP112 NOESIS tests: 8 passed, 0 failed.
- Handover CP113–CP116 tests: 13 passed, 0 failed.
- NEXUS review/operational audit tests: 22 passed, 0 failed.
- Assistant personal-learning/readability/launcher tests: 29 passed, 0 failed.
- Student journey, six-module hierarchy, palette and UX contracts: 21 passed, 0 failed.
- Admissions/chat contracts after canonical ATLAS scholarship routing update: 27 passed, 0 failed.
- Firestore security static gate: 11 passed, 0 failed.
- Layout checker: PASS (22 required files and 19 legacy misplacements absent).

### Blockers and limits
- Full production build, Vite build, TypeScript project build, Firebase Emulator tests and browser visual QA remain NOT TESTED/BLOCKED because dependencies are absent from the offline workspace. `npm ci --offline` previously failed because the local cache does not contain all required packages.
- The full suite is not claimed PASS. A CP119 E2E contract could not load the local `typescript` package because `node_modules` is absent.
- Older tests were found to encode the pre-handover Haven scholarship and Pulse route ownership; these assertions were updated to the canonical ATLAS and PRAXIS routes.

### Safety
- All changes remain local in the isolated workspace. No remote is configured for writes.
- No Git push, PR, merge, Vercel deploy, Firebase deploy, production Rules change, schema migration or user-data mutation was performed.


## 2026-12-05 — CP119 decision-path contract reconciliation
- Used the globally installed TypeScript compiler through a temporary local module link to run the existing AST-based decision-path contract without installing the full dependency tree.
- The first run exposed one stale assertion expecting the retired ORION label; updated the test to assert canonical PRONOIA terminology.
- `npm run test:cp119:decision-path`: 5 passed, 0 failed.
- This is a focused contract test only. Browser E2E, actual Firebase Emulator writes/authorization, full TypeScript project build and Vite production build remain blocked/not tested.
- The temporary TypeScript symlink is ignored by Git and excluded from the source archive.


## 2026-12-05 — CP120 offline demo preflight blocked safely
- Ran `npm run demo:gate` after the CP111/CP118 source changes.
- Closed-loop/measurement regression passed (327 tests), Seed passed (14/14), and ATLAS/chat passed (27/27).
- The gate stopped at Golden Path synthetic generation because the tracked source fingerprint no longer matches the recorded CP31 release baseline.
- Did not edit `cp31ReleaseSourceSha256`, did not regenerate evidence bundles, and did not create a new demo backup. This avoids silently re-stamping stale synthetic evidence against an unreviewed source tree.
- CP120 remains BLOCKED until a reviewed local source baseline is established and all evidence is regenerated/verified; production build, Firebase Emulator and browser E2E remain outstanding.


## 2026-12-05 — CP117 canonical assistant context
- Mapped `/origo`, `/noesis`, `/pronoia`, `/evidentia` and `/praxis` to their own allowlisted Assistant contexts and page-specific suggested questions.
- Retained the old `/lumen`, `/orion`, `/pulse` and `/haven` contexts for legacy/admin compatibility; the new student routes no longer fall back to generic or retired module labels.
- Corrected the du-hoc and ATLAS reader copy: scholarships are discoverable in ATLAS and budget scenarios are in PRONOIA; Haven is a legacy/admin finance workspace.
- Updated the ORIGO demo-profile chain to show the six canonical module names and the route experience label for legacy Haven scholarships to point to ATLAS.
- Assistant, chat, module hierarchy and admissions contracts passed after the change (27 admissions/chat tests; 29 assistant/readability/launcher tests).

## 2026-12-05 — Consolidated focused regression and release blockers
- Final selected local regression batch: **223 tests passed, 0 failed** across CP111, CP110, CP112–CP119, NEXUS, Assistant, navigation, student journey, admissions/chat, projection, and static security groups.
- Layout contract: PASS (22 required files and 19 legacy misplacements absent).
- Re-attempted `npm run build` after making global TypeScript available locally. It remains BLOCKED because this workspace has no installed `react`, `firebase`, `lucide-react`, `@astryxdesign/core` and associated type declarations; the command stops during `tsc -b` before Vite.
- `npm run demo:gate` remains BLOCKED at synthetic Golden Path generation due to the expected source fingerprint drift; no baseline hash was changed and no demo backup was generated.
- CP111/CP117/CP118 source changes remain local and isolated. No remote writes or deployment actions were performed.
