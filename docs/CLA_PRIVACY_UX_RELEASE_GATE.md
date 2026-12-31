# CLA privacy and usability release gate — 2026-12-31
Status: engineering candidate, not legal sign-off or approval for real-student recruitment.
## Verified source inventory (not a production audit)
| Surface | Data | Evidence | Required operational check |
|---|---|---|---|
| Authentication | UID, email, display name, role, active flag, creation time | LoginPage.tsx; Firebase Auth; users/{uid} | Controller identity, access list, retention, lawful basis |
| ORIGO | profile, curriculum, transcript, optional finance, behavior, cognitive snapshot | StudentProfilePage.tsx; learning_profiles, student_transcripts | Data minimization, purpose, actual Rules and retention |
| Other student data | consent, drafts, plans, evidence, chat, calendar, preferences, shares, push devices | StudentStorageStatusPage.tsx; CP143 inventory | actual read/write coverage, device and deletion tests |
| AI services | chat question + up to eight bounded history turns + fixed page enum; Lumen allowlisted cognitive, behavior, growth and goal context | api/gemini-chat.ts; api/gemini-lumen.ts; api/public-source-search.ts; server/studentProductConsent.ts | verify server-side consent before Student Gemini chat/Lumen calls; public-source search transmits only allowlisted public query fields; verify provider contracts, retention/region and cross-border assessment |
| Privacy | consent record and lifecycle callables | StudentConsentPage.tsx; functions-privacy; StudentStorageStatusPage.tsx | verify deployed Rules/flags, recent-auth, export/erasure and residual copies |
## Release blockers
- Confirm controller and responsible contact, legal basis per purpose, applicable impact-assessment filings/transfer assessments and real dates. Never fabricate approval, signature or filing.
- Confirm guardian/child procedures and separate research consent. Public notice is not consent.
- Validate actual Firebase project, Rules, server APIs, logging, backup and data retention/deletion policies, and response process for privacy incidents. Keep existing flags unchanged until tested and authorized.
- Until safeguards are verified, recommend synthetic-only demonstrations; the public notice is advisory, not a complete enforced collection ban. If real-user collection must stop, arrange operational restrictions with the responsible owner.
- Gemini Lumen and the Gemini-powered chat now require an exact, current, owner-bound `student_consents/{uid}` product-consent record for Student accounts before external AI transmission. Deterministic local/verified answers remain available without Gemini. Admin access is a privileged demo path and must use synthetic data only. This does not constitute research consent or legal approval.
- Guided input is presentation-only. No partial cloud save, no removal of numeric measurement requirements, no fabricated zero. All sections remain in React state; existing transaction and validation remain. The review step reveals all fields before saving.
## Acceptance
1. Signed-out public notice without any auth/network script; support mail opens user's own mail client.
2. Existing login, role, consent, Firestore contracts pass. No credentials or new browser persistence added.
3. Guided route /origo/profile?guided=1: move forward/back, values remain; skip optional finance; review all fields; invalid numeric values still blocked; existing full form remains available.
4. Test on iOS/Android/desktop, record baseline and after time, completion and navigation errors using synthetic records only. No claimed improvement without measurements.
5. Direct Gemini chat and Lumen API calls fail closed for missing, stale, withdrawn, cross-account or malformed Student consent; local deterministic/verified answers remain available.


## Operational flag matrix — fail closed by default

| Capability | Client/build flag | Server flag | Current safe default |
|---|---|---|---|
| Student product-consent UI | `VITE_CLA_STUDENT_CONSENT_GATE` | No bypass; Gemini APIs verify the Firestore record directly | `false` in `.env.example`; `true` only in the isolated synthetic QA example |
| Student Gemini chat and Lumen | No client flag can grant consent | Server reads `student_consents/{uid}` for each Student request | Missing, stale, withdrawn, malformed or unreadable consent blocks external Gemini; local/verified answers remain available |
| User data export | `VITE_CLA_USER_DATA_EXPORT_ENABLED` | `CLA_USER_DATA_EXPORT_ENABLED` | Both `false` |
| Account erasure | `VITE_CLA_ACCOUNT_ERASURE_ENABLED` | `CLA_ACCOUNT_ERASURE_ENABLED` | Both `false` |
| Consent-withdrawal share cleanup | Not applicable | `CLA_CONSENT_REVOCATION_ENABLED` | `false` |

### Deployment constraints

- When `VITE_CLA_STUDENT_CONSENT_GATE=false`, the Student consent page is preview-only and cannot create a new product-consent record. A Student without an already accepted server record cannot use external Gemini chat/Lumen; deterministic and verified local responses remain available.
- Enable the Student consent UI only after the current Firestore Rules candidate has passed Emulator acceptance, has been deployed to the exact target Firebase project, and read/write behavior has been verified with a synthetic test account. Do not copy the QA value into production automatically.
- Export, erasure and withdrawal-cleanup functions live in the separate `functions-privacy` codebase and `firebase.privacy.json`. The default `firebase.json` intentionally does not deploy that codebase. Keep both client and server flags disabled until staging, privacy review, operational ownership and explicit authorization are complete.
- `.env.example` documents safe defaults; it is not evidence of the values currently configured in Vercel or Firebase production.
