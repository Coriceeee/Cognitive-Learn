# CP108 — Student-first experience redesign

## Purpose
Rework the first-use experience around the real student decision journey. A first-time student should understand where to start, what CLA does with their information, and when it is useful to return.

## Product decisions
- The homepage has one state-aware primary action: create a profile, review the transcript, or open the analysis.
- The status snapshot uses only account-owned profile state and GPA that has passed the existing server-confirmed integrity check. It does not invent a completion percentage or fill missing values.
- The core journey is expressed in four plain-language stages: create a learning profile, understand learning strengths, explore majors/universities, and turn a goal into a plan.
- Each stage explains what the student does, what CLA processes, and what the student receives.
- Returning visits are tied to meaningful events: new grades, a new admission decision, or a weekly review. No daily streak or artificial engagement pressure is introduced.
- Scholarship/finance, exam calendar and detailed help remain optional tools.
- The all-functions directory and Daily Companion are no longer promoted from the primary journey. Technical/duplicated subpages (Seed storage/exam duplicate, Lumen state/growth/roadmap/assistant, Pulse raw inputs, Haven's separate planning page) are removed from the default subnavigation. Their engines and direct routes are retained for contextual access and backward compatibility.
- Technical module names remain in the architecture and research material; they are not prerequisites for using the student interface.
- Gemini is described as an explanation and Q&A assistant. It does not create grades, admission requirements or unsupported probabilities.

## Scope
Changed: pre-login explanation replacing synthetic sample learner metrics; student homepage hero and verified status snapshot; four-step journey explanation; optional tools; student primary navigation; plain-language module navigation labels; focused subnavigation; guide wording; responsive visual layer; UX contract tests.
Not changed: Firebase Authentication, Firestore, Rules, consent, roles, data schemas, ML models, scoring formulas, admission logic, research claims, existing module engines and the Firebase Spark + Vercel Gemini architecture.

## Verification
```powershell
npm run test:cp87:nav
npm run test:cp94:student-first-run
npm run test:cp94:journey
npm run test:cp108:experience
npm run build
```
Static UX tests do not replace browser E2E, live Firebase or production verification.
