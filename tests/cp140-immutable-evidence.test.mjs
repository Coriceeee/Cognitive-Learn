import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateCognitive } from "../src/engines/cognitive/cognitiveEngine.ts";
import { buildNoesisEvidenceRecord } from "../src/lib/noesisEvidenceRecord.ts";
import {
  buildNoesisImmutableEvidenceBundle,
  canonicalNoesisEvidenceJson,
  NOESIS_INPUT_FIELD_ORDER,
  verifyNoesisImmutableEvidenceBundle,
} from "../src/lib/noesisEvidenceArchive.ts";

const completeInput = {
  fullName: "PRIVATE_STUDENT_NAME",
  studentId: "PRIVATE_STUDENT_ID",
  planCompletionRate: 80,
  motivationLevel: 70,
  learningStrategy: 60,
  goalSwitchFrequency: 2,
  previousPlanCompletionRate: 65,
  taskAbandonmentRate: 20,
  contextSwitchRate: 30,
};

async function makeBundle(dataScope = "student", codeCommitHash = "a".repeat(40)) {
  const cognitive = calculateCognitive(completeInput);
  const view = buildNoesisEvidenceRecord(cognitive);
  return buildNoesisImmutableEvidenceBundle(view, { dataScope, codeCommitHash });
}

test("CP140-01 canonical JSON sorts object keys recursively", () => {
  const a = canonicalNoesisEvidenceJson({ z: 1, a: { y: true, b: 2 } });
  const b = canonicalNoesisEvidenceJson({ a: { b: 2, y: true }, z: 1 });
  assert.equal(a, b);
  assert.equal(a, '{"a":{"b":2,"y":true},"z":1}');
});

test("CP140-02 complete NOESIS result creates a linked snapshot and product evidence record", async () => {
  const bundle = await makeBundle();
  assert.equal(bundle.snapshot.archiveVersion, "cla-noesis-evidence-archive-v1");
  assert.equal(bundle.snapshot.recordKind, "NOESIS_INPUT_SNAPSHOT");
  assert.equal(bundle.record.recordKind, "NOESIS_PRODUCT_EVIDENCE");
  assert.equal(bundle.snapshot.recordId, bundle.record.recordId);
  assert.equal(bundle.record.resultId, bundle.record.recordId);
  assert.equal(bundle.record.inputSnapshotId, bundle.snapshot.snapshotId);
  assert.equal(bundle.record.inputSnapshotHash, bundle.snapshot.snapshotHash);
  assert.equal(bundle.snapshot.dataScope, "student");
  assert.equal(bundle.record.dataScope, "student");
  assert.equal(bundle.record.output.status, "AVAILABLE");
  assert.equal(bundle.record.output.traceStatus, "TRACE_MATCH");
  assert.deepEqual(Object.keys(bundle.record.factors).sort(), ["CRI", "CSL", "MAS", "SCI"]);
  assert.match(bundle.snapshot.snapshotHash, /^[0-9a-f]{64}$/);
  assert.match(bundle.record.recordHash, /^[0-9a-f]{64}$/);
  assert.deepEqual(await verifyNoesisImmutableEvidenceBundle(bundle), { valid: true, failures: [] });
});

test("CP140-03 archive stores only NOESIS production inputs and never profile identity", async () => {
  const bundle = await makeBundle();
  const serialized = JSON.stringify(bundle);
  assert.equal(serialized.includes("PRIVATE_STUDENT_NAME"), false);
  assert.equal(serialized.includes("PRIVATE_STUDENT_ID"), false);
  assert.equal(bundle.snapshot.inputValues.length, NOESIS_INPUT_FIELD_ORDER.length);
  assert.ok(bundle.snapshot.inputValues.every(value => value === null || (typeof value === "number" && Number.isFinite(value))));
  assert.equal(bundle.snapshot.inputValues[NOESIS_INPUT_FIELD_ORDER.indexOf("planCompletionRate")], 80);
  assert.equal(bundle.snapshot.inputValues[NOESIS_INPUT_FIELD_ORDER.indexOf("motivationLevel")], 70);
  assert.ok(bundle.snapshot.indices.SCI.inputCodes.every(code => Number.isInteger(code) && code >= 0 && code < NOESIS_INPUT_FIELD_ORDER.length));
});

test("CP140-04 product archive is explicitly excluded from research use", async () => {
  const bundle = await makeBundle();
  assert.equal(bundle.snapshot.purpose, "PRODUCT_EXPLANATION");
  assert.equal(bundle.record.purpose, "PRODUCT_EXPLANATION");
  assert.equal(bundle.snapshot.researchConsent, false);
  assert.equal(bundle.record.researchConsent, false);
  assert.equal(bundle.snapshot.researchUse, "NOT_AUTHORIZED");
  assert.equal(bundle.record.researchUse, "NOT_AUTHORIZED");
  assert.ok(bundle.record.limitations.includes("RESEARCH_CONSENT_NOT_GRANTED"));
  assert.equal(bundle.record.engine.datasetVersion, null);
  assert.equal(bundle.record.engine.modelVersion, null);
});

test("CP140-05 changing any snapshot input breaks the snapshot hash", async () => {
  const bundle = await makeBundle();
  const tampered = structuredClone(bundle);
  tampered.snapshot.inputValues[NOESIS_INPUT_FIELD_ORDER.indexOf("planCompletionRate")] = 99;
  const integrity = await verifyNoesisImmutableEvidenceBundle(tampered);
  assert.equal(integrity.valid, false);
  assert.ok(integrity.failures.includes("SNAPSHOT_HASH_MISMATCH"));
});

test("CP140-06 changing any result factor breaks the record hash", async () => {
  const bundle = await makeBundle();
  const tampered = structuredClone(bundle);
  tampered.record.factors.SCI.contribution += 1;
  const integrity = await verifyNoesisImmutableEvidenceBundle(tampered);
  assert.equal(integrity.valid, false);
  assert.ok(integrity.failures.includes("RECORD_HASH_MISMATCH"));
});

test("CP140-07 a cross-linked or cross-scope snapshot/record pair is rejected", async () => {
  const bundle = await makeBundle();
  const wrongScope = structuredClone(bundle);
  wrongScope.record.dataScope = "demo";
  const scopeIntegrity = await verifyNoesisImmutableEvidenceBundle(wrongScope);
  assert.ok(scopeIntegrity.failures.includes("DATA_SCOPE_MISMATCH"));

  const wrongLink = structuredClone(bundle);
  wrongLink.record.inputSnapshotId = "00000000-0000-4000-8000-000000000000";
  const linkIntegrity = await verifyNoesisImmutableEvidenceBundle(wrongLink);
  assert.ok(linkIntegrity.failures.includes("SNAPSHOT_REFERENCE_MISMATCH"));
});

test("CP140-08 code commit is recorded only when it is a real full Git hash", async () => {
  const valid = await makeBundle("student", "b".repeat(40));
  assert.equal(valid.record.engine.codeCommitHash, "b".repeat(40));
  const invalid = await makeBundle("student", "not-a-commit");
  assert.equal(invalid.record.engine.codeCommitHash, null);
  assert.ok(invalid.record.limitations.includes("CODE_COMMIT_HASH_UNAVAILABLE"));
});

test("CP140-09 demo scope is retained and never silently relabelled as student", async () => {
  const bundle = await makeBundle("demo");
  assert.equal(bundle.snapshot.dataScope, "demo");
  assert.equal(bundle.record.dataScope, "demo");
  assert.deepEqual(await verifyNoesisImmutableEvidenceBundle(bundle), { valid: true, failures: [] });
  await assert.rejects(
    () => buildNoesisImmutableEvidenceBundle(buildNoesisEvidenceRecord(calculateCognitive(completeInput)), { dataScope: "other" }),
    /NOESIS_ARCHIVE_INVALID_DATA_SCOPE/,
  );
});

test("CP140-10 incomplete inputs preserve missingness and withhold composite factors", async () => {
  const cognitive = calculateCognitive({ planCompletionRate: 80, motivationLevel: 70 });
  const bundle = await buildNoesisImmutableEvidenceBundle(buildNoesisEvidenceRecord(cognitive), {
    dataScope: "student",
  });
  assert.equal(bundle.record.output.status, "INSUFFICIENT_DATA");
  assert.equal(bundle.record.output.value, null);
  assert.equal(bundle.record.output.traceStatus, "INSUFFICIENT_DATA");
  assert.deepEqual(bundle.record.factors, {});
  assert.equal(bundle.snapshot.indices.CSL.value, null);
  assert.equal(bundle.snapshot.indices.CSL.status, "MISSING");
});

test("CP140-11 numeric zero remains a recorded value, distinct from missing", async () => {
  const cognitive = calculateCognitive({ SCI: 0, MAS: 0, CSL: 0, CRI: 0 });
  const bundle = await buildNoesisImmutableEvidenceBundle(buildNoesisEvidenceRecord(cognitive), {
    dataScope: "demo",
  });
  assert.equal(bundle.snapshot.indices.SCI.value, 0);
  assert.equal(bundle.snapshot.indices.SCI.status, "DIRECT_VALUE");
  assert.equal(bundle.snapshot.indices.GVI.value, null);
  assert.equal(bundle.snapshot.indices.GVI.status, "MISSING");
});

test("CP140-12 conflicting duplicate source fields cannot be frozen into one snapshot", async () => {
  const view = buildNoesisEvidenceRecord(calculateCognitive(completeInput));
  const duplicate = view.indices.find(item => item.code === "MAS");
  duplicate.fields.push({ key: "planCompletionRate", label: "conflict", value: 12, unit: "%" });
  await assert.rejects(
    () => buildNoesisImmutableEvidenceBundle(view, { dataScope: "student" }),
    /NOESIS_ARCHIVE_CONFLICTING_INPUT_VALUE/,
  );
});

test("CP140-13 canonicalizer rejects unsupported, unsafe and non-finite values", () => {
  assert.throws(() => canonicalNoesisEvidenceJson({ value: undefined }), /UNDEFINED_VALUE/);
  assert.throws(() => canonicalNoesisEvidenceJson({ value: Number.NaN }), /NON_FINITE_NUMBER/);
  assert.throws(() => canonicalNoesisEvidenceJson(new Date()), /NON_PLAIN_OBJECT/);
  const circular = {}; circular.self = circular;
  assert.throws(() => canonicalNoesisEvidenceJson(circular), /CIRCULAR_VALUE/);
  const unsafe = JSON.parse('{"__proto__":{"polluted":true}}');
  assert.throws(() => canonicalNoesisEvidenceJson(unsafe), /UNSAFE_KEY/);
});
