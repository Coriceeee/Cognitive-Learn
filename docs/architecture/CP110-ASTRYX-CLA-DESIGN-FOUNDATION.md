# CP110 — CLA × Astryx Design Foundation

## Status
- Work branch: `cp110-astryx-cla-design-foundation`
- Base: CP109 student-first experience commit `609099a98b7a0f153fe7b95c7c4c8dfb95f9c896`
- Scope: additive design-system foundation; no merge, deploy, Firebase mutation, or production release.

## Verified repository constraints
- React and React DOM are 19.2.7; Vite 8.3.5; TypeScript 6.0.3; Tailwind 4.3.0; Recharts 3.8.1.
- The app is a Vite SPA with a central `src/main.tsx` entry and a long ordered CSS stack in `src/styles.css`.
- Existing CLA theme tokens and visual styles are already in production-facing use.
- Astryx Core README documents Vite support with prebuilt CSS and requires React 19+.
- Astryx Core is published as `@astryxdesign/core`; its repository package manifest was observed at 0.7.19 during this CP.

## Design decision
Astryx is a component foundation, not a replacement for CLA's identity or product architecture. CLA owns semantic tokens, module color identities, interaction language, and information hierarchy. Astryx components may be adopted incrementally after compatibility and visual-regression checks.

## Changes in this CP
1. Add CLA-owned semantic design tokens and opt-in primitives in `src/styles/61-cla-astryx-foundation.css`.
2. Load the new stylesheet after the existing stack, without changing existing selectors or resets.
3. Add static contract tests for stylesheet ordering, token presence, and accessibility preferences.
4. Keep the Astryx package install gated until the exact package versions, theme package availability, npm lockfile update, and clean local Vite build can be verified together. Do not hand-edit the lockfile.

## Non-goals / invariants
- No changes to Firestore schema/rules, authentication, consent, API routing, Gemini, ML models, prediction formulas, admissions scoring, research evidence, or six-module navigation.
- No migration of the whole app to StyleX.
- No use of the Neutral theme as CLA's final brand.
- No merge or Vercel deployment.

## Acceptance checks
- Existing CSS import order remains unchanged except for one final additive import.
- New styles are opt-in via `cla-ds-*` classes.
- Reduced-motion and increased-contrast preferences are represented.
- `node --test tests/cp110-astryx-foundation.test.cjs` passes.
- Full production build and existing regression suite must be run in a local checkout before declaring CP110 complete.


## CP110 implementation update — real Astryx adoption

### Verified compatibility
- Astryx Core is pinned to `@astryxdesign/core@0.7.19`; its peer requirements are React/React DOM 19+ and `@stylexjs/stylex@^0.19.0`.
- CLA uses React/React DOM 19.2.7 and pins StyleX to 0.19.1.
- Astryx's Vite guide uses the published prebuilt CSS/JS and does not require a StyleX build plugin.
- The Neutral theme is deliberately not adopted. CLA owns its six-module palette and uses `defineTheme()` to preserve the existing daylight identity and light-only contrast contract.

### Implemented integration
1. Pin Astryx Core and StyleX in `package.json`; the CP110 workflow generates and commits the matching npm lockfile instead of hand-editing it.
2. Load Astryx reset and prebuilt component CSS before the existing CLA stylesheet stack.
3. Add `src/theme/claAstryxTheme.ts`, a CLA-owned theme with light/dark token pairs while the application remains in its verified light mode.
4. Apply the theme at the React root in `src/main.tsx`.
5. Adopt Astryx `Card`, `Badge`, and `Button` in the four-stage student journey. The stages, destinations, GPA integrity gate and missing-data behavior remain CLA-owned.
6. Add integration contracts and a branch-only CI workflow for lockfile generation, focused regressions and build.
7. Add a branch-specific Vercel ignored-build gate: the CP110 work branch is skipped by Vercel; other branches continue their normal build policy.

### Explicit non-goals
- No Firebase Authentication, Firestore Rules/schema/data, consent, API routing, Gemini, ML, prediction, admissions scoring or research-claim changes.
- No change to the six-module navigation or four-stage student journey.
- No merge to `main`, no production release and no deployment.
- Astryx is beta software; its exact version is pinned and must pass the clean install/build gate before broader adoption.

### Verification status
- Static integration contracts: `tests/cp110-astryx-integration.test.cjs`.
- Automated checks: `.github/workflows/cla-cp110-astryx-integration.yml`.
- Do not mark CP110 complete until the branch workflow reports successful lockfile generation, `npm ci`, CP110/CP109 focused regressions and `npm run build`.
