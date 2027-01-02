# ORIGO → ATLAS session handoff V4B1

Baseline 28e294f4339064c49422798ef36b96004453a77d. Three reusable self-reported year fields, admission year 2027 only. Explicit confirmation in ORIGO and explicit fill-empty import in ATLAS. Wish rank stays in the selected ATLAS context. Shared parser is extracted unchanged from V4A; no rule or outcome changes.

The session context is memory-only under the authorized app shell; changes in auth UID or session generation invalidate it. Reload and logout clear the values. Not a Firestore persistence feature, verified student record, research data or eligibility verdict. No new collection, URL payload, browser storage, AI input or Firestore Rules change. Candidate implementation requires full application build and browser account-switch/navigation testing.

V4B2 durable persistence remains blocked pending production Rules inspection and a scoped schema, migration, lifecycle and Emulator gate. Do not count V4B1 as completion of persistent ORIGO fields or EVIDENTIA archive.
