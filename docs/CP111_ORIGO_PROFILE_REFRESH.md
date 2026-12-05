# CP111 — ORIGO profile refresh and graduation-exam choice correction

**Base source:** `main` at `cf25d9ecf9b6039623c7f7660442ceb0f968ea7f`  
**Workspace:** isolated local copy of the GitHub Actions artifact  
**Status:** implementation candidate; automated tests run, browser/device visual QA not yet performed  
**Production:** no Firestore production data, rules, Vercel, Firebase Hosting, or remote Git references changed

## Scope

1. Rework the ORIGO profile page header, section hierarchy, curriculum-choice layout, responsive subject selector, and saved-state copy.
2. Keep the four GDPT elective subjects and school foreign-language identity stable after the first saved curriculum, preserving the existing academic identity contract.
3. Treat the two graduation-exam elective subjects as an editable planning preference. A learner can replace or clear the pair in ORIGO; the next explicit Save writes the latest selection to both `learning_profiles` and `student_transcripts` inside the existing Firestore transaction.
4. Keep cross-document pair disagreement, stale timestamps, wrong UID/scope, malformed records, and non-curriculum subjects as fail-closed conflicts.
5. Show the complete 2026 elective catalogue. Subjects not confirmed in the learner's grade-12 programme are visible but disabled, with a reason. Technology appears as Industrial and Agricultural orientations; Economic and Legal Education is shown with its full name.
6. Add the seven foreign-language exam choices. The exam foreign language may differ from the language studied at school under the 2026 regulation; the UI prevents choosing two foreign-language variants in the same pair.

## Eligibility behavior

- History is eligible as a compulsory studied subject.
- The four selected GDPT elective subjects are eligible for exam selection.
- The seven foreign-language choices are exposed under the 2026 foreign-language exception.
- Technology Industrial/Agricultural is enabled only when the student's declared four-subject curriculum includes Technology; both orientations cannot be selected together.
- Economic and Legal Education is enabled only when it is among the declared four elective subjects.
- A displayed-but-disabled option is not evidence that the learner studied it in grade 12. If the saved curriculum is inaccurate, the school curriculum itself must be corrected through the school's authorized process; ORIGO must not silently rewrite the three-year transcript identity.

## Files changed

- `src/page/seed/StudentProfilePage.tsx`
- `src/page/seed/services/academicIdentity.ts`
- `src/page/seed/services/academicCurriculum.ts`
- `src/page/seed/services/seedPersistenceContract.ts`
- `src/lib/examChoiceEngine.ts`
- `src/components/common/ModuleSectionNav.tsx`
- `src/styles.css`
- `src/styles/65-cla-origo-profile-refresh.css`
- `tests/cp29-academic-lock.behavior.test.mjs`
- `tests/cp29-batch4-seed-transaction.test.mjs`
- `tests/cp111-origo-exam-choice.test.mjs`
- `tests/cp108-student-experience.test.cjs`
- `tests/cp76-vietnamese-names.test.mjs`
- `tests/cp79-six-gradient-theme.test.cjs`

## Verification

- Targeted engine, identity, transaction, and ORIGO tests: 61 passed, 0 failed.
- Regression scripts: `test:cp29:batch4`, `test:rules:static`, CP109/CP110/CP111/CP112, CP95, CP108, CP76, CP79, and `check:layout` all passed.
- TypeScript syntax transpilation: passed for the six modified TS/TSX files.
- Full production build/typecheck: BLOCKED; dependency installation did not complete in the isolated environment, and the offline npm cache lacks `yargs-parser`.
- Browser visual QA: not run.
- Firestore Emulator authorization: not run; do not claim end-to-end persistence verification.

## Official rule source

Văn bản hợp nhất 02/VBHN-BGDĐT (17/04/2026), Article 3 and Article 20. The exam includes two elective subjects; the candidate selects them from subjects studied in grade 12, with the foreign-language exception described in the regulation.

- https://xaydungchinhsach.chinhphu.vn/van-ban-hop-nhat-so-02-vbhn-bgddt-quy-che-thi-tot-nghiep-trung-hoc-pho-thong-119260419130804242.htm

## Explicit non-goals

- No migration of existing Firestore documents.
- No changes to Firestore Rules or production configuration.
- No change to the locked four-subject school curriculum or foreign-language identity.
- No deployment, push, pull request, merge, or remote write.
