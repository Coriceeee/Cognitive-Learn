# CLA CP110–CP120 Handover Changelog

## Baseline
- Source snapshot: `Coriceeee/Cognitive-Learn` branch `main`.
- Source commit: `cf25d9ecf9b6039623c7f7660442ceb0f968ea7f`.
- Snapshot retrieved from the successful `CLA decision roadmap verification` workflow artifact.
- All work below is local to the isolated workspace. No push, PR, merge, deployment, Firebase mutation, or production data change was performed.

## Existing implementation verified
- CP110 Astryx foundation, tokens, shared components, theme and student journey integration exist in the source. The existing CP110 contract tests pass. Browser visual acceptance remains outstanding.
- ORIGO has a dedicated student workspace, route and tests; existing profile/transcript streams are reused.
- NOESIS has a canonical route and workspace wrapper while retaining the Lumen implementation and formulas.
- ATLAS already contains university/program discovery, admissions evidence, source/year metadata, comparisons and career exploration.
- Existing PRONOIA predecessor logic is the ORION strategy engine and draft stream; it uses rule-based scenarios and is not a calibrated prediction model.

## Handover CP110 — Astryx and CLA Design System
- Astryx foundation, CLA tokens, shared components, themes and student journey integration exist in the baseline.
- CP110 foundation/integration/workspace contracts: 11 passed, 0 failed in the local focused batch.
- Desktop/mobile browser visual acceptance and accessibility review remain NOT TESTED.

## Handover CP111 — ORIGO profile refresh (local isolated workspace)
- Integrated the ORIGO profile refresh into the current CP110–CP120 workspace rather than leaving it only in a separate candidate ZIP.
- Reorganized the profile form presentation with the CLA-owned ORIGO layer while preserving the existing profile/transcript documents and transaction contract.
- Kept the four grade-12 elective subjects and school foreign-language selection stable for the three-year curriculum.
- Made the two graduation-exam planning subjects editable after save; students can replace or clear the pair and save again.
- Expanded the visible exam-choice catalogue to include both Technology orientations and Economic and Legal Education, with eligibility driven by the grade-12 curriculum. Ineligible subjects remain visible with a reason rather than silently disappearing.
- Corrected explicit clearing to persist `examElectives: null` to both profile and transcript documents, preventing a stale pair from surviving a Firestore merge write.
- Updated ORIGO overview copy so it no longer claims the exam pair is permanently locked.
- Added focused catalog, eligibility, edit, clear, persistence and route tests; added them to the normal test script.
- No production schema, Firestore Rules, user data or deployment configuration was changed by this CP111 work.

## Handover CP112 — NOESIS and transcript coverage
- NOESIS retains the existing Lumen analysis engine and approved formulas behind the canonical workspace route; no formula or weight was changed in this batch.
- Workspace contracts: 8 passed, 0 failed. Transcript coverage contracts: 5 passed, 0 failed.
- Five complete semesters remain readable; a missing sixth semester remains missing rather than being converted to zero. A partially entered semester is not counted as complete.

## Handover CP113 — ATLAS scholarship workspace
- Added `/atlas/scholarships` as the canonical student-facing scholarship destination.
- Reused the existing scholarship catalogue through `AtlasScholarshipWorkspace`; no duplicated data catalogue was created.
- Added the route to ATLAS navigation, guided student navigation, direct-entry rewrite and student access allowlist.
- Changed the old `/haven/scholarships` path and legacy Haven scholarship anchors to resolve to ATLAS.
- Kept scholarship availability, eligibility and source limitations explicit. The route does not infer award probability.
- Preserved the existing scholarship catalogue and its source review timestamps; no freshness date was fabricated.
- Added contract tests and included them in the main test script and decision-roadmap workflow.

## Handover CP114 — PRONOIA decision workspace
- Added canonical `/pronoia` routes: `/pronoia`, `/inputs`, `/scenarios`, `/roadmap` and `/finance`.
- Added a PRONOIA page entrypoint that reuses the existing ORION page, strategy engine, draft key and closed-loop integration. Legacy `/orion` routes remain supported.
- Rebranded the student-facing decision workspace and navigation as PRONOIA while retaining the internal `orion` storage key to avoid data migration.
- Added a visible assumptions and limitations disclosure: 10/14/18-hour scenario presets and heuristic feasibility/score-gain values are not probabilities, calibrated ML predictions or observed outcomes.
- Added `/pronoia/finance` using the existing local-only annual-budget scenario calculator. It uses values entered in the current session and does not persist or transmit them.
- Kept the old persisted Haven finance workspace accessible. It was not redirected because the current PRONOIA calculator is not a replacement for its saved draft contract.
- Added direct-entry rewrites, access-gate entries, route titles, navigation links and contract tests.

## Handover CP115 — EVIDENTIA Decision Passport
- Added `/evidentia` as a read-only, student-owned Decision Passport workspace.
- Reused the existing `learning_journeys/{uid}/cycles` history and `JourneyEvidenceRecord`; no new Firestore collection, schema or Rules change was introduced.
- Displays T0 snapshot status, cycle inputs, self-reported check-ins, reassessment, decision trace, evidence references, engine/dataset/feature/model versions and limitations.
- Uses the existing server-confirmed, UID-scoped `useClosedLoopJourney` hook and its bounded history pagination.
- Explicitly labels the evidence as self-reported and the consistency audit as structural replay only; it does not claim independent verification, research-grade pseudonymization, calibrated prediction or causal effect.
- Added route protection, lazy loading, direct-entry rewrite, links from PRONOIA and student journey surfaces, responsive styles and contract tests.
- Remaining: export/report, persistent provenance for non-closed-loop decisions, external ATLAS source lineage, recorded code commit hash and a research-grade pseudonymization protocol.

## Handover CP116 — PRAXIS canonical route
- Added `/praxis` and nested routes as the canonical student entry while retaining `/pulse` compatibility.
- Reuses the existing Pulse/closed-loop cycle persistence, transaction and ownership safeguards; this is a compatibility-preserving wrapper, not a claim that every internal component has been rewritten.
- Contract tests confirm PRAXIS links to EVIDENTIA and retains the existing cycle contract.

## Handover CP117 — Assistant and NEXUS review
- Existing CLA Assistant retains bounded chat history, allowlisted page context, local source-backed answers, safe internal destinations and Gemini fallback.
- Added canonical ORIGO, NOESIS, PRONOIA, EVIDENTIA and PRAXIS page-context labels and page-specific prompts; old SEED/LUMEN/ORION/PULSE paths remain mapped for compatibility.
- Corrected assistant and ATLAS reader copy so scholarships belong to ATLAS and budget scenarios belong to PRONOIA, not the legacy Haven workspace.
- Existing NEXUS contains the seven-cluster admin console, 22-task inventory, protected read-only audit/diagnostics and explicit distinction between diagnostics and production PASS.
- Focused assistant and NEXUS contract tests passed locally. Several admin tasks remain explicitly marked not implemented/planned; CP117 is therefore PARTIAL, not fully accepted.

## Handover CP118 — route ownership and stale contract reconciliation
- Updated old tests to reflect the six student workspaces (ORIGO, NOESIS, ATLAS, PRONOIA, EVIDENTIA, PRAXIS), with NEXUS admin-only and legacy Haven kept out of the student module grid.
- Updated scholarship ownership and assistant routing assertions to the canonical ATLAS scholarship route; Haven finance compatibility remains intact.
- Updated student journey assertions to use canonical PRAXIS links while preserving legacy route compatibility.
- Reconciled CP74/CP94/CP95 copy and tests with the six new module names and ORIGO→PRONOIA terminology; removed stale Haven scholarship and Pulse check-in assertions.
- Updated assistant page context for all six workspaces and corrected the ATLAS/PRONOIA scholarship and budget ownership language.
- Focused navigation, hierarchy, student journey and admissions/chat contracts passed after reconciliation. CP74, CP94, CP95 and CP88 contracts were also refreshed and passed against canonical module names/routes.
- This is a partial CP118 audit/cleanup; unused-component removal and full dependency/data-flow analysis remain outstanding.

## Handover CP119 — student decision-path contract refresh
- Re-ran the focused end-to-end decision-path contract covering ORIGO transcript evidence, same-semester D01 extraction, ATLAS discovery, descriptive PRONOIA T0 planning and the NOESIS → ATLAS → PRONOIA handoff.
- Updated one stale test expectation from the legacy ORION name to canonical PRONOIA.
- Result: 5/5 focused decision-path tests PASS. This does not replace browser E2E, emulator persistence, authorization or production-build acceptance; CP119 remains PARTIAL.

## Handover CP120 — offline demo readiness preflight
- Ran `npm run demo:gate` in the isolated workspace.
- The first three gates passed: closed-loop/measurement regression, Seed tests, and ATLAS/chat tests.
- The gate then stopped at Golden Path synthetic generation with `Tracked source fingerprint drift; do not generate misleading evidence`.
- This is an intentional integrity stop because the local source has changed from the recorded CP31 release fingerprint. The baseline fingerprint was not overwritten and synthetic evidence was not regenerated against an unreviewed source tree.
- The demo backup was not generated. CP120 remains BLOCKED pending a reviewed new local release fingerprint and a complete evidence replay, followed by build, emulator and browser acceptance.

## Known incomplete work
- CP110 browser visual QA and accessibility review at actual desktop/mobile breakpoints are not complete.
- CP113 scholarship catalogue coverage and live official-source revalidation remain partial; route integration does not establish nationwide coverage.
- CP114 financial calculator is session-only. Migrating the existing saved Haven finance workflow into PRONOIA requires a compatibility review before redirecting `/haven/finance`.
- EVIDENTIA is a read-only canonical workspace; export/report and non-cycle source provenance remain incomplete.
- PRAXIS has a canonical route that reuses the existing Pulse/closed-loop workspace; a full independent UI/logic extraction remains incomplete.
- CP117 NEXUS still has admin tasks explicitly marked not implemented/planned.
- CP118 dependency/data-flow audit and safe removal of unused components remain incomplete.
- Full `npm ci` could not complete offline. A local production build was attempted but is BLOCKED by missing React, Firebase and Astryx packages/type declarations; Vite build, Firebase Emulator tests and browser E2E remain NOT TESTED.
- CP120 offline demo preflight is BLOCKED by source fingerprint drift; the baseline was not overwritten and no demo backup was generated.


## 2026-12-06 — CP110 revalidation on exact main snapshot `9172f263`
- Retrieved the full-source GitHub Actions artifact for main commit `9172f2634ad858e2c3bbf59677d4097beb1c89f8` (artifact `Cognitive-Learn-FULL-9172f2634ad858e2c3bbf59677d4097beb1c89f8`, SHA-256 `ceebb0fb3bda6652a3bf8ecd1f14e52ee2c4634e0c5bbf8c05dfe2e7a92c5ce3`).
- Created a local-only Git workspace `isolated/cla-cp110` with no remote configured.
- Re-ran CP110 foundation/integration/workspace and student-guidance contracts: 17 passed, 0 failed (including the read-only workflow safety contract).
- Re-ran CP109 student-experience regression: 41 passed, 0 failed.
- Re-checked Astryx upstream README, package manifest and MIT license. Upstream `main` reports Core `0.7.20`; CLA remains pinned to `0.7.19`, with React `19.2.7` and StyleX `0.19.1`. No dependency bump was made because package installation/build verification could not complete in the network-restricted workspace.
- Hardened the CP110 GitHub Actions workflow locally: removed lockfile auto-generation and the workflow's `git push`; changed repository permission from `contents: write` to `contents: read`; retained `npm ci`, CP110/CP109 tests and build gates.
- Added a static contract preventing the CP110 workflow from gaining write permissions, pushing commits or rewriting the lockfile.
- `npm ci --no-audit --no-fund` was attempted but blocked by DNS `EAI_AGAIN` fetching packages from `registry.npmjs.org`; production build is therefore BLOCKED/NOT RUN in this workspace.
- Chromium is present, but headless screenshot capture hung in this container before producing a screenshot. Desktop/mobile browser visual QA remains NOT TESTED.
- No remote writes, PR, merge, Vercel/Firebase deployment, production data or Firestore Rules changes were performed.


## 2026-12-06 — CP111–CP117 focused revalidation on isolated source
- CP111 ORIGO workspace/exam-choice/admission trace: 16 passed.
- CP111 academic identity contracts: 15 passed; Seed transaction contracts: 15 passed; Firestore security-gate static contracts: 11 passed. These are deterministic/static contract tests, not a live Firebase Emulator authorization run.
- CP112 NOESIS and transcript coverage: 13 passed.
- CP113 ATLAS scholarship route: 3 passed; CP114 PRONOIA workspace: 3 passed; CP115 EVIDENTIA passport: 3 passed; CP116 PRAXIS workspace: 4 passed.
- CP117 NEXUS audit: 9 passed; Assistant personal-learning: 23 passed; chat launcher/readability: 6 passed; admissions/chat + assistant fallback: 46 passed.
- CP119 decision-path: 5 passed after linking the globally installed TypeScript compiler into the local ignored `node_modules` for this test only.
- CP97 lineage: 10 passed; CP98 Spark/Vercel API contract: 13 passed.
- Prediction semantics/safety: 25 passed; closed-loop journey: 18 passed; prediction evidence gate: 5 passed; external UCI/XGBoost evidence contracts and Python comparison tests: 13 passed.
- CP118 static dependency audit: 318 configured TS source files; 281 reachable from `src/main.tsx`; 37 candidates for human review. A repo-wide importer scan found 26 non-root files with no TS/JS importer; all 19 declared dependencies had static references in scanned project files. No source file or package was deleted.
- The selected focused batches across CP110, CP109, CP111–CP119, CP97/98, Assistant/NEXUS and research gates total 314 passing test executions. This is not 314 unique tests and does not replace build, browser, emulator or production validation.
- Research gates preserve `NOT_EVALUABLE` for CLA model readiness and `BLOCKED` for synthetic-only intake; no scientific claim or model promotion was enabled.
