# CP137 — Student First Journey

**Baseline:** `cp136-admissions-career-guidance` at `993cc348a930d5dcdf9aefe4222014b11bc21b13`  
**Working branch:** `cp137-student-first-journey`  
**Scope:** First-use student experience only.

## Product outcome

A first-time student can choose a useful starting point without learning internal module names:
- Explore majors and career directions.
- Check Vietnamese admissions information.
- Open the international study-abroad explorer.
- Start with their own academic profile and move to analysis only through the existing GPA verification gate.

The four-stage student journey remains in place as the explanatory path. The new intent entry is a shortcut, not a replacement dashboard or a new module.

## Changes

- Add a compact three-intent entry section to the student dashboard.
- Keep the learning-analysis shortcut bound to the existing `nextActionHref` and GPA integrity state.
- Make the first-use welcome choices plain-language and include a direct study-abroad entry.
- Add an explicit study-abroad link to the detailed student guide.
- Add a dedicated Haven guide and route Haven help to Haven, not Atlas.
- Recalculate the old completion flag so existing accounts can still receive the newly added Haven guide.
- Prevent the student welcome overlay from auto-opening on Admin, consent, task-directory or guide routes.
- Add keyboard focus management, Tab trapping, Escape dismissal and focus restoration to the guided dialog.
- Preserve existing route contracts, four-stage journey, student role model and module navigation.

## Non-goals and safety

- No Firebase Authentication, Firestore schema, Rules, student data or consent changes.
- No changes to GPA formulas, NOESIS indicators, ML models, prediction thresholds or admissions scoring.
- No change to the seven-module architecture or module ownership.
- No synthetic data presented as a real student result.
- No Vercel or Firebase deployment.

## Acceptance

- [ ] Dashboard exposes the three need-led starting paths.
- [ ] Vietnamese admissions and international study-abroad routes both resolve to existing Atlas pages.
- [ ] The analysis shortcut reuses the current server-confirmed GPA integrity gate.
- [ ] Haven's automatic and manual help opens the Haven guide.
- [ ] Existing users who completed the earlier six guides can still receive Haven's guide on first Haven visit.
- [ ] Welcome overlay is limited to student-facing routes.
- [ ] Dialog supports focus trap, Escape dismissal and focus restoration.
- [ ] CP130 and CP137 contract tests pass.
- [ ] Full offline regression and production build pass.
- [ ] Visual browser acceptance on desktop and mobile is completed separately.

## Verification commands

```powershell
npm run test:cp130:guided-onboarding
npm run test:cp137:student-first-journey
npm run test:cp121:student-first-action
npm run test:cp136:admissions-guidance
npm run check:layout
npm test
npm run build
```

Static contract tests and CI do not replace browser QA, live Firebase account verification or production smoke tests.
