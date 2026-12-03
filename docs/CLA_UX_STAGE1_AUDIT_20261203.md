# CLA National UX Audit — Stage 1 (2026-12-03)

## Scope and safety

- Repository: `Coriceeee/Cognitive-Learn`
- Base audited revision: `75fd8bb0c0334563e00258c8d267e6b71bc01de3` (main, 2026-11-28)
- Product scope: six student spaces (SEED, LUMEN, ATLAS, ORION, PULSE, HAVEN) plus NEXUS for Admin.
- This pass is presentation and guidance only. It does not delete modules, alter engine calculations, change routes, touch Firebase Rules, modify production records, or change deployment configuration.

## Verified findings

1. The source has six student-facing module keys and a separate Admin-only NEXUS cluster.
2. `StudentPage.tsx` presents `LearningCircuit` as the main student journey.
3. Before this patch, `LearningCircuit.tsx` said the student did not need a fixed order, then recommended only SEED → LUMEN → ATLAS for first-time use.
4. Before this patch, `StudentGuidePage.tsx` listed a conflicting order: SEED → LUMEN → ORION → ATLAS → HAVEN → PULSE.
5. The guide described HAVEN as one of the numbered journey steps even though scholarships/finance are not required to complete the main academic/admission workflow.
6. The guide's own data-flow notes state that PULSE still uses manually entered indicators and does not yet aggregate all cross-module outcomes into an automatic closed loop. This limitation must remain visible; do not market PULSE as fully automated.
7. The global floating advisor is mounted in `App.tsx`; it is a cross-cutting help surface, not another journey step.
8. Existing CP75 audit evidence says the 47-route React browser QA matrix was not run. Static tests and CSS fixtures do not establish full browser, mobile, keyboard, save/reload, Firebase Emulator, or production acceptance.

## Stage 1 decisions

### Main student journey

1. SEED — Hồ sơ học tập.
2. LUMEN — Phân tích năng lực.
3. ATLAS — Ngành, trường và tuyển sinh.
4. ORION — Lập kế hoạch đạt mục tiêu.
5. PULSE — Theo dõi tiến độ.

### Supporting surfaces

- HAVEN — Học bổng và tài chính; optional, opened when needed.
- Floating CLA chatbot — available across the app; helps answer questions and navigate, but is not a separate step.
- NEXUS — Admin-only system operations.

## Changes committed to main

- `src/page/seed/components/LearningCircuit.tsx`: labels the five core steps, makes HAVEN explicitly optional, explains the chatbot is global, and uses task-oriented descriptions.
- `src/page/seed/StudentGuidePage.tsx`: reorders the guide to match the five-step journey, moves HAVEN into a separate optional section, replaces technical wording with user-facing instructions, and keeps the current PULSE/manual-data limitation explicit.
- `tests/cp94-student-journey.test.cjs`: adds static regression checks for order, optional HAVEN, user-facing guide wording, the PULSE limitation, and global chatbot mounting.

## Acceptance still required

- Run `node --test tests/cp94-student-journey.test.cjs`.
- Run `npm run build` and relevant existing UX regression tests.
- Open the real React app at desktop and mobile viewports; test first-time navigation, keyboard focus, profile save/reload, and empty/partial-data states.
- Ask a student who has never used CLA to complete the five core tasks without coaching; record completion, confusion points, and time-on-task.
- Do not call the UX accepted until browser and user-task evidence is recorded.

## Out of scope for this pass

- Deleting routes or engines.
- Changing ML, prediction, cognitive-index formulas, Gemini prompts, admission data, Firestore Rules, Firebase Auth, Vercel, or Firebase Hosting.
- Claiming research validity, predictive accuracy, or learning effectiveness.
