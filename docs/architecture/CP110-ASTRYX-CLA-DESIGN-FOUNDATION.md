# CP110 — CLA × Astryx Design Foundation

## Status
- Integration source: `cp110-astryx-cla-design-foundation` (historical). Current execution uses an isolated local workspace only; no push, PR, merge, fast-forward or deployment is authorized.
- Base: CP109 student-first experience commit `609099a98b7a0f153fe7b95c7c4c8dfb95f9c896`
- Scope: additive design-system foundation; no Vercel deployment, Firebase mutation, or production release.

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
4. Astryx package installation was initially gated. The implementation update below supersedes that gate after exact version pinning, generated lockfile, clean install, focused regression suite, and Vite build passed in GitHub Actions. Never hand-edit the lockfile.

## Non-goals / invariants
- No changes to Firestore schema/rules, authentication, consent, API routing, Gemini, ML models, prediction formulas, admissions scoring, or research evidence. Route destinations, ordering, access rules, and the four-stage journey's business logic remain unchanged; later shared adoption changes presentation only.
- No migration of the whole app to StyleX.
- No use of the Neutral theme as CLA's final brand.
- No Vercel deployment; direct fast-forward to `main` is allowed without a merge commit.

## Acceptance checks
- Existing CSS import order remains unchanged except for one final additive import.
- New styles are opt-in via `cla-ds-*` classes.
- Reduced-motion and increased-contrast preferences are represented.
- `node --test tests/cp110-astryx-foundation.test.cjs` passes.
- The branch workflow passed lockfile generation, `npm ci`, CP110/CP109 focused regressions, and `npm run build` on commit `80205f2b9702f435dffa1160890cf9ecd40ff3ce` (run `47479384127`).
- Browser-based visual review on desktop/mobile remains NOT TESTED. Do not claim full visual acceptance until that manual check is recorded.


## CP110 implementation update — real Astryx adoption

### Verified compatibility
- Astryx Core is pinned to `@astryxdesign/core@0.7.19`; its peer requirements are React/React DOM 19+ and `@stylexjs/stylex@^0.19.0`.
- CLA uses React/React DOM 19.2.7 and pins StyleX to 0.19.1.
- Astryx's Vite guide uses the published prebuilt CSS/JS and does not require a StyleX build plugin.
- The Neutral theme is deliberately not adopted. CLA owns its six-module palette and uses `defineTheme()` to preserve the existing daylight identity and light-only contrast contract.

### Implemented integration
1. Pin Astryx Core and StyleX in `package.json` and commit the matching lockfile. Current CI installs the committed lockfile with `npm ci`; it does not regenerate or write back dependency state.
2. Load Astryx reset and prebuilt component CSS before the existing CLA stylesheet stack.
3. Add `src/theme/claAstryxTheme.ts`, a CLA-owned theme with light/dark token pairs while the application remains in its verified light mode.
4. Apply the theme at the React root in `src/main.tsx`.
5. Adopt Astryx `Card` and `Badge` in the four-stage student journey, and use `Link` for navigation rather than styling navigation as an action button. The stages, destinations, GPA integrity gate and missing-data behavior remain CLA-owned.
6. Extend Astryx `Badge`, `Card`, `Button`, and `Link` into the shared module chooser, six-workspace identity strip, and common status notices. Preserve all six Vietnamese names and separate color identities; keep route destinations and permissions unchanged.
7. Retain Recharts for data visualization. Astryx Core does not provide a chart primitive in the inspected package, so do not replace CLA's existing chart engine. Evaluate Astryx `Table` separately in the relevant module only after data, empty, loading, responsive, and accessibility contracts are mapped.
8. Add integration contracts and CI verification for exact-lockfile install, focused regressions and build. CI must remain read-only.
9. Add a no-deploy Vercel ignored-build gate for both `main` and the CP110 integration branch. This is temporary for local QA; re-enable production deployment only after explicit authorization.

### Explicit non-goals
- No Firebase Authentication, Firestore Rules/schema/data, consent, API routing, Gemini, ML, prediction, admissions scoring or research-claim changes.
- No change to route destinations, access rules, or the four-stage student journey's business logic. Shared module labels and status surfaces use Astryx presentation components only.
- No remote write is authorized: no push, PR, merge, fast-forward, Vercel deployment, production release, or Firebase mutation.
- Astryx is beta software; its exact version is pinned and must pass the clean install/build gate before broader adoption.

### Verification status
- Static integration contracts: `tests/cp110-astryx-integration.test.cjs`.
- Automated checks: `.github/workflows/cla-cp110-astryx-integration.yml`.
- GitHub Actions run `47479677637` passed CP110 foundation, Astryx integration, shared-workspace contracts, CP76/CP109 focused regressions, and frontend/API build on commit `5456307dc786f602a78459103d4af605362fce31`.
- Current CP110 workflow runs verification only and has `contents: read`; lockfile auto-generation and workflow self-push were removed during the 2026-12-06 isolated safety revalidation. The workflow still uses the committed lockfile via `npm ci`.
- Vercel ignore policy skips both `main` and the integration branch until deployment is explicitly re-authorized. This is a no-deploy safeguard, not a preview deployment.
- Browser visual QA remains NOT TESTED; CP110 is technically green but not fully visually accepted.


## Current execution override — 2026-12-06

- Exact source baseline: `main` commit `9172f2634ad858e2c3bbf59677d4097beb1c89f8`.
- The current `meta/astryx` upstream `main` package manifest reports Core `0.7.20` (MIT; React/React DOM `>=19.0.0`; StyleX `^0.19.0`). CLA remains pinned to Core `0.7.19` and StyleX `0.19.1`; no upgrade is accepted until a clean dependency install, production build and runtime regression can be run.
- Local isolated revalidation: CP110 contracts 16/16 PASS; CP109 student-experience regressions 41/41 PASS.
- CP110 workflow is now read-only (`contents: read`), uses `npm ci` against the committed lockfile, and contains no self-commit/self-push step. A static test enforces this boundary.
- `npm ci` is currently blocked in the isolated environment by registry DNS `EAI_AGAIN`; production build and desktop/mobile browser visual acceptance remain NOT TESTED.
- This current execution override supersedes historical fast-forward/writeback notes above. No remote writes or deployment are permitted under the active CP110–CP120 handover.
