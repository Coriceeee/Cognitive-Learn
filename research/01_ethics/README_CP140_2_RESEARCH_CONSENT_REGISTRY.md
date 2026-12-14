# CP140.2 — Research Consent Registry Contract

**Status: DESIGN / IMPLEMENTATION CORE ONLY — NOT ENABLED FOR PARTICIPANT ENROLMENT**

## Source requirements

This slice follows the COGNITIVE_LEARN_RESEARCH_VALIDATION_MASTER_PROTOCOL:

- §16 Ethics, privacy and safety for minors: understandable consent/assent; purpose, data, retention, access, risk and withdrawal information; data minimization; separate research ID and identity table; role-based access; withdrawal handling; separate research-mode consent.
- §6 participant flow: approached → consented → baseline → randomized/assigned → T1 → T2 → analyzed, with dropout reasons.
- §17 research data model: participant pseudonym and consent status.
- COGNITIVE_LEARN_FINAL_SUPPLEMENT_SPEC: §10 Privacy, Safety & Bias and §14 Research/Admin Lab, including participant/consent status and role-based access.

## Data boundaries

The proposed Firestore collection names are contracts only; this slice creates no collection and no Firestore write path:

| Collection (proposed) | Contents | Access boundary |
|---|---|---|
| `research_identity_map/{authUid}` | auth UID ↔ random research pseudonym | Trusted server only; never export |
| `research_participants/{pseudonym}` | pseudonym, verified participant category, consent status, protocol/data-dictionary versions | Trusted Research/Admin service only |
| `research_consent_events/{eventId}` | append-only consent decision, form/protocol versions, actor role, opaque evidence/verification refs, integrity hash | Trusted server append; approved researcher read |
 
Identity mapping is intentionally separate from participant and consent-event records. The research pseudonym is random (192 bits); it is not derived from the account UID. The identity map is a sensitive re-linking table and remains protected even though the research dataset is pseudonymized.

## Consent state machine

- `MINOR`: both `student_assent = GRANTED` and `guardian_permission = GRANTED` are required.
- `ADULT`: `adult_self_consent = GRANTED` is required.
- Any current-protocol `DECLINED` decision blocks enrollment.
- Any current-protocol `WITHDRAWN` decision blocks future research collection immediately.
- A previous-protocol event without a current-protocol decision yields `RECONSENT_REQUIRED`.
- A pending packet never authorizes collection.
- Product consent in `student_consents/{uid}` never satisfies any research consent requirement.

Consent events are append-only. A new decision creates a new event; do not overwrite the earlier decision. The latest event per required consent type controls current eligibility. Events are integrity-hashed using `cla-json-c14n-v1`; this is tamper-evidence against a trusted digest, not proof that the source consent was genuine.

## Trusted verification requirements

- Student assent must be recorded only after the authenticated student actor is verified by the server.
- Guardian permission requires an independently verified guardian-authority result from an approved workflow. The event records the version of that verification workflow and an opaque verification reference. A client checkbox, role label, parent sharing link or caller-supplied `guardianVerified=true` is not sufficient.
- Adult consent requires an authenticated adult-participant path; do not infer adulthood from a student role or an unverified client field.
- Participant category (`MINOR` / `ADULT`) must come from a documented, approved eligibility-verification process. The participant record stores only the category, policy version, opaque verification reference, verification time and verifier role; it does not store date of birth. Do not collect a full date of birth merely to drive this state machine.
- Consent artifact content, signature images, guardian names, phone numbers, email addresses and identity documents are not stored in the research event. `evidenceRef` and `verificationRef` are opaque references to separately governed records.

## Governance gate

A registry event cannot be constructed unless the server has an approved governance manifest containing protocol, institution authorization, ethics decision (including a documented `NOT_REQUIRED` determination when applicable), participant-eligibility policy version, actor-authentication policy version, guardian-verification workflow version, notice/form versions, retention policy, withdrawal SOP, data-dictionary version, approver reference and a non-empty allowlist of approved data scopes.

This code cannot create its own approval. Draft files, environment flags, product consent or an Admin account do not constitute ethics/institutional approval.

## Collection gate

`canCollectResearchData` is a fail-closed policy check. Collection requires all of:
1. server-side registry feature flag explicitly true;
2. approved governance manifest;
3. participant status `ACTIVE`;
4. matching active protocol version;
5. requested data scope present in the approved allowlist.

No browser-controlled flag is trusted. No route, callable endpoint, Admin SDK adapter, scheduled job, Firestore Rules grant, research export or deployment is introduced in CP140.2.

## Files

- `research/08_evidence/research_consent_event.schema.json`
- `research/03_data/schema/research_participant.schema.json`
- `research/03_data/schema/research_identity_map.schema.json`
- `functions-privacy/src/researchPseudonym.mjs`
- `functions-privacy/src/researchConsentRegistry.mjs`
- `tests/cp140-research-consent-registry.test.mjs`

## Verification

```powershell
npm run test:cp140:research-consent-registry
npm run verify:cp140:static
```

CI evidence (14/12/2026): GitHub Actions run #13 passed the CP140 suite (38 tests), CP139/CP138 regressions, existing product-consent/share-revocation/server-cleanup suites (66 additional tests), and the frontend/API production build. This verifies the focused branch workflow only; it does not authorize participant enrolment or production deployment.
