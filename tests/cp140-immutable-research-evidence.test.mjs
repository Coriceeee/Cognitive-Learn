import { test } from "node:test";
import assert from "node:assert/strict";
import {
  RESEARCH_EVIDENCE_SCHEMA_VERSION,
  RESEARCH_SNAPSHOT_SCHEMA_VERSION,
  buildResearchInputSnapshot,
  canonicalizeResearchJson,
  evaluateResearchWriteGate,
  sealResearchEvidenceRecord,
  sealResearchInputSnapshot,
  sha256ResearchJson,
  validateResearchEvidenceRecord,
  verifyResearchEvidenceRecord,
  verifyResearchEvidenceBundle,
  verifyResearchInputSnapshot,
} from "../src/lib/researchEvidenceRecord.ts";

const uuid1 = "00000000-0000-4000-8000-000000000001";
const uuid2 = "00000000-0000-4000-8000-000000000002";
const pseudonym = "rp_123456789012345678901234";
const at = "2026-12-14T08:30:00.000Z";

const snapshotInput = () => ({
  schemaVersion: RESEARCH_SNAPSHOT_SCHEMA_VERSION,
  snapshotId: uuid2,
  participantPseudonym: pseudonym,
  dataScope: "research",
  featureVersion: "features-v1",
  capturedAt: at,
  features: { semesterCount: 6, planCompletionRate: 0, hasBaseline: true, optionalIndex: null },
  sourceRefs: ["source:student-transcript-v1", "instrument:SCI-v1"],
});

const recordInput = snapshot => ({
  schemaVersion: RESEARCH_EVIDENCE_SCHEMA_VERSION,
  resultId: uuid1,
  resultType: "prediction",
  participantPseudonym: pseudonym,
  inputSnapshotId: snapshot.snapshotId,
  inputSnapshotDigest: snapshot.digest,
  consent: {
    researchConsentRecordId: "research-consent-ref-001",
    noticeVersion: "research-notice-v1",
    consentedAt: at,
    guardianApprovalRef: "guardian-approval-ref-001",
    ethicsApprovalRef: "ethics-approval-ref-001",
  },
  engine: { name: "RealityEngine", version: "1.3.0" },
  modelVersion: "ridge-v1",
  formulaVersion: null,
  featureVersion: "features-v1",
  datasetVersion: "dataset-v1",
  output: { value: 78.5, probability: 0.72, unit: "score" },
  uncertainty: { type: "prediction-interval", value: 4.2, confidence: null, calibrationVersion: "calibration-v1" },
  factors: [{ name: "baselineScore", value: 75, direction: "positive", explanationMethod: "linear-coefficient" }],
  evidenceRefs: ["protocol:rq2-v1", "source:transcript-v1"],
  limitations: ["External validation is not yet available."],
  sourceVersions: { admissionPolicy: "2027-v1", instrument: "SCI-v1" },
  codeCommitHash: "a".repeat(40),
  createdAt: at,
  humanOverride: null,
});

test("CP140-01 canonical JSON sorts object keys recursively and preserves array order", () => {
  assert.equal(canonicalizeResearchJson({ z: 1, a: { y: 2, b: 3 }, list: [2, 1] }),
    '{"a":{"b":3,"y":2},"list":[2,1],"z":1}');
  assert.throws(() => canonicalizeResearchJson({ x: undefined }), /UNDEFINED/);
  assert.throws(() => canonicalizeResearchJson({ x: Number.NaN }), /NON_CANONICAL/);
});

test("CP140-02 SHA-256 digest is deterministic and content-sensitive", async () => {
  const first = await sha256ResearchJson({ a: 1, b: 2 });
  const second = await sha256ResearchJson({ b: 2, a: 1 });
  const changed = await sha256ResearchJson({ a: 1, b: 3 });
  assert.equal(first, second);
  assert.notEqual(first, changed);
  assert.match(first, /^[a-f0-9]{64}$/);
});

test("CP140-03 snapshot sealing creates a verifiable immutable content digest", async () => {
  const snapshot = await sealResearchInputSnapshot(snapshotInput());
  assert.equal(snapshot.digest.length, 64);
  assert.equal(await verifyResearchInputSnapshot(snapshot), true);
  const altered = { ...snapshot, features: { ...snapshot.features, planCompletionRate: 100 } };
  assert.equal(await verifyResearchInputSnapshot(altered), false);
});

test("CP140-04 snapshot rejects non-research scope, invalid pseudonym and direct identifiers", () => {
  assert.throws(() => buildResearchInputSnapshot({ ...snapshotInput(), dataScope: "student" }), /INVALID_INPUT/);
  assert.throws(() => buildResearchInputSnapshot({ ...snapshotInput(), participantPseudonym: "student_123" }), /INVALID_INPUT/);
  assert.throws(() => buildResearchInputSnapshot({
    ...snapshotInput(), features: { studentId: "student_001", SCI: 70 },
  }), /DIRECT_IDENTIFIER/);
  assert.throws(() => buildResearchInputSnapshot({
    ...snapshotInput(), features: { SCI: Number.POSITIVE_INFINITY },
  }), /INVALID_FEATURE/);
});

test("CP140-05 evidence record is sealed and verifiable against its frozen snapshot", async () => {
  const snapshot = await sealResearchInputSnapshot(snapshotInput());
  const record = await sealResearchEvidenceRecord(recordInput(snapshot));
  assert.equal(record.schemaVersion, RESEARCH_EVIDENCE_SCHEMA_VERSION);
  assert.equal(record.inputSnapshotDigest, snapshot.digest);
  assert.equal(await verifyResearchEvidenceRecord(record), true);
  assert.equal(validateResearchEvidenceRecord(record), record);
});

test("CP140-06 record digest detects mutation of outcome, factors and source versions", async () => {
  const snapshot = await sealResearchInputSnapshot(snapshotInput());
  const record = await sealResearchEvidenceRecord(recordInput(snapshot));
  assert.equal(await verifyResearchEvidenceRecord({ ...record, output: { ...record.output, value: 99 } }), false);
  assert.equal(await verifyResearchEvidenceRecord({ ...record, factors: [] }), false);
  assert.equal(await verifyResearchEvidenceRecord({ ...record, sourceVersions: { instrument: "SCI-v2" } }), false);
});

test("CP140-07 record schema rejects out-of-range probability and missing reproducibility metadata", async () => {
  const snapshot = await sealResearchInputSnapshot(snapshotInput());
  const record = await sealResearchEvidenceRecord(recordInput(snapshot));
  assert.throws(() => validateResearchEvidenceRecord({
    ...record, output: { ...record.output, probability: 1.5 },
  }), /INVALID_RESEARCH_EVIDENCE_RECORD/);
  assert.throws(() => validateResearchEvidenceRecord({
    ...record, codeCommitHash: "unknown",
  }), /INVALID_RESEARCH_EVIDENCE_RECORD/);
  assert.throws(() => validateResearchEvidenceRecord({
    ...record, datasetVersion: "",
  }), /INVALID_RESEARCH_EVIDENCE_RECORD/);
  assert.throws(() => validateResearchEvidenceRecord({
    ...record, factors: [{ ...record.factors[0], direction: null }],
  }), /INVALID_RESEARCH_EVIDENCE_RECORD/);
  assert.throws(() => validateResearchEvidenceRecord({
    ...record, factors: [{ ...record.factors[0], explanationMethod: null }],
  }), /INVALID_RESEARCH_EVIDENCE_RECORD/);
});

test("CP140-08 direct identifiers are rejected from research records", async () => {
  const snapshot = await sealResearchInputSnapshot(snapshotInput());
  const record = await sealResearchEvidenceRecord(recordInput(snapshot));
  assert.throws(() => validateResearchEvidenceRecord({
    ...record, studentId: "student_001",
  }), /DIRECT_IDENTIFIER/);
  assert.throws(() => validateResearchEvidenceRecord({
    ...record, factors: [{ ...record.factors[0], name: "email" }],
  }), /DIRECT_IDENTIFIER/);
});

test("CP140-09 product consent alone never opens the research write gate", () => {
  const result = evaluateResearchWriteGate({
    authenticated: true,
    activeResearchRole: false,
    researchConsent: false,
    consentNoticeVersion: "cla-student-privacy-v1",
    consentRevoked: false,
    guardianApprovalRequired: true,
    guardianApprovalVerified: false,
    approvedResearchNoticeVersion: "research-notice-v1",
    ethicsApprovalRef: null,
    approvedProtocolVersion: null,
    dataScope: "student",
    pseudonymIssuedByTrustedService: false,
  });
  assert.equal(result.allowed, false);
  for (const reason of [
    "ACTIVE_RESEARCH_ROLE_REQUIRED", "RESEARCH_CONSENT_REQUIRED",
    "GUARDIAN_APPROVAL_NOT_VERIFIED", "ETHICS_APPROVAL_REQUIRED",
    "APPROVED_PROTOCOL_REQUIRED", "RESEARCH_DATA_SCOPE_REQUIRED",
    "TRUSTED_PSEUDONYM_REQUIRED",
  ]) assert.ok(result.reasons.includes(reason));
});

test("CP140-10 revoked consent and wrong data scope always fail closed", () => {
  const base = {
    authenticated: true, activeResearchRole: true, researchConsent: true,
    consentNoticeVersion: "research-notice-v1", consentRevoked: true,
    guardianApprovalRequired: true, guardianApprovalVerified: true,
    approvedResearchNoticeVersion: "research-notice-v1", ethicsApprovalRef: "ethics-ref",
    approvedProtocolVersion: "protocol-v1", dataScope: "research",
    pseudonymIssuedByTrustedService: true,
  };
  assert.equal(evaluateResearchWriteGate(base).allowed, false);
  assert.ok(evaluateResearchWriteGate(base).reasons.includes("RESEARCH_CONSENT_REVOKED"));
  assert.equal(evaluateResearchWriteGate({ ...base, consentRevoked: false, dataScope: "demo" }).allowed, false);
});

test("CP140-11 complete trusted approval bundle passes the pure policy gate", () => {
  const result = evaluateResearchWriteGate({
    authenticated: true, activeResearchRole: true, researchConsent: true,
    consentNoticeVersion: "research-notice-v1", consentRevoked: false,
    guardianApprovalRequired: true, guardianApprovalVerified: true,
    approvedResearchNoticeVersion: "research-notice-v1", ethicsApprovalRef: "ethics-approval-001",
    approvedProtocolVersion: "protocol-v1", dataScope: "research",
    pseudonymIssuedByTrustedService: true,
  });
  assert.deepEqual(result, { allowed: true, reasons: [] });
});

test("CP140-12 storage is intentionally not implemented by the browser module", async () => {
  const fs = await import("node:fs");
  const source = fs.readFileSync(new URL("../src/lib/researchEvidenceRecord.ts", import.meta.url), "utf8");
  assert.match(source, /does not persist data/i);
  assert.doesNotMatch(source, /from ["']firebase\/firestore["']/);
  assert.doesNotMatch(source, /setDoc\s*\(/);
});

test("CP140-13 adult participants do not require guardian approval, but require approved research notice", () => {
  const result = evaluateResearchWriteGate({
    authenticated: true, activeResearchRole: true, researchConsent: true,
    consentNoticeVersion: "research-notice-v1", consentRevoked: false,
    guardianApprovalRequired: false, guardianApprovalVerified: false,
    approvedResearchNoticeVersion: "research-notice-v1",
    ethicsApprovalRef: "ethics-approval-001", approvedProtocolVersion: "protocol-v1",
    dataScope: "research", pseudonymIssuedByTrustedService: true,
  });
  assert.equal(result.allowed, true);
  const staleNotice = evaluateResearchWriteGate({
    authenticated: true, activeResearchRole: true, researchConsent: true,
    consentNoticeVersion: "old-notice", consentRevoked: false,
    guardianApprovalRequired: false, guardianApprovalVerified: false,
    approvedResearchNoticeVersion: "research-notice-v1",
    ethicsApprovalRef: "ethics-approval-001", approvedProtocolVersion: "protocol-v1",
    dataScope: "research", pseudonymIssuedByTrustedService: true,
  });
  assert.ok(staleNotice.reasons.includes("APPROVED_RESEARCH_NOTICE_REQUIRED"));
});

test("CP140-14 evidence bundle verifies snapshot digest and pseudonym linkage", async () => {
  const snapshot = await sealResearchInputSnapshot(snapshotInput());
  const record = await sealResearchEvidenceRecord(recordInput(snapshot));
  assert.equal(await verifyResearchEvidenceBundle(record, snapshot), true);
  assert.equal(await verifyResearchEvidenceBundle(record, {
    ...snapshot, participantPseudonym: "rp_999999999999999999999999",
  }), false);
  assert.equal(await verifyResearchEvidenceBundle(record, {
    ...snapshot, snapshotId: uuid1,
  }), false);
});
