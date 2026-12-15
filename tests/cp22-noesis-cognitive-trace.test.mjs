import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { auditCognitiveSnapshot } from "../src/lib/nexusCognitiveAudit.ts";

const version = "cla-cognitive-proxy-v2";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

function fixture() {
  const source = (label, key, value, formula) => ({
    status: "OBSERVED_INPUT",
    sourceLabel: label,
    fields: [{ key, label, value, unit: "%" }],
    formula,
    note: "Proxy thử nghiệm; chưa kiểm định tâm trắc.",
  });
  return {
    mappingVersion: version,
    SCI: 80, MAS: 70, CSL: 60,
    vector: {
      mappingVersion: version,
      SCI: 80, MAS: 70, CSL: 60,
      availableDimensions: ["SCI", "MAS", "CSL"],
      missingDimensions: [],
      sourceDetails: {
        SCI: source("ORIGO · Hồ sơ học tập", "planCompletionRate", 80, "SCI lấy tín hiệu hoàn thành kế hoạch."),
        MAS: source("ORIGO · Hành vi học tập", "motivationLevel", 70, "MAS lấy động lực tự báo cáo."),
        CSL: source("ORIGO · Hành vi học tập", "learningStrategy", 60, "CSL lấy chiến lược học được khai báo."),
      },
    },
    dimensions: [
      { code: "SCI", available: true, value: 80 },
      { code: "MAS", available: true, value: 70 },
      { code: "CSL", available: true, value: 60 },
    ],
  };
}

test("CP22-P2-04 NOESIS diagnostic traces real snapshot source, input and formula without scientific PASS", () => {
  const checks = auditCognitiveSnapshot(fixture());
  const sci = checks.find(x => x.name.startsWith("SCI ·"));
  const mas = checks.find(x => x.name.startsWith("MAS ·"));
  const csl = checks.find(x => x.name.startsWith("CSL ·"));
  assert.equal(checks.find(x => x.name === "Phiên bản mapping")?.status, "WARN");
  assert.equal(checks.find(x => x.name === "Độ phủ SCI/MAS/CSL")?.status, "WARN");
  for (const row of [sci, mas, csl]) {
    assert.equal(row?.status, "WARN");
    assert.match(row?.detail ?? "", /Nguồn:/);
    assert.match(row?.detail ?? "", /Đầu vào:/);
    assert.match(row?.detail ?? "", /Công thức:/);
    assert.match(row?.detail ?? "", /chưa kiểm định tâm trắc/i);
  }
  assert.equal(checks.find(x => x.name === "Kiểm định tâm trắc SCI/MAS/CSL")?.status, "NOT TESTED");
  assert.equal(checks.find(x => x.name === "Dự báo cá nhân và hiệu quả can thiệp")?.status, "NOT TESTED");
});

test("CP22-P2-05 missing dimension stays unavailable and is never displayed as zero", () => {
  const data = fixture();
  data.vector.availableDimensions = ["SCI", "MAS"];
  data.vector.missingDimensions = ["CSL"];
  data.vector.CSL = 0;
  data.CSL = 0;
  data.dimensions[2] = { code: "CSL", available: false, value: 0 };
  data.vector.sourceDetails.CSL = { status: "MISSING", sourceLabel: "Chưa có dữ liệu nguồn hợp lệ", fields: [], formula: "Chưa tính CSL.", note: "Cần có chiến lược học." };
  const checks = auditCognitiveSnapshot(data);
  const csl = checks.find(x => x.name.startsWith("CSL ·"));
  assert.equal(csl?.status, "NOT TESTED");
  assert.match(csl?.detail ?? "", /Chưa có giá trị hợp lệ/);
  assert.doesNotMatch(csl?.detail ?? "", /Giá trị proxy: 0/);
});

test("CP22-P2-06 unsupported or mismatched mapping fails closed", () => {
  const data = fixture();
  data.vector.mappingVersion = "legacy";
  const checks = auditCognitiveSnapshot(data);
  assert.equal(checks.find(x => x.name === "Phiên bản mapping")?.status, "FAIL");
  assert.ok(checks.filter(x => /^(SCI|MAS|CSL) ·/.test(x.name)).every(x => x.status === "NOT TESTED"));
});

test("CP22-P2-07 Nexus cognitive diagnostics use the source-trace audit for the signed-in Admin UID", () => {
  const page = read("src/page/nexus/AdminDiagnosticsPage.tsx");
  assert.match(page, /auditCognitiveSnapshot\(profile\.cognitiveMeasurement\)/);
  assert.match(page, /Golden case deterministic/);
  assert.match(page, /readOwn\(user, "learning_profiles"\)/);
  assert.match(page, /auth\.currentUser\?\.uid === user\.uid/);
});
