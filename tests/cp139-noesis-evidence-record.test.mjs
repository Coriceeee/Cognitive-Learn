import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateCognitive } from "../src/engines/cognitive/cognitiveEngine.ts";
import { buildNoesisEvidenceRecord } from "../src/lib/noesisEvidenceRecord.ts";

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

test("CP139-01: complete NOESIS result produces a traceable session view", () => {
  const result = calculateCognitive(completeInput);
  const record = buildNoesisEvidenceRecord(result);
  assert.equal(record.schemaVersion, "cla-noesis-evidence-view-v1");
  assert.equal(record.recordKind, "LIVE_SESSION_VIEW");
  assert.equal(record.persistence, "NOT_PERSISTED");
  assert.equal(record.output.status, "AVAILABLE");
  assert.equal(record.output.value, 72);
  assert.equal(record.output.traceStatus, "TRACE_MATCH");
  assert.equal(record.factors.length, 4);
  assert.deepEqual(record.factors.map(item => item.code), ["SCI", "MAS", "CSL", "CRI"]);
  assert.equal(record.coverage.available, 7);
  assert.equal(record.coverage.percent, 100);
  assert.equal(record.engine.mappingVersion, "cla-cognitive-proxy-v2");
  assert.equal(record.engine.specificationVersion, "cla-noesis-transparency-v1");
  assert.ok(record.generatedAt);
});

test("CP139-02: input provenance shows the actual production fields and derivation status", () => {
  const record = buildNoesisEvidenceRecord(calculateCognitive(completeInput));
  const byCode = Object.fromEntries(record.indices.map(item => [item.code, item]));
  assert.equal(byCode.SCI.status, "OBSERVED_INPUT");
  assert.equal(byCode.SCI.fields[0].key, "planCompletionRate");
  assert.equal(byCode.MAS.fields[0].key, "motivationLevel");
  assert.equal(byCode.CSL.fields[0].key, "learningStrategy");
  assert.equal(byCode.GVI.status, "DERIVED");
  assert.equal(byCode.GVI.fields[0].key, "goalSwitchFrequency");
  assert.equal(byCode.BDI.status, "DERIVED");
  assert.deepEqual(byCode.BDI.fields.map(field => field.key), ["planCompletionRate", "previousPlanCompletionRate"]);
  assert.equal(byCode.FRI.status, "DERIVED");
  assert.deepEqual(byCode.FRI.fields.map(field => field.key), ["taskAbandonmentRate", "contextSwitchRate"]);
  assert.equal(byCode.CRI.status, "DERIVED");
  assert.deepEqual(byCode.CRI.fields.map(field => field.key), ["SCI", "MAS", "CSL"]);
  assert.ok(record.indices.every(item => item.sourceVerification === "NOT_INDEPENDENTLY_VERIFIED"));
});

test("CP139-03: incomplete input withholds the composite and never converts missing to an observed zero", () => {
  const record = buildNoesisEvidenceRecord(calculateCognitive({
    planCompletionRate: 80,
    motivationLevel: 70,
  }));
  const csl = record.indices.find(item => item.code === "CSL");
  assert.equal(record.output.status, "INSUFFICIENT_DATA");
  assert.equal(record.output.value, null);
  assert.equal(record.output.traceStatus, "INSUFFICIENT_DATA");
  assert.equal(record.factors.length, 0);
  assert.equal(csl?.status, "MISSING");
  assert.equal(csl?.value, null);
  assert.equal(record.coverage.available, 2);
});

test("CP139-04: an observed numeric zero remains distinguishable from missing data", () => {
  const record = buildNoesisEvidenceRecord(calculateCognitive({ SCI: 0, MAS: 0, CSL: 0, CRI: 0 }));
  const sci = record.indices.find(item => item.code === "SCI");
  const gvi = record.indices.find(item => item.code === "GVI");
  assert.equal(record.output.status, "AVAILABLE");
  assert.equal(sci?.status, "DIRECT_VALUE");
  assert.equal(sci?.value, 0);
  assert.equal(gvi?.status, "MISSING");
  assert.equal(gvi?.value, null);
});

test("CP139-05: legacy results without source metadata do not borrow current profile inputs", () => {
  const result = calculateCognitive(completeInput);
  delete result.vector.sourceDetails?.SCI;
  const record = buildNoesisEvidenceRecord(result);
  const sci = record.indices.find(item => item.code === "SCI");
  assert.equal(sci?.status, "SOURCE_METADATA_UNAVAILABLE");
  assert.equal(sci?.value, 80);
  assert.equal(sci?.fields.length, 0);
  assert.match(sci?.formula ?? "", /Không lưu công thức thực tế/);
});

test("CP139-06: a mismatched composite trace is disclosed and factor contributions are withheld", () => {
  const result = calculateCognitive(completeInput);
  result.overallScore = 99;
  const record = buildNoesisEvidenceRecord(result);
  assert.equal(record.output.status, "AVAILABLE");
  assert.equal(record.output.value, 99);
  assert.equal(record.output.traceStatus, "INCONSISTENT");
  assert.equal(record.factors.length, 0);
});

test("CP139-07: confidence, dataset, commit and persistence are not fabricated", () => {
  const record = buildNoesisEvidenceRecord(calculateCognitive(completeInput));
  assert.equal(record.uncertainty.status, "NOT_CALIBRATED");
  assert.equal(record.uncertainty.displayValue, null);
  assert.equal(record.uncertainty.enginePlaceholderValue, 0);
  assert.equal(record.engine.datasetVersion, null);
  assert.equal(record.engine.codeCommitHash, null);
  assert.equal(record.recordId, null);
  assert.equal(record.inputSnapshotId, null);
  assert.equal(record.persistence, "NOT_PERSISTED");
  const serialized = JSON.stringify(record);
  assert.equal(serialized.includes("PRIVATE_STUDENT_NAME"), false);
  assert.equal(serialized.includes("PRIVATE_STUDENT_ID"), false);
});

test("CP139-08: viewer presents the session-only boundary and complete evidence sections", async () => {
  const fs = await import("node:fs");
  const path = await import("node:path");
  const root = path.resolve(".");
  const component = fs.readFileSync(path.join(root, "src/page/noesis/components/NoesisEvidenceRecord.tsx"), "utf8");
  const page = fs.readFileSync(path.join(root, "src/page/lumen/LumenPage.tsx"), "utf8");
  const css = fs.readFileSync(path.join(root, "src/styles/73-cp139-noesis-evidence-record.css"), "utf8");
  const styles = fs.readFileSync(path.join(root, "src/styles.css"), "utf8");
  for (const phrase of [
    "Bản xem theo phiên",
    "Snapshot đầu vào hiện tại",
    "Phiên bản và nguồn gốc xử lý",
    "Bất định, giới hạn và cách sử dụng an toàn",
    "Snapshot ID / Record ID",
    "Chưa có bằng chứng xác minh độc lập",
  ]) assert.ok(component.includes(phrase), phrase);
  assert.ok(page.includes("<NoesisEvidenceRecord cognitive={cognitive} uid={auth.currentUser?.uid ?? null} dataScope={dynamicState?.scope ?? null} />"));
  assert.ok(styles.includes("73-cp139-noesis-evidence-record.css"));
  assert.ok(css.includes("@media(max-width: 620px)"));
  assert.ok(css.includes("[data-theme=\"dark\"]"));
});
