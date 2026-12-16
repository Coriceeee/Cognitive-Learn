# CP144 — Persisted Career Exploration Profile

**Status:** implementation candidate; Firestore Emulator and production build are required before acceptance.  
**Owner scope:** authenticated Student UID only.  
**Deployment:** no production Rules, Firebase Hosting, or Vercel deployment is included.

## Objective

Complete the ATLAS career-exploration loop by persisting student-entered interests and personal-condition reflections, then making those saved inputs available to the local CLA Assistant. ORIGO academic evidence remains a separate source; the assistant does not send either dataset to Gemini for personal career advice.

## Firestore document

career_exploration_profiles/{uid}

Required fields: userId, schemaVersion 1, monotonic revision, server-managed updatedAt, ratings (optional integer 0–4 for each of the nine existing ATLAS interest domains), conditionAnswers (optional first / second answer per domain, each YES / NO / UNSURE), combineWithAcademic, and interestWeight (integer 0–100).

The document is a self-report record. Missing values remain missing; no default preference is invented.

## Behavior

1. ATLAS loads only a server-confirmed document for the current UID.
2. The student explicitly saves edits. The interface never claims success before the transaction and server read-back succeed.
3. Updates use a monotonic revision. A stale device receives a conflict and preserves its editing buffer.
4. Firestore Rules allow only the active owner with product consent to create/update; other accounts cannot read or list. The owner can still read or delete their own record after withdrawing product consent.
5. The student storage-status page, CP143 export and recursive erasure inventory include this collection.
6. CLA Assistant reads the saved profile only when answering a personal career question. It labels interests and condition answers as self-reported, never as a validated aptitude test.
7. No score, interest, or condition answer is sent to Gemini. No career probability or deterministic career-fit classification is produced.

## Acceptance

- Schema and domain validation tests pass.
- Firestore Emulator tests cover owner access, cross-account denial, consent withdrawal, malformed data, revision conflicts, and deletion.
- CP143 lifecycle inventory and student storage-status contract include the collection.
- npm test, the CP143 Emulator gate, TypeScript production build, and CP31/CP68 browser QA pass.
- Production deployment remains a separate, explicitly authorized release decision.
