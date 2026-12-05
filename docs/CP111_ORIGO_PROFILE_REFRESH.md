# CP111 — ORIGO profile refresh and graduation-exam choice correction

**Base source:** `main` at `cf25d9ecf9b6039623c7f7660442ceb0f968ea7f`  
**Workspace:** isolated local working tree `/mnt/data/cla-workspace`  
**Status:** local implementation candidate; focused automated tests pass; build and browser acceptance remain blocked/not tested  
**Production:** no Firestore production data, rules, Vercel, Firebase Hosting, or remote Git references changed

## Scope

1. Rework the ORIGO profile form hierarchy, subject-choice presentation, saved-state copy, and responsive treatment without replacing the existing profile/transcript data model.
2. Keep the four GDPT elective subjects and the school foreign-language identity stable for the three-year curriculum.
3. Treat the two graduation-exam elective subjects as an editable planning pair. A learner can replace either subject or clear the pair in ORIGO; the next explicit Save writes the latest pair to both `learning_profiles` and `student_transcripts` through the existing Firestore transaction.
4. Keep cross-document pair disagreement, stale timestamps, wrong UID/scope, malformed records, and non-curriculum subjects as fail-closed conflicts.
5. Show the complete 2026 elective catalogue. Subjects not confirmed in the learner's grade-12 programme remain visible but disabled with a reason. Technology appears as Industrial and Agricultural orientations; Economic and Legal Education is shown with its full name.
6. Add the seven foreign-language exam choices. The exam foreign language may differ from the language studied at school under the 2026 regulation; the UI prevents choosing two foreign-language variants in the same pair.
7. Update the ORIGO overview so it no longer describes the exam pair as permanently locked.

## Eligibility behavior

- History is eligible as a compulsory studied subject.
- The four selected GDPT elective subjects are eligible for exam selection.
- The seven foreign-language choices are exposed under the 2026 foreign-language exception.
- Technology Industrial/Agricultural is enabled only when the learner's declared four-subject curriculum includes Technology; both orientations cannot be selected together.
- Economic and Legal Education is enabled only when it is among the declared four elective subjects.
- A displayed-but-disabled option is not evidence that the learner studied it in grade 12. If the saved curriculum is inaccurate, the school curriculum itself must be corrected through the school's authorized process; ORIGO must not silently rewrite the three-year transcript identity.

## Main source changes in this batch

- `src/page/seed/StudentProfilePage.tsx`
- `src/page/origo/OrigoPage.tsx`
- `src/page/seed/services/academicIdentity.ts`
- `src/page/seed/services/academicCurriculum.ts`
- `src/page/seed/services/seedPersistenceContract.ts`
- `src/lib/examChoiceEngine.ts`
- `src/styles.css` (additive import only; existing six-module navigation styles retained)
- `src/styles/65-cla-origo-profile-refresh.css`
- `package.json` (focused test scripts added to normal test chain)
- `tests/cp111-origo-exam-choice.test.mjs`
- `tests/cp111-origo-workspace.test.cjs`
- `tests/cp29-academic-lock.behavior.test.mjs`
- `tests/cp29-batch4-seed-transaction.test.mjs`
- `tests/cp108-student-experience.test.cjs`
- `tests/cp79-six-gradient-theme.test.cjs`
- `tests/ux-v7.test.cjs`
- `tests/module-hierarchy.test.cjs`
- `tests/admissions-and-chat.test.mjs`

## Important persistence correction

When the pair is cleared, the profile and transcript writes now explicitly store `examElectives: null`. This is required because the profile document uses a merge write; omitting the nested field would otherwise leave a stale previously saved pair in `learning_profiles` while the transcript document was replaced. The parser accepts an explicit null as a deliberate clear, while malformed non-null values still fail closed.

## Verification performed

- ORIGO workspace contract: 6 passed, 0 failed.
- ORIGO exam catalogue, eligibility, editing and clear contracts: 5 passed, 0 failed.
- Academic identity and seed transaction regression batch: 28 passed, 0 failed.
- CP110 Astryx contracts: 11 passed, 0 failed.
- CP112 NOESIS contracts: 8 passed, 0 failed.
- Handover CP113–CP116 contracts: 13 passed, 0 failed.
- NEXUS review and operational audit contracts: 22 passed, 0 failed.
- Assistant personal-learning/readability/launcher contracts: 29 passed, 0 failed.
- Student journey, module hierarchy, palette and UX contracts: 50 passed, 0 failed.
- Admissions and chat contracts: 27 passed, 0 failed.
- Firestore security static gate: 11 passed, 0 failed.
- Layout checker: PASS (22 required files and 19 legacy misplacements absent).

These are focused local test batches, not a full-suite or production acceptance claim.

## Build and manual verification status

- `npm run build`: BLOCKED. The isolated workspace has no `node_modules`; TypeScript reports missing `react`, `react/jsx-runtime`, `firebase/*` and `@astryxdesign/core` declarations. This is an environment/dependency blocker, not a verified clean build.
- `npm ci --offline`: previously could not install because the local npm cache does not contain all required packages.
- Browser visual QA on desktop/mobile: NOT TESTED.
- Firestore Emulator transaction test: NOT TESTED. Static transaction-contract tests do not prove an actual Firestore write.

## Official rule source

Văn bản hợp nhất 02/VBHN-BGDĐT (17/04/2026), Article 3 and Article 20. The exam includes two elective subjects; the candidate selects them from subjects studied in grade 12, with the foreign-language exception described in the regulation.

- https://xaydungchinhsach.chinhphu.vn/van-ban-hop-nhat-so-02-vbhn-bgddt-quy-che-thi-tot-nghiep-trung-hoc-pho-thong-119260419130804242.htm

## Explicit non-goals

- No migration of existing Firestore documents.
- No changes to Firestore Rules or production configuration.
- No change to the locked four-subject school curriculum or foreign-language identity.
- No deployment, push, pull request, merge, or remote write.
