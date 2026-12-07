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


## 2026-12-06 — CP110 exact-main revalidation and workflow safety hardening

### Source and workspace
- Retrieved the exact GitHub Actions source artifact for `main` commit `9172f2634ad858e2c3bbf59677d4097beb1c89f8`.
- Verified the outer artifact SHA-256: `ceebb0fb3bda6652a3bf8ecd1f14e52ee2c4634e0c5bbf8c05dfe2e7a92c5ce3`.
- Initialized a local-only branch `isolated/cla-cp110`; no remote is configured.

### CP110 / CP109 test results
- CP110 foundation, Astryx integration, shared workspace and first-use guidance: **16 passed, 0 failed**.
- CP109 student experience regression: **41 passed, 0 failed**.
- Combined focused validation: **57 passed, 0 failed**.

### Astryx compatibility review
- Upstream `meta/astryx` README, `packages/core/package.json` and root MIT license were inspected.
- Upstream Core `main` currently reports version `0.7.20`, MIT license, peer requirements React/React DOM `>=19.0.0` and StyleX `^0.19.0`.
- CLA remains pinned to Core `0.7.19`, StyleX `0.19.1`, React/React DOM `19.2.7`. The peer-version ranges are compatible, but an upgrade is not accepted without a clean install, build and runtime regression.

### Local safety patch
- `.github/workflows/cla-cp110-astryx-integration.yml`: changed `contents: write` to `contents: read`; removed CI lockfile regeneration and the workflow's self-commit/self-push step; retained locked `npm ci`, tests and build.
- `tests/cp110-astryx-integration.test.cjs`: added a contract that fails if the workflow regains write permission, `git push`, `git commit`, `npm install` or lockfile auto-generation.
- The workflow patch exists only in this isolated workspace; no remote workflow was modified.

### Environment blockers
- `npm ci --no-audit --no-fund` could not complete because registry DNS requests failed with `EAI_AGAIN`. No partially installed dependencies are treated as valid.
- TypeScript project build, Vite production build and live component render are NOT RUN/BLOCKED by missing dependencies.
- Chromium headless was attempted against the included `dist` snapshot, but the process hung before returning a screenshot. Visual browser acceptance remains NOT TESTED.

### Safety
- No push, PR, merge, Vercel deployment, Firebase deployment, production Firestore change, schema migration or user-data mutation was performed.

### CP110 disposition
- **PARTIAL**: static contracts pass and workflow safety is improved locally; exact-version build/runtime and desktop/mobile visual/accessibility acceptance remain outstanding.
- Next: resolve dependency access in an approved environment, validate the existing pinned Astryx version before considering an upgrade, then complete real browser visual QA before moving CP110 to DONE.


## 2026-12-06 — CP111–CP117 regression and CP118 dependency inventory

### Tests executed
- CP111 ORIGO workspace/exam-choice/admission trace: 16 passed.
- Academic identity: 15 passed; transaction/ownership contract: 15 passed; Firestore security-gate static suite: 11 passed.
- CP112 NOESIS + transcript coverage: 13 passed.
- CP113–CP116 focused workspace/route suites: 13 passed.
- CP117: NEXUS 9, personal-learning Assistant 23, chat launcher/readability 6, admissions/chat and assistant fallback 46 passed.
- CP119 decision-path: 5 passed using the globally installed TypeScript compiler via an ignored local symlink.
- CP97 lineage 10 and CP98 Spark/Vercel contract 13 passed.
- Prediction semantics/safety 25, closed-loop 18, prediction readiness gate 5, external UCI/XGBoost evidence contracts/comparison 13 passed.
- CP110 suite after adding the workflow-safety assertion: 17 passed; CP109 student-experience regression: 41 passed.
- Across the selected batches: 314 passing test executions (not a count of unique tests).

### CP118 static audit
- TypeScript graph from `src/main.tsx`: 318 configured source files, 281 reachable, 37 unreachable candidates including `vite-env.d.ts`.
- All 19 declared dependencies had a static reference in scanned source/test/tool/config files.
- Full candidate list and method are recorded in `docs/CP118_STATIC_DEPENDENCY_AUDIT_20261206.md`. A second scan across 570 TS/JS files found 28 source files with no TS/JS importer; excluding the app entry and Vite type declaration leaves 26 review candidates. No deletion was made.
- No candidate was deleted: static unreachability alone is not proof of safe removal.

### Scientific evidence
- Prediction semantics and closed-loop tests passed.
- Prediction readiness tests confirmed absent approved observational cohort remains NOT_EVALUABLE and synthetic rows remain ineligible.
- External UCI/XGBoost tests validate aggregate evidence structure and human-review gating only; they do not validate CLA learner outcomes or authorize public claims.

### Remaining blockers
- Full dependency installation and `npm run build` remain blocked by registry DNS `EAI_AGAIN` and missing packages/types in the local workspace.
- Firebase Emulator authorization tests, real-account isolation, browser E2E and visual acceptance remain NOT TESTED.
- CP120 demo gate remains blocked by the source fingerprint drift recorded in the existing acceptance journal; no synthetic evidence was regenerated and no fingerprint was overwritten.
