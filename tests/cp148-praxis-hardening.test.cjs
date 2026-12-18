const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");

const source = fs.readFileSync(
  "src/engines/history/cognitiveTrendEngine.ts", "utf8"
);

const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022
  }
}).outputText;

const mod = { exports: {} };
new Function("module", "exports", compiled)(mod, mod.exports);

const { compareCognitiveSnapshots: compare } = mod.exports;

function snapshot(overrides = {}) {
  return {
    id: "snapshot-1",
    studentId: "student-1",
    createdAt: "2026-12-01T00:00:00Z",
    mappingVersion: "test-v1",
    missingDimensions: [],
    scoreAvailable: true,
    overallScore: 60,
    SCI: 60, MAS: 60, CSL: 60,
    GVI: 60, BDI: 60, FRI: 60, CRI: 60,
    ...overrides
  };
}

const previous = snapshot();

function current(overrides = {}) {
  return snapshot({
    id: "snapshot-2",
    createdAt: "2026-12-02T00:00:00Z",
    ...overrides
  });
}

test("Risk reduction is improvement", () => {
  const r = compare(current({ GVI: 40, BDI: 40, FRI: 40 }), previous);
  assert.equal(r.improving.length, 3);
  assert.equal(r.declining.length, 0);
});

test("Risk increase is deterioration", () => {
  const r = compare(current({ FRI: 80 }), previous);
  assert.equal(r.declining.length, 1);
});

test("Missing dimensions are excluded", () => {
  const r = compare(current({
    SCI: 0,
    missingDimensions: ["SCI"]
  }), previous);
  assert.equal(r.comparableDimensionCount, 6);
  assert.equal(r.changes.some(x => x.code === "SCI"), false);
  assert.equal(r.overallComparisonAvailable, false);
});

test("Different students cannot be compared", () => {
  const r = compare(current({ studentId: "student-2" }), previous);
  assert.equal(r.comparisonAvailable, false);
  assert.equal(r.changes.length, 0);
});

test("Different mapping versions cannot be compared", () => {
  const r = compare(current({ mappingVersion: "test-v2" }), previous);
  assert.equal(r.comparisonAvailable, false);
});

test("Reversed timestamps cannot be compared", () => {
  const r = compare(previous, current());
  assert.equal(r.comparisonAvailable, false);
});

test("Invalid scores are excluded", () => {
  const r = compare(current({ SCI: NaN, MAS: 120 }), previous);
  assert.equal(r.comparableDimensionCount, 5);
});

test("Unavailable overall score is not comparable", () => {
  const r = compare(current({ scoreAvailable: false }), previous);
  assert.equal(r.overallComparisonAvailable, false);
});

test("Two snapshots do not establish acceleration", () => {
  const r = compare(current({
    SCI: 80, MAS: 80, CSL: 80, CRI: 80
  }), previous);
  assert.notEqual(r.status, "ACCELERATING");
});

test("Confidence is not presented as calibrated", () => {
  const r = compare(current(), previous);
  assert.equal(r.confidenceCalibrated, false);
  assert.equal(r.confidence, 0);
});

test("Observed zero is not treated as missing", () => {
  const r = compare(current({ SCI: 0 }), previous);
  assert.equal(r.changes.some(x => x.code === "SCI"), true);
});
