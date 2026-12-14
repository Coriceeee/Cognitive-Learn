# CP140 — Research Governance Gate

**Status: DRAFT / NOT APPROVED FOR HUMAN-PARTICIPANT DATA COLLECTION**  
**Applies to:** Cognitive Learn AI research mode and any future student-level research Evidence Record.

## 1. Purpose and source alignment

This folder starts the ethics/privacy work required by the **COGNITIVE_LEARN_RESEARCH_VALIDATION_MASTER_PROTOCOL**. It operationalizes the protocol's requirements for understandable consent/assent, data minimization, pseudonymization, role-based access, withdrawal and separation of product use from research participation.

It also aligns with the **COGNITIVE_LEARN_FINAL_SUPPLEMENT_SPEC** requirements for consent before research, data minimization, role-based access, export/delete policy and a Research/Admin Lab with participant and consent status.

These files are review drafts only. They are not approved consent forms, legal advice, an ethics approval, or permission to collect student data.

## 2. Current repository boundary

- `student_consents/{uid}` is product consent only.
- `createProductConsentRecord` deliberately writes `researchConsent: false`.
- The student consent page explicitly says that product consent does not enroll a student in research.
- CP139 NOESIS Evidence Record is a read-only session view with `NOT_PERSISTED`.
- The current research scope and SAP files are candidate/draft documents; the SAP states that it is not frozen or approved for human-participant analysis.
- The existing `pipeline_evidence` collection is technical lineage and must not be repurposed as research data.

**Therefore: CP140 does not add a research-consent collection, participant enrollment UI, student-level score persistence, or research export.**

## 3. Approval items required before implementation

The project owner and supervising/research lead must complete and approve all items below. The repository must retain the approved version and approval evidence.

| Gate | Required evidence | Current repository status |
|---|---|---|
| Protocol | Frozen protocol version, research questions, outcomes and analysis plan | Candidate/draft |
| School/institution review | Written authorization and any required ethics review | Not evidenced here |
| Student assent | Age-appropriate, understandable assent version | Draft template only |
| Parent/guardian permission | Separate permission form and approved identity/authority verification method where applicable | Draft template only |
| Privacy notice | Data, purpose, recipients, retention, risks, rights and contact | Draft template only |
| Data management | Storage location, encryption, backup, retention, deletion and incident process | Not approved |
| Pseudonymization | Research ID generation and separately protected identity mapping | Not implemented |
| Access control | Researcher roles, least privilege, export approval and audit logging | Not approved for research mode |
| Withdrawal | Approved cutoff and handling of raw, processed, aggregate, backup and exported data | Draft SOP only |
| Security | Threat model, server authorization and Emulator allow/deny evidence | Incomplete |

Do not mark a gate PASS because a draft exists. A named approver, date, version and evidence reference are required.

## 4. Participant protection principles

1. Research participation is voluntary.
2. Declining or withdrawing from research must not remove access to core product functions, affect grades, influence admissions, or change treatment by teachers or the school.
3. Product consent is not research consent.
4. For a minor participant, the approved process must include the student's assent and the required parent/guardian permission; one does not silently substitute for the other.
5. Collect only fields tied to a prespecified research question.
6. Keep the identity-to-research-ID mapping separate from research records, under stricter access.
7. Use role-based, least-privilege access. Teacher/parent access to product data does not grant research-dataset access.
8. Explain what withdrawal can and cannot remove before participation.
9. Never describe immutable storage as overriding an approved deletion or withdrawal policy.
10. Demo/synthetic and external-dataset evidence must not be represented as observations from CLA student participants.

## 5. Research participant flow

Use the Master Protocol flow and record each state without exposing identity in the research dataset:

`approached → consented → baseline → randomized/assigned (if applicable) → T1 → T2 → analyzed`

Record a prespecified reason for non-enrollment or dropout where permitted. Do not pressure participants with repeated reminders. Do not infer consent from product usage, account creation, a teacher's request, or an Admin action.

## 6. Implementation sequence

1. Freeze and approve protocol, instruments, privacy notice and data-management plan.
2. Approve student assent and parent/guardian permission materials.
3. Approve the guardian verification process without collecting unnecessary identity documents.
4. Implement a trusted-server consent registry and pseudonymization service; no client-selected participant IDs.
5. Add role-based read/export authorization and audit events.
6. Add retention, withdrawal, backup and export handling.
7. Add Firestore Emulator and backend tests for all allow/deny cases.
8. Only then consider enabling research data collection and Evidence Record persistence.

Until every gate passes, keep research collection and NOESIS research persistence disabled.
