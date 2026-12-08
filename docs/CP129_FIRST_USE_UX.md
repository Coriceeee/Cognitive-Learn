# CP129 — First-use UX and workflow clarity

## Purpose
Reduce the cognitive load for a first-time student without replacing the existing product structure or deleting implemented routes.

## Scope
- Student dashboard: keep the three intent choices visible; move the longer four-stage explanation behind a disclosure.
- ATLAS: make the three admission-decision steps the primary entry path; hide secondary research tools until requested; retain every existing destination.
- PRONOIA: explain the actual three-step workflow in plain Vietnamese; keep technical input observatory available behind a disclosure; retain input, scenario, roadmap, finance, and closed-loop routes.
- Update the student role-isolation contract to the current user-facing Haven label.
- Add responsive, dark-theme, and reduced-motion styling.

## Non-goals and safety
- No Firestore schema, rules, student data, authentication, secrets, or ML logic changed.
- No production deployment, Vercel action, Firebase deployment, or data migration.
- No existing routes or business functions are intentionally removed.
- Simulation outputs remain described as rule-based assumptions, not calibrated probabilities or guaranteed score gains.

## Acceptance gates
1. CP129 static UX contract passes.
2. CP128 focused first-use contract and decision/navigation tests pass.
3. Full repository npm test passes.
4. Repository layout and static Firestore Rules checks pass.
5. Production build passes in CI.
6. Manual browser review is still required for visual quality and real route behavior; static tests alone are not visual acceptance.

## Expected user outcome
A new student can understand the main purpose, find the first task, follow ATLAS's admission journey, and understand how PRONOIA moves from a goal to a chosen study plan without needing to learn internal module names first.
