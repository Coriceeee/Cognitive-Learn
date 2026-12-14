import { randomUUID } from "node:crypto";
import {
  EVIDENCE_CANONICALIZATION_VERSION,
  computeEvidenceIntegrityHash,
  verifyEvidenceIntegrityHash
} from "./evidenceIntegrity.mjs";
import { isResearchPseudonym } from "./researchPseudonym.mjs";

export const RESEARCH_REGISTRY_SCHEMA_VERSION = 1;
export const RESEARCH_CONSENT_STATUS = Object.freeze([
  "PENDING",
  "ACTIVE",
  "DECLINED",
  "WITHDRAWN",
  "RECONSENT_REQUIRED"
]);

const CONSENT_TYPES = new Set(["student_assent", "guardian_permission", "adult_self_consent"]);
const DECISIONS = new Set(["GRANTED", "DECLINED", "WITHDRAWN"]);
const CATEGORIES = new Set(["MINOR", "ADULT"]);
const OPAQUE_REF = /^[A-Za-z0-9][A-Za-z0-9._:-]{7,159}$/;
const VERSION = /^[A-Za-z0-9][A-Za-z0-9._+-]{0,79}$/;
const UTC_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/;

function isUtcTimestamp(value) {
  return typeof value === "string" && UTC_TIMESTAMP.test(value) && Number.isFinite(Date.parse(value));
}

function isOpaqueRef(value) {
  return typeof value === "string" && OPAQUE_REF.test(value);
}

function requireOpaqueRef(value, code) {
  if (!isOpaqueRef(value)) throw new Error(code);
}

function requireVersion(value, code) {
  if (typeof value !== "string" || !VERSION.test(value)) throw new Error(code);
}

export function isResearchGovernanceApproved(approval) {
  if (!approval || typeof approval !== "object" || Array.isArray(approval)) return false;
  const refs = [
    approval.approvalRef,
    approval.institutionAuthorizationRef,
    approval.ethicsDecisionRef,
    approval.approvedByRef
  ];
  const versions = [
    approval.protocolVersion,
    approval.privacyNoticeVersion,
    approval.studentAssentVersion,
    approval.guardianPermissionVersion,
    approval.adultConsentVersion,
    approval.retentionPolicyVersion,
    approval.withdrawalSopVersion,
    approval.dataDictionaryVersion
  ];
  return approval.status === "APPROVED"
    && ["APPROVED", "NOT_REQUIRED"].includes(approval.ethicsDecision)
    && refs.every(isOpaqueRef)
    && versions.every(value => typeof value === "string" && VERSION.test(value))
    && ["research_lead", "institutional_reviewer"].includes(approval.approvedByRole)
    && isUtcTimestamp(approval.approvedAt)
    && Array.isArray(approval.approvedDataScopes)
    && approval.approvedDataScopes.length > 0
    && approval.approvedDataScopes.every(value => typeof value === "string" && VERSION.test(value))
    && new Set(approval.approvedDataScopes).size === approval.approvedDataScopes.length;
}

export function assertResearchGovernanceApproved(approval) {
  if (!isResearchGovernanceApproved(approval)) {
    throw new Error("RESEARCH_GOVERNANCE_NOT_APPROVED");
  }
}

function expectedConsentContract(consentType, participantCategory) {
  if (participantCategory === "MINOR" && consentType === "student_assent") {
    return { actorRole: "student", verificationMethod: "AUTHENTICATED_STUDENT_SESSION", formVersionKey: "studentAssentVersion", requiresVerificationRef: false };
  }
  if (participantCategory === "MINOR" && consentType === "guardian_permission") {
    return { actorRole: "verified_guardian", verificationMethod: "APPROVED_GUARDIAN_VERIFICATION", formVersionKey: "guardianPermissionVersion", requiresVerificationRef: true };
  }
  if (participantCategory === "ADULT" && consentType === "adult_self_consent") {
    return { actorRole: "adult_participant", verificationMethod: "AUTHENTICATED_ADULT_SESSION", formVersionKey: "adultConsentVersion", requiresVerificationRef: false };
  }
  throw new Error("RESEARCH_CONSENT_TYPE_CATEGORY_MISMATCH");
}

/**
 * Builds an append-only decision event. Call only from a trusted server after
 * authenticating the actor and independently verifying any guardian authority.
 * No name, email, phone, UID, signature, document image or free-form explanation
 * is accepted by this contract.
 */
export function createResearchConsentEvent(input, {
  idFactory = randomUUID,
  governanceApproval
} = {}) {
  assertResearchGovernanceApproved(governanceApproval);
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("RESEARCH_CONSENT_INPUT_INVALID");
  }

  const allowedKeys = new Set([
    "participantPseudonym", "participantCategory", "consentType", "decision",
    "actorRole", "actorRef", "verificationMethod", "verificationRef",
    "evidenceRef", "recordedAt", "eventId"
  ]);
  if (Object.keys(input).some(key => !allowedKeys.has(key))) {
    throw new Error("RESEARCH_CONSENT_UNAPPROVED_FIELD");
  }

  const {
    participantPseudonym, participantCategory, consentType, decision,
    actorRole, actorRef, verificationMethod, verificationRef,
    evidenceRef, recordedAt
  } = input;

  if (!isResearchPseudonym(participantPseudonym)) throw new Error("RESEARCH_PSEUDONYM_INVALID");
  if (!CATEGORIES.has(participantCategory)) throw new Error("RESEARCH_PARTICIPANT_CATEGORY_INVALID");
  if (!CONSENT_TYPES.has(consentType)) throw new Error("RESEARCH_CONSENT_TYPE_INVALID");
  if (!DECISIONS.has(decision)) throw new Error("RESEARCH_CONSENT_DECISION_INVALID");
  if (!isUtcTimestamp(recordedAt)) throw new Error("RESEARCH_CONSENT_TIMESTAMP_INVALID");
  requireOpaqueRef(evidenceRef, "RESEARCH_CONSENT_EVIDENCE_REF_INVALID");
  requireOpaqueRef(actorRef, "RESEARCH_CONSENT_ACTOR_REF_INVALID");

  const expected = expectedConsentContract(consentType, participantCategory);
  if (actorRole !== expected.actorRole || verificationMethod !== expected.verificationMethod) {
    throw new Error("RESEARCH_CONSENT_ACTOR_NOT_VERIFIED");
  }
  if (expected.requiresVerificationRef) {
    requireOpaqueRef(verificationRef, "RESEARCH_GUARDIAN_VERIFICATION_REQUIRED");
  } else if (verificationRef !== null) {
    throw new Error("RESEARCH_CONSENT_UNEXPECTED_VERIFICATION_REF");
  }
  if ((consentType === "student_assent" || consentType === "adult_self_consent") && actorRef !== participantPseudonym) {
    throw new Error("RESEARCH_PARTICIPANT_ACTOR_MISMATCH");
  }

  const formVersion = governanceApproval[expected.formVersionKey];
  const event = {
    schemaVersion: RESEARCH_REGISTRY_SCHEMA_VERSION,
    canonicalizationVersion: EVIDENCE_CANONICALIZATION_VERSION,
    eventId: input.eventId ?? idFactory(),
    participantPseudonym,
    participantCategory,
    consentType,
    decision,
    protocolVersion: governanceApproval.protocolVersion,
    noticeVersion: governanceApproval.privacyNoticeVersion,
    formVersion,
    actorRole,
    actorRef,
    verificationMethod,
    verificationRef: verificationRef ?? null,
    evidenceRef,
    recordedAt
  };

  if (typeof event.eventId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(event.eventId)) {
    throw new Error("RESEARCH_CONSENT_EVENT_ID_INVALID");
  }
  event.integrityHash = computeEvidenceIntegrityHash(event);
  return Object.freeze(event);
}

export function verifyResearchConsentEvent(event) {
  try {
    if (!event || typeof event !== "object" || Array.isArray(event)) return false;
    if (event.schemaVersion !== RESEARCH_REGISTRY_SCHEMA_VERSION) return false;
    if (event.canonicalizationVersion !== EVIDENCE_CANONICALIZATION_VERSION) return false;
    if (!isResearchPseudonym(event.participantPseudonym)) return false;
    if (!CATEGORIES.has(event.participantCategory) || !CONSENT_TYPES.has(event.consentType)) return false;
    if (!DECISIONS.has(event.decision) || !isUtcTimestamp(event.recordedAt)) return false;
    if (!isUtcTimestamp(event.recordedAt) || !isOpaqueRef(event.evidenceRef) || !isOpaqueRef(event.actorRef)) return false;
    const expected = expectedConsentContract(event.consentType, event.participantCategory);
    if (event.actorRole !== expected.actorRole || event.verificationMethod !== expected.verificationMethod) return false;
    if (expected.requiresVerificationRef ? !isOpaqueRef(event.verificationRef) : event.verificationRef !== null) return false;
    if ((event.consentType === "student_assent" || event.consentType === "adult_self_consent")
      && event.actorRef !== event.participantPseudonym) return false;
    return verifyEvidenceIntegrityHash(event);
  } catch {
    return false;
  }
}

export function deriveResearchConsentStatus({
  participantPseudonym,
  participantCategory,
  events,
  activeProtocolVersion
}) {
  if (!isResearchPseudonym(participantPseudonym)) throw new Error("RESEARCH_PSEUDONYM_INVALID");
  if (!CATEGORIES.has(participantCategory)) throw new Error("RESEARCH_PARTICIPANT_CATEGORY_INVALID");
  if (!Array.isArray(events)) throw new Error("RESEARCH_CONSENT_EVENTS_INVALID");
  requireVersion(activeProtocolVersion, "RESEARCH_PROTOCOL_VERSION_INVALID");

  const latest = new Map();
  let hasHistoricalProtocolEvent = false;
  for (const event of events) {
    if (!verifyResearchConsentEvent(event)) throw new Error("RESEARCH_CONSENT_EVENT_INTEGRITY_FAILED");
    if (event.participantPseudonym !== participantPseudonym || event.participantCategory !== participantCategory) {
      throw new Error("RESEARCH_CONSENT_EVENT_PARTICIPANT_MISMATCH");
    }
    if (event.protocolVersion !== activeProtocolVersion) {
      hasHistoricalProtocolEvent = true;
      continue;
    }
    const previous = latest.get(event.consentType);
    if (!previous || Date.parse(event.recordedAt) > Date.parse(previous.recordedAt)
      || (event.recordedAt === previous.recordedAt && event.eventId > previous.eventId)) {
      latest.set(event.consentType, event);
    }
  }

  const requiredTypes = participantCategory === "MINOR"
    ? ["student_assent", "guardian_permission"]
    : ["adult_self_consent"];
  const decisions = requiredTypes.map(type => latest.get(type)).filter(Boolean);

  if (decisions.some(event => event.decision === "WITHDRAWN")) return "WITHDRAWN";
  if (decisions.some(event => event.decision === "DECLINED")) return "DECLINED";
  if (decisions.length !== requiredTypes.length) {
    return hasHistoricalProtocolEvent ? "RECONSENT_REQUIRED" : "PENDING";
  }
  return decisions.every(event => event.decision === "GRANTED") ? "ACTIVE" : "PENDING";
}

export function buildResearchParticipantRecord({
  participantPseudonym,
  participantCategory,
  consentStatus,
  governanceApproval,
  createdAt,
  updatedAt
}) {
  assertResearchGovernanceApproved(governanceApproval);
  if (!isResearchPseudonym(participantPseudonym)) throw new Error("RESEARCH_PSEUDONYM_INVALID");
  if (!CATEGORIES.has(participantCategory)) throw new Error("RESEARCH_PARTICIPANT_CATEGORY_INVALID");
  if (!RESEARCH_CONSENT_STATUS.includes(consentStatus)) throw new Error("RESEARCH_CONSENT_STATUS_INVALID");
  if (!isUtcTimestamp(createdAt) || !isUtcTimestamp(updatedAt)) throw new Error("RESEARCH_PARTICIPANT_TIMESTAMP_INVALID");
  return Object.freeze({
    schemaVersion: RESEARCH_REGISTRY_SCHEMA_VERSION,
    participantPseudonym,
    participantCategory,
    consentStatus,
    protocolVersion: governanceApproval.protocolVersion,
    dataDictionaryVersion: governanceApproval.dataDictionaryVersion,
    createdAt,
    updatedAt
  });
}

/** Identity mapping is stored separately from research participant/event data. */
export function buildResearchIdentityMapRecord({ authUid, participantPseudonym, createdAt }) {
  if (typeof authUid !== "string" || !/^[A-Za-z0-9_-]{6,128}$/.test(authUid)) {
    throw new Error("RESEARCH_IDENTITY_UID_INVALID");
  }
  if (!isResearchPseudonym(participantPseudonym)) throw new Error("RESEARCH_PSEUDONYM_INVALID");
  if (!isUtcTimestamp(createdAt)) throw new Error("RESEARCH_IDENTITY_TIMESTAMP_INVALID");
  return Object.freeze({
    schemaVersion: RESEARCH_REGISTRY_SCHEMA_VERSION,
    authUid,
    participantPseudonym,
    mappingVersion: "research-identity-map-v1",
    createdAt
  });
}

export function canCollectResearchData({
  registryEnabled,
  governanceApproval,
  participantRecord,
  requestedDataScope
}) {
  if (registryEnabled !== true) return { allowed: false, reason: "REGISTRY_DISABLED" };
  if (!isResearchGovernanceApproved(governanceApproval)) return { allowed: false, reason: "GOVERNANCE_NOT_APPROVED" };
  if (!participantRecord || participantRecord.consentStatus !== "ACTIVE") {
    return { allowed: false, reason: "PARTICIPANT_NOT_CONSENTED" };
  }
  if (participantRecord.protocolVersion !== governanceApproval.protocolVersion) {
    return { allowed: false, reason: "PROTOCOL_VERSION_MISMATCH" };
  }
  if (typeof requestedDataScope !== "string"
    || !governanceApproval.approvedDataScopes.includes(requestedDataScope)) {
    return { allowed: false, reason: "DATA_SCOPE_NOT_APPROVED" };
  }
  return { allowed: true, reason: "APPROVED" };
}
