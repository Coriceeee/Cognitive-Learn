# CP143 — Firestore as the Source of Truth for All User Data

**Status:** mandatory architecture requirement; implementation and release gate in progress.  
**Branch:** `mvp-batch1-core-intelligence`  
**No production deployment is authorized by this change.**

## 1. Non-negotiable rule

Every durable piece of data created, entered, selected, edited, or generated for an authenticated CLA user must be persisted to Firestore under that user's authenticated Firebase UID. This includes inputs, drafts, decisions, analysis snapshots, plans, check-ins, chat history, preferences, schedules, and user-owned file metadata.

A UI must never say "Đã lưu" unless the Firestore write has been acknowledged by the server. A browser-only write, React state update, local cache, IndexedDB record, or queued-but-unacknowledged write is not a successful cloud save.

Firestore is the canonical source of truth. The UI may keep temporary state in memory while the user edits. It may use Firestore's SDK cache/offline queue as transport support, but must clearly distinguish pending synchronization from server-confirmed persistence.

## 2. Data ownership and security

- Use `auth.currentUser.uid` as the sole owner identifier. Never accept a client-supplied owner UID as authorization.
- Every user-owned document carries `userId`, `schemaVersion`, a monotonic `revision` where concurrent edits are possible, and server-managed `createdAt`/`updatedAt`.
- Firestore Rules enforce owner-only reads/writes, active account state, role, and the existing product-consent gate where applicable.
- Deny collection-wide reads and cross-account access. Admin demo data remains scoped to the Admin's own demo UID; it is not a backdoor into student records.
- Use transactions/CAS for editable drafts and concurrent multi-device updates. A stale revision must surface a conflict, not overwrite newer data.
- Research consent is separate from product consent. Do not infer permission to use personal records for research from ordinary product use.
- Passwords, Firebase ID tokens, API keys, VAPID private keys, service-account credentials, and other secrets must never be copied into Firestore user records.

## 3. Required coverage

| Data domain | Canonical Firestore location / policy |
|---|---|
| Account profile and role state | `users/{uid}` |
| SEED / ORIGO personal and academic profile | `learning_profiles/{uid}` |
| Academic transcript | `student_transcripts/{uid}` |
| Cognitive / NOESIS history | `learning_profiles/{uid}/cognitive_history/{snapshotId}` |
| ORION / PRONOIA drafts | `orion_drafts/{uid}` |
| PULSE / PRAXIS drafts and check-ins | `pulse_drafts/{uid}`, `learning_journeys/{uid}/cycles/{cycleId}` |
| HAVEN financial/support inputs | `haven_drafts/{uid}` |
| ATLAS personal workspace and saved options | `atlas_workspaces/{uid}`, `atlas_aspiration_drafts/{uid}` |
| User-selected exam calendar | `exam_calendars/{uid}` |
| Guided-tour progress and user preferences | `student_preferences/{uid}` |
| CLA Assistant questions and answers | `advisor_conversations/{uid}/turns/{turnId}` |
| Daily companion settings/check-ins | `daily_companion/{uid}` |
| Push subscription ownership metadata | `companion_push_devices/{uid}/subscriptions/{deviceId}` |
| Evidence and audit snapshots | Existing owner-scoped `cognitive_history`, `pipeline_evidence`, journey and decision records |
| Uploaded files | Binary in Firebase Storage; owner, path, type, size, checksum, consent and lifecycle metadata in Firestore |

The list is a coverage contract, not a claim that every path is already implemented. New user-data features must register their collection and Rules tests here before release.

## 4. Firestore versus Firebase Storage

Firestore documents have a 1 MiB maximum size and are intended for structured records and queries. Therefore:
- text, structured fields, choices, chat turns, results, history, file metadata and ownership records go to Firestore;
- binary PDFs, images, audio and other uploaded files go to Firebase Storage with a UID-scoped path;
- Firestore stores the Storage path, original filename, MIME type, byte size, SHA-256 checksum, upload timestamp, source module, and lifecycle/consent state;
- never base64-embed large files into Firestore documents.

This keeps Firestore as the canonical index and ownership ledger for all user data without violating document limits.

## 5. Browser storage policy

- No localStorage or IndexedDB fallback may be reported as a saved user record.
- Existing local browser records may be read only by an explicit, owner-verified migration. Delete the old local copy only after a server-confirmed Firestore read verifies the migrated payload.
- sessionStorage may be used only for transient UI state such as a one-tab toast dedupe key; it is not a user-data database.
- Derived values that can be deterministically recomputed from already persisted source records need not be duplicated. If a generated answer, analysis, decision, or user-facing result is part of the user's history, persist its snapshot and provenance.
- A failed Firestore write must show an unsaved/error state and preserve the user's current editing buffer. Never silently downgrade to local-only storage.

## 6. Migration and release gates

Before calling this requirement complete:
1. Inventory every durable user input/output and every localStorage/IndexedDB write.
2. Move exam reminders, guided-tour progress, assistant conversations, and any remaining user-owned local records to Firestore.
3. Remove the Orion local-only fallback; permission errors must be visible and must not claim a successful save.
4. Make Atlas legacy import a verified migration and clear its browser copy only after the server confirms the exact migrated data.
5. Add owner/consent/schema/revision Rules and emulator tests for every new collection.
6. Add cross-account, sign-out, offline, reconnect, stale-revision, and multi-device tests.
7. Extend the account storage-status screen to enumerate every required record domain and show server-confirmed / empty / pending / error states.
8. Complete an explicit user-data export and deletion workflow; deleting an account must not leave orphaned Storage objects or subcollection records.
9. Complete browser QA with separate synthetic Student and Admin accounts.

## 7. Deployment boundary

This document and candidate Rules do not deploy anything. Production Firestore Rules, Firebase Storage Rules, Storage bucket configuration, indexes, and any migration must be reviewed and explicitly released. No Firebase or Vercel deployment is part of CP143 implementation work unless separately authorized.
