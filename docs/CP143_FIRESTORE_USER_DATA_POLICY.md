# CP143 — Firestore as the Source of Truth for All User Data

**Status:** mandatory architecture requirement; implementation and release gate in progress.  
**Product module names:** ORIGO · NOESIS · ATLAS · PRONOIA · EVIDENTIA · PRAXIS · HAVEN.  
**Baseline:** `main`  
**No production deployment is authorized by this change.**

## 1. Non-negotiable rule

Every durable piece of data created, entered, selected, edited, or generated for an authenticated CLA user must be persisted to Firestore under that user's authenticated Firebase UID. This includes inputs, drafts, decisions, analysis snapshots, plans, check-ins, chat history, preferences, schedules, and user-owned file metadata.

A UI must never say "Đã lưu" unless the Firestore write has been acknowledged by the server. A browser-only write, React state update, local cache, IndexedDB record, or queued-but-unacknowledged write is not a successful cloud save.

Firestore is the canonical source of truth. The UI may keep temporary state in memory while the user edits. It may use Firestore's SDK cache/offline queue as transport support, but must clearly distinguish pending synchronization from server-confirmed persistence.

## 2. Canonical product modules and data ownership

The seven current product modules are named exactly as follows. Old route identifiers and Firestore collection IDs are internal compatibility identifiers only; they must not be displayed or described as current product module names.

| Current module | User-owned data that must persist |
|---|---|
| **ORIGO** | Account-linked learning profile, academic goals, curriculum selection, transcript, user-entered academic and learning information |
| **NOESIS** | Cognitive/learning assessment inputs, generated index snapshots, explanations, analysis history and provenance |
| **ATLAS** | Saved majors, universities, admission options, application preferences, aspiration worksheets and comparison history |
| **PRONOIA** | Decision drafts, target choices, scenario assumptions, simulations, selected strategies and decision history |
| **EVIDENTIA** | Evidence records, source references, result provenance, immutable snapshots and accessible history of user-facing decisions |
| **PRAXIS** | Action plans, interventions, check-ins, observed outcomes, reassessments and adaptation history |
| **HAVEN** | User-specific financial assumptions, affordability scenarios, scholarship interests, saved scholarships and eligibility-gap records |

Nexus Core is the administrative/operational workspace, not an eighth student product module. Student, Admin, Teacher and Parent access must remain role- and ownership-scoped; a role must never grant implicit access to another user's private records.

## 3. Data ownership and security

- Use `auth.currentUser.uid` as the sole owner identifier. Never accept a client-supplied owner UID as authorization.
- Every user-owned document carries `userId`, `schemaVersion`, a monotonic `revision` where concurrent edits are possible, and server-managed `createdAt`/`updatedAt`.
- Firestore Rules enforce owner-only reads/writes, active account state, role, and the existing product-consent gate where applicable.
- Deny collection-wide reads and cross-account access. Admin demo data remains scoped to the Admin's own demo UID; it is not a backdoor into student records.
- Use transactions/CAS for editable drafts and concurrent multi-device updates. A stale revision must surface a conflict, not overwrite newer data.
- Research consent is separate from product consent. Do not infer permission to use personal records for research from ordinary product use.
- Passwords, Firebase ID tokens, API keys, VAPID private keys, service-account credentials, and other secrets must never be copied into Firestore user records.

## 4. Required Firestore coverage

| User-data domain | Canonical Firestore location / policy |
|---|---|
| Account profile and role state | `users/{uid}` |
| ORIGO profile and academic record | `learning_profiles/{uid}`, `student_transcripts/{uid}` |
| NOESIS assessment history | `learning_profiles/{uid}/cognitive_history/{snapshotId}` |
| ATLAS saved workspace and aspirations | `atlas_workspaces/{uid}`, `atlas_aspiration_drafts/{uid}` |
| PRONOIA decision drafts | Existing `orion_drafts/{uid}` collection retained as an internal compatibility ID; user-facing name is PRONOIA |
| PRAXIS action/monitoring records | Existing `pulse_drafts/{uid}` compatibility collection and `learning_journeys/{uid}/cycles/{cycleId}` |
| EVIDENTIA evidence and lineage | Owner-scoped immutable evidence/history records, including `pipeline_evidence/{uid}/checks/{checkId}` and decision evidence snapshots |
| HAVEN financial/support inputs | Existing `haven_drafts/{uid}` plus owner-scoped saved scholarship/financial records |
| Guided-tour progress and preferences | `student_preferences/{uid}` |
| User-selected exam calendar | `exam_calendars/{uid}` |
| CLA Assistant questions and answers | `advisor_conversations/{uid}/turns/{turnId}` |
| Daily companion settings/check-ins | `daily_companion/{uid}` |
| Push subscription ownership metadata | `companion_push_devices/{uid}/subscriptions/{deviceId}` |
| Uploaded files | Binary in Firebase Storage; owner, path, type, size, checksum, consent and lifecycle metadata in Firestore |

The list is a coverage contract, not a claim that every path is already implemented or authorized by the current Rules. New user-data features must register their collection, schema and Rules tests before release. Official shared reference/catalog data (for example public university admission facts) is not duplicated into every user's private record; user-specific selections, notes, comparisons and generated outputs are persisted under that user's UID.

## 5. Firestore versus Firebase Storage

Firestore documents have a 1 MiB maximum size and are intended for structured records and queries. Therefore:
- text, structured fields, choices, chat turns, results, history, file metadata and ownership records go to Firestore;
- binary PDFs, images, audio and other uploaded files go to Firebase Storage with a UID-scoped path;
- Firestore stores the Storage path, original filename, MIME type, byte size, SHA-256 checksum, upload timestamp, source module, and lifecycle/consent state;
- never base64-embed large files into Firestore documents.

This keeps Firestore as the canonical index and ownership ledger for all user data without violating document limits.

## 6. Browser storage policy

- No localStorage or IndexedDB fallback may be reported as a saved user record.
- Existing local browser records may be read only by an explicit, owner-verified migration. Delete the old local copy only after a server-confirmed Firestore read verifies the migrated payload.
- sessionStorage may be used only for transient UI state such as a one-tab toast dedupe key; it is not a user-data database.
- Web Push device ownership is derived from the current browser subscription and verified against an owner-scoped Firestore record; never persist a UID/device binding in browser storage.
- Derived values that can be deterministically recomputed from already persisted source records need not be duplicated. If a generated answer, analysis, decision, or user-facing result is part of the user's history, persist its snapshot and provenance.
- A failed Firestore write must show an unsaved/error state and preserve the user's current editing buffer. Never silently downgrade to local-only storage.

## 7. Migration and release gates

Before calling this requirement complete:
1. Inventory every durable user input/output and every localStorage/IndexedDB write.
2. Move exam reminders, guided-tour progress, assistant conversations, and any remaining user-owned local records to Firestore.
3. Remove the PRONOIA local-only fallback; permission errors must be visible and must not claim a successful save.
4. Make ATLAS legacy import a verified migration and clear its browser copy only after the server confirms the exact migrated data.
5. Add owner/consent/schema/revision Rules and emulator tests for every new collection.
6. Add cross-account, sign-out, offline, reconnect, stale-revision, and multi-device tests.
7. Extend the account storage-status screen to enumerate every required record domain and show server-confirmed / empty / pending / error states.
8. Complete an explicit user-data export and deletion workflow; deleting an account must not leave orphaned Storage objects or subcollection records.
9. Complete browser QA with separate synthetic Student and Admin accounts.

## 8. Deployment boundary

This document and candidate Rules do not deploy anything. Production Firestore Rules, Firebase Storage Rules, Storage bucket configuration, indexes, and any migration must be reviewed and explicitly released. No Firebase or Vercel deployment is part of CP143 implementation work unless separately authorized.

For a separate, reviewable Rules release, `firebase.rules.cp143.json` points only to `firestore.rules.CANDIDATE_CP143`; it is intentionally not referenced by the Hosting-only `firebase.json` deployment. After the isolated CP143 Emulator gate passes and the project owner explicitly authorizes release, use:

```powershell
firebase deploy --only firestore:rules --config firebase.rules.cp143.json --project cognitive-learn-ai
```

Do not run this command before that authorization. It deploys Firestore Rules only; it does not deploy Hosting, Functions, Auth, Storage or indexes.


## 7. Export and account erasure

The dedicated optional Functions codebase in `functions-privacy/` provides two server-side callables:

- `claExportStudentData`: verifies the Firebase ID token (including revocation), requires a recently authenticated active Student account, and returns a bounded JSON snapshot of UID-owned root documents, nested subcollections and shared records. The export is limited to 2,500 documents and 4 MiB; it fails closed rather than returning a partial export.
- `claDeleteStudentAccount`: requires the same recent-authentication gate, a UUID request ID and an explicit typed confirmation. It recursively deletes the account's known Firestore roots and nested subcollections, shared records on both sides of a link, matching audit references, configured Storage objects under `users/{uid}/`, and the Firebase Authentication account. A retryable request lock is UID-scoped; the completion audit record contains the request ID and counts but no UID.

Both callables are **disabled by default** and the privacy Functions codebase is not part of the default `firebase.json`. They must not be deployed or enabled until the isolated emulator and staging acceptance, privacy review, and explicit deployment approval are complete.

The JSON export includes Firestore data and SHA-256 integrity metadata. It does not embed binary files. The current project environment has no configured Storage bucket and no active user-upload workflow. If Storage is enabled later, the canonical object prefix must be `users/{uid}/`; account erasure deletes that prefix when `CLA_STORAGE_BUCKET` is configured. A complete binary-file export and Storage Rules acceptance remain release gates.

Environment defaults:
- `CLA_USER_DATA_EXPORT_ENABLED=false`
- `CLA_ACCOUNT_ERASURE_ENABLED=false`
- `CLA_STORAGE_BUCKET=`
- `VITE_CLA_USER_DATA_EXPORT_ENABLED=false`
- `VITE_CLA_ACCOUNT_ERASURE_ENABLED=false`

No production deployment is authorized by this implementation.
