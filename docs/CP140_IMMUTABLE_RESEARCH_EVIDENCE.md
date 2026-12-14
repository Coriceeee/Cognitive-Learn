# CP140 — Immutable Research Evidence & Audit Trail

**Baseline:** `cp139-noesis-evidence-record`  
**Branch:** `cp140-immutable-research-evidence`  
**Status:** contract + integrity validation + fail-closed client boundary; server persistence is NOT enabled.

## 1. Objective

Implement the research evidence foundation described by the supplied *COGNITIVE_LEARN_RESEARCH_VALIDATION_MASTER_PROTOCOL* and *COGNITIVE_LEARN_FINAL_SUPPLEMENT_SPEC*.

The Master Protocol's Evidence Record table requires:
- result ID and result type;
- participant pseudonym, never a real name in research export;
- immutable input snapshot ID;
- engine and model/formula versions;
- feature version and dataset version;
- output value and probability only when calibrated;
- uncertainty separate from probability/confidence;
- factors and explanation method;
- evidence references and limitations;
- source versions, code commit hash and UTC creation time;
- human override with reviewer, reason and time.

The Protocol's data-governance section additionally requires immutable raw/source lineage, schema version, dataset freeze/version, participant-level separation, consent/assent, pseudonymization and role-based access. The Final Supplement requires consent before research, data minimization, security/role/consent, human review and an auditable decision trail.

## 2. CP140 implementation

### 2.1 Versioned contracts

`src/lib/researchEvidenceRecord.ts` defines:
- `cla-research-input-snapshot-v1`
- `cla-research-evidence-v1`

The input snapshot binds one pseudonym, feature version, capture time, allowlisted scalar feature map and source references. The evidence record binds the immutable snapshot ID and digest to the result, engine/model/formula versions, dataset/feature versions, output, uncertainty, factors, evidence references, limitations, source versions, code commit and optional human override.

### 2.2 Integrity digests

Both contracts support deterministic canonical JSON and SHA-256 content digests. The tests verify stable key ordering, content mutation detection, schema validation and linkage from result to snapshot.

**Important security distinction:** SHA-256 here is an integrity checksum, not a digital signature, identity proof or trusted timestamp. A party able to rewrite both a document and its digest can recompute the checksum. Authenticity and append-only guarantees require trusted server-side writes, restrictive IAM, immutable audit/version controls and (where required) KMS-backed signatures or an independently anchored manifest.

### 2.3 Consent and authorization gate

`evaluateResearchWriteGate` fails closed unless all applicable conditions are present:
- authenticated account and active research role;
- separate, current, approved research consent;
- consent not withdrawn;
- guardian approval verified when required by the approved age/ethics protocol;
- approved research notice version;
- ethics approval reference and approved protocol version;
- research-only data scope;
- pseudonym issued by a trusted service.

The gate does not infer research consent from `student_consents/{uid}`. That collection records product consent with `researchConsent: false` and explicitly does not verify a guardian's identity.

### 2.4 Browser access blocked

The candidate rules `firestore.rules.CANDIDATE_CP21` explicitly deny all browser-client read/write access to:
- `research_evidence_records/{recordId}`
- `research_input_snapshots/{snapshotId}`

A future trusted server may access these collections through the Admin SDK only after a separate security/privacy review and server-side verification. Admin SDK bypasses Firestore Rules; therefore the rules alone do not secure privileged code. IAM, service-account scope, endpoint authorization, consent re-checks, audit logging and operational controls remain mandatory.

No browser Firestore writer, Cloud Function, Admin SDK write, new collection deployment, production Rules deployment or Firebase deployment is introduced in CP140.

## 3. Pseudonymization and minimization

- Pseudonyms must be random opaque values issued by a trusted service; never derive them from UID, email, student ID, name, phone or a plain hash of an identifier.
- The identity-to-pseudonym lookup must be held separately from research records with stricter access.
- Research feature snapshots accept scalar features and stable source references only; direct-identifier field names are rejected.
- Source references must be opaque, controlled references—not free-text notes containing names or contact details.
- Research exports must not contain raw profile/transcript documents.
- Feature allowlists, transformations and units must be versioned before a production intake is enabled.

The validator rejects obvious direct-identifier field names. This is a technical safeguard, not a substitute for a reviewed feature allowlist, data classification or manual privacy review.

## 4. Append-only semantics and withdrawal

The intended storage contract is create-only:
- one immutable snapshot per frozen input state;
- one immutable result record per result;
- no client update/delete;
- corrections create a superseding record with a reason and link to the prior record;
- audit events identify the actor/service, action, time and reason without copying unnecessary personal data.

Immutability must not override participant rights or legal retention requirements. Before any real research intake, the protocol owner must approve a withdrawal SOP defining what is stopped immediately, what is deleted or de-identified, what must be retained for research integrity/legal obligations, how backups and downstream exports are handled, and how completion is verified. Do not silently promise that withdrawal deletes all backups or copies.

## 5. Explicit current limitations

CP140 does **not**:
- persist snapshots or Evidence Records to Firestore;
- create or verify participant pseudonyms;
- implement a parent/guardian identity-verification workflow;
- implement research consent UI or ethics approval workflow;
- create a dataset registry or freeze actual student data;
- implement KMS signatures, immutable bucket retention or WORM storage;
- grant a researcher role or deploy privileged server functions;
- change product consent or treat product consent as research consent.

The current real-student research write gate must remain closed. The existing student consent document is marked CANDIDATE and says it is not research consent or verified guardian consent.

## 6. Verification

```powershell
npm run test:cp140:immutable-research-evidence
npm run test:cp139:noesis-evidence-record
npm run check:layout
npm test
npm run build
```

Firestore Rules test (local Emulator only):

```powershell
# Use the repository's approved demo-cla emulator launcher and demo project.
# The test itself stops if FIRESTORE_EMULATOR_HOST is absent or not loopback.
node --test tests/firestore.rules.cp21.test.mjs
```

A passing test demonstrates software contract behavior only. It is not ethics approval, legal compliance, proof of data accuracy, psychometric validity or evidence of learning effectiveness.

## 7. Required approval gates before server persistence

1. Approve the research protocol, hypotheses, data dictionary and feature allowlist.
2. Approve participant information sheet, separate student assent and parent/guardian consent where applicable, with verified authority and versioned records.
3. Complete ethics/privacy/security review and define lawful basis, retention, withdrawal, access and breach response.
4. Approve pseudonym generation and separately protected identity mapping.
5. Define researcher roles, least-privilege IAM, server endpoint authorization and audit-log ownership.
6. Select storage controls: create-only transaction, immutable manifest, backup/retention, key management and independent digest/signature anchoring.
7. Complete Emulator, adversarial authorization, replay, duplicate-write, tamper, withdrawal and recovery tests.
8. Only then request explicit authorization to enable a staging server writer. Production deployment remains a separate explicit decision.

## 8. Claim boundary

The current CP140 result is a versioned schema, deterministic integrity helper, fail-closed research eligibility policy and client-deny candidate Rules. It is **not yet a persisted immutable research repository** and must not be presented as one.
