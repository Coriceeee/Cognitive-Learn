import { test } from "node:test";
import assert from "node:assert/strict";
import { generateResearchPseudonym, isResearchPseudonym } from "../functions-privacy/src/researchPseudonym.mjs";
import {
  buildResearchIdentityMapRecord,
  buildResearchParticipantRecord,
  canCollectResearchData,
  createResearchConsentEvent,
  deriveResearchConsentStatus,
  isResearchGovernanceApproved,
  verifyResearchConsentEvent
} from "../functions-privacy/src/researchConsentRegistry.mjs";

const NOW = "2026-12-14T08:00:00.000Z";
const PSEUDONYM = "rp_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const APPROVAL = Object.freeze({
  status: "APPROVED",
  approvalRef: "approval-2026-001",
  institutionAuthorizationRef: "school-auth-2026-001",
  ethicsDecision: "APPROVED",
  ethicsDecisionRef: "ethics-review-2026-001",
  protocolVersion: "protocol-v1.0",
  participantEligibilityPolicyVersion: "eligibility-v1.0",
  actorVerificationPolicyVersion: "actor-auth-v1.0",
  guardianVerificationWorkflowVersion: "guardian-verify-v1.0",
  privacyNoticeVersion: "privacy-v1.0",
  studentAssentVersion: "assent-v1.0",
  guardianPermissionVersion: "guardian-v1.0",
  adultConsentVersion: "adult-consent-v1.0",
  retentionPolicyVersion: "retention-v1.0",
  withdrawalSopVersion: "withdrawal-v1.0",
  dataDictionaryVersion: "dictionary-v1.0",
  approvedByRef: "reviewer-ref-001",
  approvedByRole: "institutional_reviewer",
  approvedAt: NOW,
  approvedDataScopes: ["weekly-plan-completion", "approved-survey-items"]
});
const makeEvent = (overrides = {}) => createResearchConsentEvent({
  participantPseudonym: PSEUDONYM,
  participantCategory: "MINOR",
  consentType: "student_assent",
  decision: "GRANTED",
  actorRole: "student",
  actorRef: PSEUDONYM,
  verificationMethod: "AUTHENTICATED_STUDENT_SESSION",
  verificationRef: null,
  evidenceRef: "consent-artifact-001",
  recordedAt: NOW,
  eventId: "00000000-0000-4000-8000-000000000001",
  ...overrides
}, { governanceApproval: APPROVAL });
const makeGuardianEvent = (overrides = {}) => createResearchConsentEvent({
  participantPseudonym: PSEUDONYM,
  participantCategory: "MINOR",
  consentType: "guardian_permission",
  decision: "GRANTED",
  actorRole: "verified_guardian",
  actorRef: "guardian-pseudo-001",
  verificationMethod: "APPROVED_GUARDIAN_VERIFICATION",
  verificationRef: "guardian-verification-001",
  evidenceRef: "guardian-consent-artifact-001",
  recordedAt: "2026-12-14T08:01:00.000Z",
  eventId: "00000000-0000-4000-8000-000000000002",
  ...overrides
}, { governanceApproval: APPROVAL });
const makeAdultEvent = (overrides = {}) => createResearchConsentEvent({
  participantPseudonym: PSEUDONYM,
  participantCategory: "ADULT",
  consentType: "adult_self_consent",
  decision: "GRANTED",
  actorRole: "adult_participant",
  actorRef: PSEUDONYM,
  verificationMethod: "AUTHENTICATED_ADULT_SESSION",
  verificationRef: null,
  evidenceRef: "adult-consent-artifact-001",
  recordedAt: NOW,
  eventId: "00000000-0000-4000-8000-000000000003",
  ...overrides
}, { governanceApproval: APPROVAL });

test("CP140-R01: research pseudonym is random, opaque and independent of account UID", () => {
  const first = generateResearchPseudonym(size => Buffer.alloc(size, 1));
  const second = generateResearchPseudonym(size => Buffer.alloc(size, 2));
  assert.ok(isResearchPseudonym(first));
  assert.ok(isResearchPseudonym(second));
  assert.notEqual(first, second);
  assert.equal(first.length, 35);
  assert.equal(isResearchPseudonym("student_001"), false);
});

test("CP140-R02: pseudonym generator fails closed for weak or malformed entropy", () => {
  assert.throws(() => generateResearchPseudonym(() => Buffer.alloc(8)));
  assert.throws(() => generateResearchPseudonym(() => "not-random-bytes"));
});

test("CP140-R03: governance is not approved when any required approval/version is missing", () => {
  assert.equal(isResearchGovernanceApproved(APPROVAL), true);
  assert.equal(isResearchGovernanceApproved({ ...APPROVAL, status: "DRAFT" }), false);
  assert.equal(isResearchGovernanceApproved({ ...APPROVAL, institutionAuthorizationRef: "" }), false);
  assert.equal(isResearchGovernanceApproved({ ...APPROVAL, approvedDataScopes: [] }), false);
  assert.equal(isResearchGovernanceApproved({ ...APPROVAL, ethicsDecision: "PENDING" }), false);
});

test("CP140-R04: an ethics no-review determination must still have an evidence reference", () => {
  assert.equal(isResearchGovernanceApproved({
    ...APPROVAL, ethicsDecision: "NOT_REQUIRED", ethicsDecisionRef: "ethics-determination-001"
  }), true);
  assert.equal(isResearchGovernanceApproved({
    ...APPROVAL, ethicsDecision: "NOT_REQUIRED", ethicsDecisionRef: ""
  }), false);
});

test("CP140-R05: student assent event uses approved form version and is tamper-evident", () => {
  const event = makeEvent();
  assert.equal(event.formVersion, APPROVAL.studentAssentVersion);
  assert.equal(event.noticeVersion, APPROVAL.privacyNoticeVersion);
  assert.equal(event.protocolVersion, APPROVAL.protocolVersion);
  assert.equal(verifyResearchConsentEvent(event), true);
  assert.equal(verifyResearchConsentEvent({ ...event, decision: "DECLINED" }), false);
});

test("CP140-R06: guardian permission requires independently verified authority reference", () => {
  const input = {
    participantPseudonym: PSEUDONYM,
    participantCategory: "MINOR",
    consentType: "guardian_permission",
    decision: "GRANTED",
    actorRole: "verified_guardian",
    actorRef: "guardian-pseudo-001",
    verificationMethod: "APPROVED_GUARDIAN_VERIFICATION",
    verificationRef: "guardian-verification-001",
    evidenceRef: "guardian-consent-artifact-001",
    recordedAt: NOW,
    eventId: "00000000-0000-4000-8000-000000000004"
  };
  assert.equal(verifyResearchConsentEvent(createResearchConsentEvent(input, { governanceApproval: APPROVAL })), true);
  assert.throws(() => createResearchConsentEvent({ ...input, verificationRef: null }, { governanceApproval: APPROVAL }), /GUARDIAN_VERIFICATION_REQUIRED/);
  assert.throws(() => createResearchConsentEvent({ ...input, verificationMethod: "CLIENT_CHECKBOX" }, { governanceApproval: APPROVAL }), /ACTOR_NOT_VERIFIED/);
});

test("CP140-R07: adult self-consent is a separate consent path", () => {
  assert.equal(verifyResearchConsentEvent(makeAdultEvent()), true);
  assert.throws(() => createResearchConsentEvent({
    participantPseudonym: PSEUDONYM, participantCategory: "MINOR",
    consentType: "adult_self_consent", decision: "GRANTED",
    actorRole: "adult_participant", actorRef: PSEUDONYM,
    verificationMethod: "AUTHENTICATED_ADULT_SESSION", verificationRef: null,
    evidenceRef: "adult-consent-artifact-001", recordedAt: NOW
  }, { governanceApproval: APPROVAL }), /TYPE_CATEGORY_MISMATCH/);
});

test("CP140-R08: unknown and direct-identifier fields are rejected", () => {
  assert.throws(() => makeEvent({ email: "student@example.test" }), /UNAPPROVED_FIELD/);
  assert.throws(() => makeEvent({ authUid: "student_001" }), /UNAPPROVED_FIELD/);
  assert.throws(() => makeEvent({ guardianName: "Example" }), /UNAPPROVED_FIELD/);
  assert.throws(() => makeEvent({ signature: "base64" }), /UNAPPROVED_FIELD/);
});

test("CP140-R09: a minor is pending until BOTH assent and guardian permission are granted", () => {
  const assent = makeEvent();
  assert.equal(deriveResearchConsentStatus({
    participantPseudonym: PSEUDONYM, participantCategory: "MINOR",
    events: [assent], governanceApproval: APPROVAL
  }), "PENDING");
  assert.equal(deriveResearchConsentStatus({
    participantPseudonym: PSEUDONYM, participantCategory: "MINOR",
    events: [assent, makeGuardianEvent()], governanceApproval: APPROVAL
  }), "ACTIVE");
});

test("CP140-R10: an adult requires adult self-consent, not minor consent events", () => {
  assert.equal(deriveResearchConsentStatus({
    participantPseudonym: PSEUDONYM, participantCategory: "ADULT",
    events: [makeAdultEvent()], governanceApproval: APPROVAL
  }), "ACTIVE");
});

test("CP140-R11: a later withdrawal immediately removes active research eligibility", () => {
  const assent = makeEvent();
  const guardian = makeGuardianEvent();
  const withdrawal = makeEvent({
    decision: "WITHDRAWN",
    recordedAt: "2026-12-14T08:02:00.000Z",
    eventId: "00000000-0000-4000-8000-000000000005"
  });
  assert.equal(deriveResearchConsentStatus({
    participantPseudonym: PSEUDONYM, participantCategory: "MINOR",
    events: [assent, guardian, withdrawal], governanceApproval: APPROVAL
  }), "WITHDRAWN");
});

test("CP140-R12: prior-protocol consent requires re-consent for that consent type only", () => {
  const oldApproval = { ...APPROVAL, protocolVersion: "protocol-v0.9" };
  const oldAssent = createResearchConsentEvent({
    participantPseudonym: PSEUDONYM, participantCategory: "MINOR",
    consentType: "student_assent", decision: "GRANTED",
    actorRole: "student", actorRef: PSEUDONYM,
    verificationMethod: "AUTHENTICATED_STUDENT_SESSION", verificationRef: null,
    evidenceRef: "old-assent-artifact-001", recordedAt: NOW,
    eventId: "00000000-0000-4000-8000-000000000006"
  }, { governanceApproval: oldApproval });
  assert.equal(deriveResearchConsentStatus({
    participantPseudonym: PSEUDONYM, participantCategory: "MINOR",
    events: [oldAssent], governanceApproval: APPROVAL
  }), "RECONSENT_REQUIRED");
  assert.equal(deriveResearchConsentStatus({
    participantPseudonym: PSEUDONYM, participantCategory: "MINOR",
    events: [oldAssent, makeEvent()], governanceApproval: APPROVAL
  }), "PENDING");
});

test("CP140-R13: event set rejects cross-participant and tampered history", () => {
  const event = makeEvent();
  assert.throws(() => deriveResearchConsentStatus({
    participantPseudonym: "rp_BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB",
    participantCategory: "MINOR", events: [event], governanceApproval: APPROVAL
  }), /PARTICIPANT_MISMATCH/);
  assert.throws(() => deriveResearchConsentStatus({
    participantPseudonym: PSEUDONYM, participantCategory: "MINOR",
    events: [{ ...event, evidenceRef: "changed-evidence-ref" }], governanceApproval: APPROVAL
  }), /INTEGRITY_FAILED/);
});

test("CP140-R14: identity mapping is separate from the research participant record", () => {
  const participant = buildResearchParticipantRecord({
    participantPseudonym: PSEUDONYM,
    eligibilityAttestation: {
      participantPseudonym: PSEUDONYM, participantCategory: "MINOR",
      policyVersion: APPROVAL.participantEligibilityPolicyVersion,
      verificationRef: "eligibility-check-001", verifiedAt: NOW,
      verifiedByRole: "school_authorized_staff"
    },
    consentEvents: [makeEvent(), makeGuardianEvent()], governanceApproval: APPROVAL,
    createdAt: NOW, updatedAt: NOW
  });
  const mapping = buildResearchIdentityMapRecord({
    authUid: "student_001", participantRecord: participant,
    consentEvents: [makeEvent(), makeGuardianEvent()],
    governanceApproval: APPROVAL, createdAt: NOW
  });
  assert.equal(mapping.authUid, "student_001");
  assert.equal(mapping.participantPseudonym, PSEUDONYM);
  assert.equal(Object.hasOwn(participant, "authUid"), false);
  assert.equal(Object.hasOwn(participant, "email"), false);
  assert.equal(Object.hasOwn(participant, "fullName"), false);
  assert.equal(participant.consentStatus, "ACTIVE");
  assert.throws(() => buildResearchIdentityMapRecord({
    authUid: "student_001", participantRecord: participant,
    consentEvents: [makeEvent(), makeGuardianEvent({ decision: "WITHDRAWN" })],
    governanceApproval: APPROVAL, createdAt: NOW
  }), /REQUIRES_ACTIVE_CONSENT/);
});

test("CP140-R15: collection remains disabled until governance, consent and scope all pass", () => {
  const events = [makeEvent(), makeGuardianEvent()];
  const participant = buildResearchParticipantRecord({
    participantPseudonym: PSEUDONYM,
    eligibilityAttestation: {
      participantPseudonym: PSEUDONYM, participantCategory: "MINOR",
      policyVersion: APPROVAL.participantEligibilityPolicyVersion,
      verificationRef: "eligibility-check-001", verifiedAt: NOW,
      verifiedByRole: "school_authorized_staff"
    },
    consentEvents: events, governanceApproval: APPROVAL,
    createdAt: NOW, updatedAt: NOW
  });
  const args = {
    registryEnabled: true, governanceApproval: APPROVAL,
    participantRecord: participant, consentEvents: events,
    requestedDataScope: "weekly-plan-completion"
  };
  assert.deepEqual(canCollectResearchData({ ...args, registryEnabled: false }), {
    allowed: false, reason: "REGISTRY_DISABLED"
  });
  assert.deepEqual(canCollectResearchData({
    ...args, participantRecord: { ...participant, consentStatus: "PENDING" }
  }), { allowed: false, reason: "PARTICIPANT_NOT_CONSENTED" });
  assert.deepEqual(canCollectResearchData({ ...args, requestedDataScope: "full-transcript" }), {
    allowed: false, reason: "DATA_SCOPE_NOT_APPROVED"
  });
  assert.deepEqual(canCollectResearchData(args), { allowed: true, reason: "APPROVED" });
});

test("CP140-R16: collection cannot start under draft or missing governance approval", () => {
  assert.deepEqual(canCollectResearchData({
    registryEnabled: true, governanceApproval: { ...APPROVAL, status: "DRAFT" },
    participantRecord: { participantPseudonym: PSEUDONYM, participantCategory: "ADULT", consentStatus: "ACTIVE", protocolVersion: "protocol-v1.0" },
    consentEvents: [makeAdultEvent()],
    requestedDataScope: "weekly-plan-completion"
  }), { allowed: false, reason: "GOVERNANCE_NOT_APPROVED" });
});

test("CP140-R17: a stale participant summary cannot override a withdrawal event", () => {
  const events = [makeEvent(), makeGuardianEvent(), makeEvent({
    decision: "WITHDRAWN",
    recordedAt: "2026-12-14T08:02:00.000Z",
    eventId: "00000000-0000-4000-8000-000000000007"
  })];
  const participant = {
    participantPseudonym: PSEUDONYM, participantCategory: "MINOR",
    eligibilityPolicyVersion: APPROVAL.participantEligibilityPolicyVersion,
    eligibilityVerificationRef: "eligibility-check-001", eligibilityVerifiedAt: NOW,
    eligibilityVerifiedByRole: "school_authorized_staff",
    consentStatus: "ACTIVE", protocolVersion: APPROVAL.protocolVersion
  };
  assert.deepEqual(canCollectResearchData({
    registryEnabled: true, governanceApproval: APPROVAL,
    participantRecord: participant, consentEvents: events,
    requestedDataScope: "weekly-plan-completion"
  }), { allowed: false, reason: "CONSENT_WITHDRAWN" });
});

test("CP140-R18: participant identity map rejects malformed identifiers", () => {
  assert.throws(() => buildResearchIdentityMapRecord({
    authUid: "x", participantRecord: { participantPseudonym: PSEUDONYM, consentStatus: "ACTIVE", protocolVersion: APPROVAL.protocolVersion },
    consentEvents: [], governanceApproval: APPROVAL, createdAt: NOW
  }), /IDENTITY_UID_INVALID/);
  assert.throws(() => buildResearchIdentityMapRecord({
    authUid: "student_001", participantRecord: { participantPseudonym: "student_001", consentStatus: "ACTIVE", protocolVersion: APPROVAL.protocolVersion },
    consentEvents: [], governanceApproval: APPROVAL, createdAt: NOW
  }), /PSEUDONYM_INVALID|IDENTITY_REQUIRES_ACTIVE_CONSENT/);
});


test("CP140-R19: participant creation requires verified age category, not a client-supplied age", () => {
  assert.throws(() => buildResearchParticipantRecord({
    participantPseudonym: PSEUDONYM,
    consentEvents: [makeEvent(), makeGuardianEvent()],
    governanceApproval: APPROVAL, createdAt: NOW, updatedAt: NOW
  }), /ELIGIBILITY_ATTESTATION_INVALID/);
  assert.throws(() => buildResearchParticipantRecord({
    participantPseudonym: PSEUDONYM,
    eligibilityAttestation: {
      participantPseudonym: PSEUDONYM, participantCategory: "MINOR",
      policyVersion: APPROVAL.participantEligibilityPolicyVersion,
      verificationRef: "eligibility-check-001", verifiedAt: NOW,
      verifiedByRole: "student"
    },
    consentEvents: [makeEvent(), makeGuardianEvent()], governanceApproval: APPROVAL,
    createdAt: NOW, updatedAt: NOW
  }), /ELIGIBILITY_ATTESTATION_INVALID/);
});
