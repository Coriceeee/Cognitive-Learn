# CP109 — CLA Complete Student Experience

## Outcome

Deliver one coherent, student-first experience across sign-in, the first profile, the four-stage decision journey and all six student workspaces. The dashboard explains the next useful action without requiring students to memorize internal English acronyms or presenting unverified academic information as ready.

## Included

- Pre-login: explain the actual four-stage journey and the information a student may prepare; do not use synthetic learner scores or examples as real student outcomes.
- Student dashboard: one primary next action, an account-owned profile snapshot and a four-stage journey in plain Vietnamese.
- GPA integrity gate: route a student to transcript review while server verification is loading, unavailable, incomplete, legacy or inconsistent. Every dashboard entry into Lumen is gated by the existing GPA integrity service; open it only after server-confirmed VERIFIED status.
- Journey cards: distinguish profile setup, analysis, admission exploration and weekly planning; explain student action, CLA processing and expected output.
- Six workspaces: retain student-only navigation for Seed, Lumen, Atlas, Orion, Pulse and Haven. Keep the four-stage journey as the primary path; exam reminders, Companion, scholarships/finance and the detailed guide remain discoverable as optional support.
- Focused module navigation: keep implemented destinations reachable, hide duplicate/technical destinations from the default menu, and preserve direct routes and existing SPA navigation guards.
- Responsive and accessible styling: preserve the existing CLA visual language, keyboard focus, reduced-motion behavior and supported themes.

## Data and safety boundaries

- No Firebase Authentication, Firestore Rules, Firestore schema, account-role or consent changes.
- No GPA formula, ML model, admission scoring, prediction threshold or research-claim changes.
- Missing grades remain missing; no synthetic zero or fabricated learner progress is introduced.
- Only the existing server-confirmed GPA reconciliation can authorize any dashboard entry into Lumen; loading, cache, pending, error and incomplete states are not treated as verified. Loading/cache/pending/error states are not treated as verified.
- New registrations remain student-only. Admin access continues to require a trusted provisioned role read from Firestore.
- Gemini remains an explanation and question-answering assistant; it does not create grades, admission conditions or unsupported admission probabilities.

## Acceptance criteria

1. A first-time student can identify the first action without learning internal English acronyms.
2. The dashboard explains all four decision stages and preserves optional entry points to Pulse, Companion, exams, Haven and the guide.
3. If GPA reconciliation is pending or unavailable, no dashboard entry sends the student to Lumen as though the academic record were verified.
4. The student navigation keeps implemented destinations reachable without promoting planned-only or admin-only routes.
5. Registration does not expose a self-service admin role.
6. Regression tests, production build, dependency audit and repository checks pass before the PR is considered ready.

## Verification

Focused student-experience regression:

    npm run test:cp109:student-experience

Repository checks:

    npm run check:cp37:guide
    npm run check:layout
    npm run build
    npm test
    npm run test:rules:static
    npm audit --omit=dev

The GitHub workflow runs the focused student-experience regression suite and production build. The repository-wide CP21 workflow remains the separate security, academic-engine, research-gate and rules verification. Static tests and CI do not replace browser E2E, live Firebase account verification or production smoke tests; those must be reported separately.
