import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const stripComments = source => source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
const schema = JSON.parse(read("research/08_evidence/evidence_record.schema.json"));

test("CP140-01: schema carries the Master Protocol and Final Supplement lineage fields", () => {
  const required = new Set(schema.required);
  for (const field of [
    "resultId", "canonicalizationVersion", "resultType", "participantPseudonym", "inputSnapshotId",
    "engine", "datasetVersion", "featureVersion", "modelVersion",
    "formulaOrModel", "output", "uncertainty", "factors", "evidenceRefs",
    "limitations", "sourceVersions", "codeCommitHash", "createdAt", "humanOverride",
    "inputSnapshotHash", "integrityHash"
  ]) assert.ok(required.has(field), `missing schema field: ${field}`);
});

test("CP140-02: observational evidence requires pseudonym and research consent reference", () => {
  const observational = schema.allOf.find(rule => rule.if?.properties?.evidenceClass?.const === "O");
  assert.ok(observational);
  assert.equal(observational.then.properties.participantPseudonym.type, "string");
  assert.equal(observational.then.properties.consentRef.type, "string");
});

test("CP140-03: technical, synthetic and external evidence cannot carry participant identity", () => {
  const nonParticipant = schema.allOf.find(rule => rule.if?.properties?.evidenceClass?.enum?.includes("S"));
  assert.ok(nonParticipant);
  assert.equal(nonParticipant.then.properties.participantPseudonym.type, "null");
  assert.equal(nonParticipant.then.properties.consentRef.type, "null");
});

test("CP140-04: probability requires a calibration evidence reference", () => {
  const probabilityRule = schema.allOf.find(rule => rule.if?.properties?.output);
  assert.ok(probabilityRule);
  assert.equal(probabilityRule.then.properties.probabilityCalibrationRef.type, "string");
  assert.equal(probabilityRule.else.properties.probabilityCalibrationRef.type, "null");
});

test("CP140-05: direct personal identifiers are not schema properties", () => {
  const forbidden = ["name", "fullName", "email", "phone", "studentId", "uid", "transcript", "rawChat"];
  for (const field of forbidden) assert.equal(Object.hasOwn(schema.properties, field), false, field);
});

test("CP140-06: product consent cannot enroll a participant in research", () => {
  const policy = read("src/lib/studentConsentPolicy.ts");
  const page = read("src/page/seed/StudentConsentPage.tsx");
  assert.match(policy, /researchConsent:\s*false/);
  assert.doesNotMatch(policy, /researchConsent:\s*true/);
  assert.match(page, /Đồng ý dùng CLA ≠ đồng ý nghiên cứu/);
  assert.match(page, /Research consent: tắt mặc định/);
  assert.match(page, /không đăng ký bạn tham gia nghiên cứu/);
});

test("CP140-07: current NOESIS viewer remains session-only and does not claim persistence", () => {
  const builder = read("src/lib/noesisEvidenceRecord.ts");
  const viewer = read("src/page/noesis/components/NoesisEvidenceRecord.tsx");
  assert.match(builder, /recordKind:\s*"LIVE_SESSION_VIEW"/);
  assert.match(builder, /persistence:\s*"NOT_PERSISTED"/);
  assert.match(builder, /recordId:\s*null/);
  assert.match(builder, /inputSnapshotId:\s*null/);
  assert.doesNotMatch(builder, /from ["']firebase\/firestore["']/);
  assert.doesNotMatch(viewer, /from ["']firebase\/firestore["']/);
});

function collectSourceFiles(directory) {
  const found = [];
  for (const entry of readdirSync(new URL(`../${directory}/`, import.meta.url), { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!["node_modules", "dist", ".git"].includes(entry.name)) found.push(...collectSourceFiles(path));
    } else if (/\.(?:[cm]?js|tsx?)$/.test(entry.name)) {
      found.push(path);
    }
  }
  return found;
}

test("CP140-08: no research Evidence Record write path is introduced in application/server code", () => {
  const sourceRoots = ["src", "api", "server", "functions", "functions-admin", "functions-gemini", "functions-privacy"];
  const source = sourceRoots.flatMap(root => collectSourceFiles(root))
    .map(path => stripComments(read(path))).join("\n");
  // The owner-scoped NOESIS product archive is distinct from research evidence.
  // Research evidence remains session-only until ethics, participant consent and
  // the trusted server workflow are approved.
  assert.match(read("src/lib/noesisEvidenceArchiveRepository.ts"), /noesis_evidence_records/);
  assert.doesNotMatch(stripComments(read("src/lib/researchEvidenceRecord.ts")), /noesis_evidence_records|research_evidence_records|research_consent_records/);
  for (const collection of ["research_evidence_records", "research_consent_records", "research_identity_map", "research_participants", "research_consent_events"]) {
    assert.doesNotMatch(source, new RegExp(collection));
  }
});

test("CP140-09: participant-facing consent materials remain clearly marked as drafts", () => {
  for (const path of [
    "research/01_ethics/student_assent_draft.md",
    "research/01_ethics/parent_guardian_permission_draft.md",
    "research/01_ethics/privacy_notice_research_draft.md",
    "research/01_ethics/withdrawal_sop_draft.md"
  ]) {
    assert.match(read(path), /CHƯA ĐƯỢC PHÊ DUYỆT/);
  }
  for (const path of [
    "research/01_ethics/student_assent_draft.md",
    "research/01_ethics/parent_guardian_permission_draft.md",
    "research/01_ethics/privacy_notice_research_draft.md"
  ]) {
    assert.match(read(path), /\[ĐIỀN|\[CHƯA/);
  }
});

test("CP140-10: governance pack preserves voluntary participation and product/research separation", () => {
  const governance = read("research/01_ethics/README_CP140_RESEARCH_GOVERNANCE.md");
  assert.match(governance, /Product consent is not research consent/);
  assert.match(governance, /must not remove access to core product functions/i);
  assert.match(governance, /pseudonymization/i);
  assert.match(governance, /withdrawal/i);
});


test("CP140-11: research registry schemas separate identity, participant and consent event records", () => {
  const participant = JSON.parse(read("research/03_data/schema/research_participant.schema.json"));
  const identity = JSON.parse(read("research/03_data/schema/research_identity_map.schema.json"));
  const event = JSON.parse(read("research/08_evidence/research_consent_event.schema.json"));
  assert.equal(participant.additionalProperties, false);
  assert.equal(identity.additionalProperties, false);
  assert.equal(event.additionalProperties, false);
  assert.equal(Object.hasOwn(participant.properties, "authUid"), false);
  assert.equal(Object.hasOwn(participant.properties, "email"), false);
  assert.equal(Object.hasOwn(event.properties, "authUid"), false);
  assert.equal(Object.hasOwn(event.properties, "signature"), false);
  assert.equal(Object.hasOwn(identity.properties, "authUid"), true);
  assert.equal(event.oneOf.length, 3);
});

test("CP140-12: proposed research collections are not exposed through client code or Rules", () => {
  const rules = read("firestore.rules.CANDIDATE");
  const appSource = ["src", "api", "server", "functions", "functions-admin", "functions-gemini", "functions-privacy"]
    .flatMap(root => collectSourceFiles(root)).map(path => read(path)).join("\n");
  assert.doesNotMatch(rules, /match \/research_(?:identity_map|participants|consent_events)\//);
  assert.doesNotMatch(appSource, /(?:collection|doc)\s*\([^)]*["']research_(?:identity_map|participants|consent_events)/s);
});
