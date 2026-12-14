/**
 * CP140 — Immutable research evidence contracts.
 *
 * This module validates and fingerprints records; it does not persist data.
 * Only a trusted server may issue pseudonyms, verify research consent, freeze
 * input snapshots, and write append-only records. Product consent is not research consent.
 */

export const RESEARCH_EVIDENCE_SCHEMA_VERSION = "cla-research-evidence-v1" as const;
export const RESEARCH_SNAPSHOT_SCHEMA_VERSION = "cla-research-input-snapshot-v1" as const;

export type ResearchResultType = "score" | "prediction" | "simulation" | "recommendation";
export type ResearchScalar = string | number | boolean | null;

export type ResearchInputSnapshot = {
  schemaVersion: typeof RESEARCH_SNAPSHOT_SCHEMA_VERSION;
  snapshotId: string;
  participantPseudonym: string;
  dataScope: "research";
  featureVersion: string;
  capturedAt: string;
  features: Readonly<Record<string, ResearchScalar>>;
  sourceRefs: readonly string[];
  digest: string;
};

export type ResearchFactor = {
  name: string;
  value: ResearchScalar;
  direction: "positive" | "negative" | "neutral" | "unknown";
  explanationMethod: string;
};

export type ResearchEvidenceRecord = {
  schemaVersion: typeof RESEARCH_EVIDENCE_SCHEMA_VERSION;
  resultId: string;
  resultType: ResearchResultType;
  participantPseudonym: string;
  inputSnapshotId: string;
  inputSnapshotDigest: string;
  consent: {
    researchConsentRecordId: string;
    noticeVersion: string;
    consentedAt: string;
    guardianApprovalRef: string | null;
    ethicsApprovalRef: string;
  };
  engine: { name: string; version: string };
  modelVersion: string | null;
  formulaVersion: string | null;
  featureVersion: string;
  datasetVersion: string;
  output: { value: ResearchScalar; probability: number | null; unit: string | null };
  uncertainty: {
    type: string;
    value: number | null;
    confidence: number | null;
    calibrationVersion: string | null;
  };
  factors: readonly ResearchFactor[];
  evidenceRefs: readonly string[];
  limitations: readonly string[];
  sourceVersions: Readonly<Record<string, string>>;
  codeCommitHash: string;
  createdAt: string;
  humanOverride: {
    reviewerPseudonym: string;
    reason: string;
    overriddenAt: string;
  } | null;
  digest: string;
};

export type ResearchWriteGateInput = {
  authenticated: boolean;
  activeResearchRole: boolean;
  researchConsent: boolean;
  consentNoticeVersion: string | null;
  consentRevoked: boolean;
  guardianApprovalRequired: boolean;
  guardianApprovalVerified: boolean;
  approvedResearchNoticeVersion: string | null;
  ethicsApprovalRef: string | null;
  approvedProtocolVersion: string | null;
  dataScope: string;
  pseudonymIssuedByTrustedService: boolean;
};

export type ResearchWriteGate = {
  allowed: boolean;
  reasons: readonly string[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PSEUDONYM = /^rp_[A-Za-z0-9_-]{24,64}$/;
const SHA256 = /^[a-f0-9]{64}$/i;
const COMMIT = /^[a-f0-9]{40}$/i;
const VERSION = /^[A-Za-z0-9][A-Za-z0-9._+-]{0,63}$/;
const SAFE_KEY = /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;
const SAFE_REF = /^[A-Za-z][A-Za-z0-9:_./+-]{1,255}$/;
const DIRECT_IDENTIFIER_KEYS = new Set([
  "uid", "userid", "studentid", "fullname", "firstname", "lastname",
  "email", "phone", "phonenumber", "address", "dateofbirth", "dob",
  "guardianname", "parentname", "nationalid", "cccd", "passport",
]);

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function isIsoUtc(value: unknown): value is string {
  return typeof value === "string"
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)
    && Number.isFinite(Date.parse(value));
}
function isVersion(value: unknown): value is string {
  return typeof value === "string" && VERSION.test(value);
}
function isScalar(value: unknown): value is ResearchScalar {
  return value === null || typeof value === "string" || typeof value === "boolean"
    || (typeof value === "number" && Number.isFinite(value));
}
function hasDirectIdentifierKey(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(hasDirectIdentifierKey);
  if (!isObject(value)) return false;
  return Object.entries(value).some(([key, nested]) =>
    DIRECT_IDENTIFIER_KEYS.has(key.toLowerCase().replace(/[^a-z]/g, ""))
      || hasDirectIdentifierKey(nested));
}

/** Canonical JSON for deterministic integrity digests; undefined/non-finite values are rejected. */
export function canonicalizeResearchJson(value: unknown): string {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number" && Number.isFinite(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(canonicalizeResearchJson).join(",") + "]";
  if (isObject(value)) {
    const entries = Object.keys(value).sort().map(key => {
      if (value[key] === undefined) throw new Error("CP140_UNDEFINED_FIELD");
      return JSON.stringify(key) + ":" + canonicalizeResearchJson(value[key]);
    });
    return "{" + entries.join(",") + "}";
  }
  throw new Error("CP140_NON_CANONICAL_VALUE");
}

export async function sha256ResearchJson(value: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(canonicalizeResearchJson(value));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

export function buildResearchInputSnapshot(
  input: Omit<ResearchInputSnapshot, "digest">,
): ResearchInputSnapshot {
  if (input.schemaVersion !== RESEARCH_SNAPSHOT_SCHEMA_VERSION
    || !UUID.test(input.snapshotId)
    || !PSEUDONYM.test(input.participantPseudonym)
    || input.dataScope !== "research"
    || !isVersion(input.featureVersion)
    || !isIsoUtc(input.capturedAt)
    || !isObject(input.features)
    || !Array.isArray(input.sourceRefs)
    || input.sourceRefs.some(ref => typeof ref !== "string" || !SAFE_REF.test(ref))) {
    throw new Error("CP140_INVALID_INPUT_SNAPSHOT");
  }
  if (hasDirectIdentifierKey(input.features)) throw new Error("CP140_DIRECT_IDENTIFIER_FIELD");
  for (const [key, value] of Object.entries(input.features)) {
    if (!SAFE_KEY.test(key) || !isScalar(value)) throw new Error("CP140_INVALID_FEATURE");
  }
  return { ...input, digest: "" };
}

export async function sealResearchInputSnapshot(
  input: Omit<ResearchInputSnapshot, "digest">,
): Promise<ResearchInputSnapshot> {
  const validated = buildResearchInputSnapshot(input);
  const { digest: _ignored, ...payload } = validated;
  return { ...validated, digest: await sha256ResearchJson(payload) };
}

export async function verifyResearchInputSnapshot(snapshot: ResearchInputSnapshot): Promise<boolean> {
  try {
    if (!SHA256.test(snapshot.digest)) return false;
    const { digest, ...payload } = snapshot;
    buildResearchInputSnapshot(payload);
    const expected = await sha256ResearchJson(payload);
    return digest.toLowerCase() === expected;
  } catch {
    return false;
  }
}

export function validateResearchEvidenceRecord(record: ResearchEvidenceRecord): ResearchEvidenceRecord {
  if (!isObject(record)
    || record.schemaVersion !== RESEARCH_EVIDENCE_SCHEMA_VERSION
    || !UUID.test(record.resultId)
    || !["score", "prediction", "simulation", "recommendation"].includes(record.resultType)
    || !PSEUDONYM.test(record.participantPseudonym)
    || !UUID.test(record.inputSnapshotId)
    || !SHA256.test(record.inputSnapshotDigest)
    || !isObject(record.consent)
    || !isVersion(record.consent.noticeVersion)
    || !isIsoUtc(record.consent.consentedAt)
    || !record.consent.researchConsentRecordId?.trim()
    || !record.consent.ethicsApprovalRef?.trim()
    || !isObject(record.engine)
    || !isVersion(record.engine.name)
    || !isVersion(record.engine.version)
    || !(record.modelVersion === null || isVersion(record.modelVersion))
    || !(record.formulaVersion === null || isVersion(record.formulaVersion))
    || !isVersion(record.featureVersion)
    || !isVersion(record.datasetVersion)
    || !isObject(record.output)
    || !isScalar(record.output.value)
    || !(record.output.probability === null || (typeof record.output.probability === "number"
      && Number.isFinite(record.output.probability) && record.output.probability >= 0 && record.output.probability <= 1))
    || !(record.output.unit === null || typeof record.output.unit === "string")
    || !isObject(record.uncertainty)
    || typeof record.uncertainty.type !== "string" || !record.uncertainty.type.trim()
    || !(record.uncertainty.value === null || (typeof record.uncertainty.value === "number" && Number.isFinite(record.uncertainty.value)))
    || !(record.uncertainty.confidence === null || (typeof record.uncertainty.confidence === "number"
      && Number.isFinite(record.uncertainty.confidence) && record.uncertainty.confidence >= 0 && record.uncertainty.confidence <= 1))
    || !(record.uncertainty.calibrationVersion === null || isVersion(record.uncertainty.calibrationVersion))
    || !Array.isArray(record.factors)
    || record.factors.some(factor => !isObject(factor) || typeof factor.name !== "string" || !factor.name.trim()
      || !isScalar(factor.value)
      || typeof factor.direction !== "string"
      || !["positive", "negative", "neutral", "unknown"].includes(factor.direction)
      || typeof factor.explanationMethod !== "string" || !factor.explanationMethod.trim())
    || !Array.isArray(record.evidenceRefs)
    || record.evidenceRefs.some(ref => typeof ref !== "string" || !SAFE_REF.test(ref))
    || !Array.isArray(record.limitations)
    || record.limitations.some(item => typeof item !== "string" || !item.trim())
    || !isObject(record.sourceVersions)
    || Object.values(record.sourceVersions).some(value => !isVersion(value))
    || !COMMIT.test(record.codeCommitHash)
    || !isIsoUtc(record.createdAt)
    || !(record.humanOverride === null || (isObject(record.humanOverride)
      && !!record.humanOverride.reviewerPseudonym?.trim()
      && !!record.humanOverride.reason?.trim()
      && isIsoUtc(record.humanOverride.overriddenAt)))
    || !SHA256.test(record.digest)) {
    throw new Error("CP140_INVALID_RESEARCH_EVIDENCE_RECORD");
  }
  if (hasDirectIdentifierKey(record) || record.factors.some(factor =>
    DIRECT_IDENTIFIER_KEYS.has(factor.name.toLowerCase().replace(/[^a-z]/g, "")))) {
    throw new Error("CP140_DIRECT_IDENTIFIER_FIELD");
  }
  return record;
}

/** Validates append-only write eligibility. It never reads product consent as research consent. */
export function evaluateResearchWriteGate(input: ResearchWriteGateInput): ResearchWriteGate {
  const reasons: string[] = [];
  if (!input.authenticated) reasons.push("AUTHENTICATION_REQUIRED");
  if (!input.activeResearchRole) reasons.push("ACTIVE_RESEARCH_ROLE_REQUIRED");
  if (!input.researchConsent) reasons.push("RESEARCH_CONSENT_REQUIRED");
  if (!input.consentNoticeVersion || input.consentNoticeVersion !== input.approvedResearchNoticeVersion) reasons.push("APPROVED_RESEARCH_NOTICE_REQUIRED");
  if (input.consentRevoked) reasons.push("RESEARCH_CONSENT_REVOKED");
  if (input.guardianApprovalRequired && !input.guardianApprovalVerified) reasons.push("GUARDIAN_APPROVAL_NOT_VERIFIED");
  if (!input.ethicsApprovalRef?.trim()) reasons.push("ETHICS_APPROVAL_REQUIRED");
  if (!input.approvedProtocolVersion || !isVersion(input.approvedProtocolVersion)) reasons.push("APPROVED_PROTOCOL_REQUIRED");
  if (input.dataScope !== "research") reasons.push("RESEARCH_DATA_SCOPE_REQUIRED");
  if (!input.pseudonymIssuedByTrustedService) reasons.push("TRUSTED_PSEUDONYM_REQUIRED");
  return { allowed: reasons.length === 0, reasons };
}

/** Record digest is computed over every field except the digest itself. */
export async function sealResearchEvidenceRecord(
  input: Omit<ResearchEvidenceRecord, "digest">,
): Promise<ResearchEvidenceRecord> {
  const candidate = { ...input, digest: "0".repeat(64) } as ResearchEvidenceRecord;
  validateResearchEvidenceRecord(candidate);
  const { digest: _ignored, ...payload } = candidate;
  const sealed = { ...candidate, digest: await sha256ResearchJson(payload) };
  return validateResearchEvidenceRecord(sealed);
}

export async function verifyResearchEvidenceRecord(record: ResearchEvidenceRecord): Promise<boolean> {
  try {
    validateResearchEvidenceRecord(record);
    const { digest, ...payload } = record;
    return digest.toLowerCase() === await sha256ResearchJson(payload);
  } catch {
    return false;
  }
}


/** Verifies both immutable payloads and their exact participant/snapshot linkage. */
export async function verifyResearchEvidenceBundle(
  record: ResearchEvidenceRecord,
  snapshot: ResearchInputSnapshot,
): Promise<boolean> {
  if (!(await verifyResearchEvidenceRecord(record))) return false;
  if (!(await verifyResearchInputSnapshot(snapshot))) return false;
  return record.inputSnapshotId === snapshot.snapshotId
    && record.inputSnapshotDigest === snapshot.digest
    && record.participantPseudonym === snapshot.participantPseudonym;
}
