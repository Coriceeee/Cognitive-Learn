# Handover CP115 — EVIDENTIA Decision Passport

## Goal
Expose persistent, owner-bound decision evidence to the student without creating a duplicate store or weakening the existing Firestore contract.

## Implementation
- Route: `/evidentia`.
- Data source: existing `learning_journeys/{uid}/cycles` via `useClosedLoopJourney`.
- Read path: server-confirmed, current-UID scoped listener; bounded first page and existing pagination.
- Record: existing `JourneyEvidenceRecord` embedded in a REVIEWED cycle.
- UI: cycle inputs, target subjects, T0 snapshot status, self-reported check-ins, reassessment, evidence references, engine/dataset/feature/model versions, source versions, code-commit status, limitations and optional adaptive decision trace.
- Access: existing student `AccessGate`; the page never accepts a UID from the URL or user input.
- Writes: none. No new collection, schema, migration or Firestore Rules change.

## Claim boundaries
- `CONSISTENT` means the stored record replays structurally against the stored cycle. It does not authenticate the writer or prove source authenticity.
- Check-ins and reassessment are student self-reports.
- `participantPseudonym` is a cycle-local alias, not a research-grade participant pseudonym.
- `codeCommitHash` is currently `not_recorded`.
- The observed before/after difference is not a causal effect.
- Probability and uncertainty are not estimated.
- External ATLAS source references are not yet bound into the closed-loop passport.

## Tests
- `npm run test:handover:cp115:evidentia`
- Existing closed-loop and adaptive trace tests remain required.

## Remaining
- Add a controlled export/report after privacy review.
- Extend provenance to decisions made in ATLAS/NOESIS/PRONOIA outside a reviewed learning cycle.
- Record a trustworthy source/code revision reference without changing the immutable legacy record contract.
- Obtain independent scientific and privacy review before making research claims.
