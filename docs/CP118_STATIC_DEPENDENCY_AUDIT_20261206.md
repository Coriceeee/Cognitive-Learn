# CP118 — Static dependency and route audit (local, 2026-12-06)

## Scope and baseline
- Repository snapshot: `Coriceeee/Cognitive-Learn` `main` at `9172f2634ad858e2c3bbf59677d4097beb1c89f8`.
- Workspace: local-only `isolated/cla-cp110`; no remote configured.
- This is a first-pass static inventory, not a deletion approval or complete runtime dependency proof.

## Method
- Parsed the project TypeScript configuration and constructed a local import graph from `src/main.tsx`.
- Followed static imports, exports, literal dynamic imports and literal `require()` calls resolved through TypeScript's module resolver.
- Scanned source, tests, tools, research and root configuration files for declared npm dependency references.
- Performed a second repo-wide TypeScript/JavaScript importer scan across `src`, `tests`, `tools`, `functions` and `research` to separate truly unreferenced candidates from files that are only reachable through an unreferenced legacy subgraph.
- Cross-checked route compatibility and module ownership using the existing CP97, CP98, CP111–CP119 and CP31 NEXUS contracts.

## Results
- TypeScript source files in the configured source graph: **318**.
- Reachable from `src/main.tsx`: **281**.
- Unreachable candidates: **37** (includes the expected type declaration `src/vite-env.d.ts`).
- Declared dependencies/devDependencies: **19**; all 19 had at least one static reference in the scanned files.
- The repo-wide importer scan found 28 source files with no TS/JS importer; two are expected roots (`src/main.tsx` and `src/vite-env.d.ts`), leaving 26 non-root candidates for review.
- No source files were deleted and no dependency was removed. Dynamic/runtime string references, CSS references, test-only utilities, legacy routes and migration compatibility require owner review before removal.

## Unreachable candidates — review only
1. `src/components/common/ModuleClusterGrid.tsx`
2. `src/components/common/OrbitHero.tsx`
3. `src/components/common/ThemeToggle.tsx`
4. `src/data/mockStudent.ts`
5. `src/engines/ai/geminiLumenClient.ts`
6. `src/engines/ai/recommendationEngine.ts`
7. `src/engines/cognitive/cognitiveMetrics.ts`
8. `src/engines/cognitive/cognitiveTypes.ts`
9. `src/engines/cognitive/cognitiveVector.ts`
10. `src/engines/history/cognitiveTrendEngine.ts`
11. `src/engines/history/index.ts`
12. `src/engines/history/measurementEventEngine.ts`
13. `src/engines/history/measurementEventTypes.ts`
14. `src/engines/history/measurementWriter.ts`
15. `src/engines/lumen/lumenRecommendation.ts`
16. `src/engines/lumen/lumenRules.ts`
17. `src/lib/atlasAdmissionEvidence.ts`
18. `src/lib/cognitive.ts`
19. `src/lib/ptitAdmissionPathways2026.ts`
20. `src/lib/studentJourneyBridge.ts`
21. `src/lib/studentLinkIntegrity.ts`
22. `src/lib/studentSignalRail.ts`
23. `src/lib/theme.ts`
24. `src/page/atlas/components/AtlasEvidenceBadge.tsx`
25. `src/page/atlas/components/AtlasReviewPanel.tsx`
26. `src/page/atlas/components/AtlasSourceCard.tsx`
27. `src/page/atlas/data/atlasKnowledgeData.ts`
28. `src/page/lumen/components/LumenPredictionPanel.tsx`
29. `src/page/lumen/components/LumenScenarioPanel.tsx`
30. `src/page/seed/components/CognitiveScoreGrid.tsx`
31. `src/page/seed/components/StudentActionSignalRail.tsx`
32. `src/page/seed/components/StudentHero.tsx`
33. `src/page/seed/components/StudentJourneyBridge.tsx`
34. `src/page/seed/components/StudentProfileNoticeModal.tsx`
35. `src/types/domain.ts`
36. `src/types/student.ts`
37. `src/vite-env.d.ts`

## Route and contract evidence
- CP111 ORIGO: canonical route and legacy SEED deep-link contracts pass.
- CP113–CP116: canonical ATLAS, PRONOIA, EVIDENTIA and PRAXIS routes retain their access gates and legacy compatibility contracts.
- CP31 NEXUS: 22 task inventory, protected read-only audit and module hierarchy contracts pass.
- CP97 cross-module lineage and CP98 Spark/Vercel Gemini API contract tests pass.
- CP119 student decision-path contract passes with the globally installed TypeScript compiler linked locally for the test only.

## Disposition
**CP118 remains PARTIAL.** The graph is an inventory aid, not proof that a file is safe to delete. Every candidate needs import/runtime-owner review and targeted regression evidence. No component, engine, data file, route or package was removed. Full AST/runtime tracing, CSS ownership review, browser route QA and production telemetry remain outstanding.


## Second-pass importer scan
- Scanned 570 TypeScript/JavaScript files across `src`, `tests`, `tools`, `functions` and `research`.
- 28 source files have no TypeScript/JavaScript importer anywhere in the scanned repository; expected roots are `src/main.tsx` and `src/vite-env.d.ts`.
- 26 non-root files are direct review candidates. This is stronger than the app-entry reachability scan, but still not deletion authorization because CSS selectors, Vite conventions, generated imports, route strings and runtime reflection may be outside the TS/JS import graph.
- Several files have importers only inside an unreachable legacy subgraph; these were not misclassified as files with no importer. No deletion was made.
