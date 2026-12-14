import { test } from "node:test";
import assert from "node:assert/strict";
import {
  EVIDENCE_CANONICALIZATION_VERSION,
  canonicalizeEvidenceValue,
  computeEvidenceIntegrityHash,
  computeSha256,
  verifyEvidenceIntegrityHash
} from "../functions-privacy/src/evidenceIntegrity.mjs";

test("CP140-H01: canonicalization version is explicit and object key order is stable", () => {
  assert.equal(EVIDENCE_CANONICALIZATION_VERSION, "cla-json-c14n-v1");
  assert.equal(canonicalizeEvidenceValue({ z: 1, a: 2 }), '{"a":2,"z":1}');
  assert.equal(canonicalizeEvidenceValue({ a: 2, z: 1 }), '{"a":2,"z":1}');
});

test("CP140-H02: arrays preserve order and missing differs from observed zero", () => {
  assert.notEqual(computeSha256([1, 2]), computeSha256([2, 1]));
  assert.notEqual(computeSha256({ value: 0, available: true }), computeSha256({ value: null, available: false }));
  assert.equal(canonicalizeEvidenceValue(-0), "0");
});

test("CP140-H03: unsupported values and non-finite numbers fail closed", () => {
  for (const value of [undefined, NaN, Infinity, -Infinity, 1n, new Date()]) {
    assert.throws(() => canonicalizeEvidenceValue(value));
  }
  assert.throws(() => canonicalizeEvidenceValue({ field: undefined }));
  assert.throws(() => canonicalizeEvidenceValue("\ud800"));
});

test("CP140-H04: cyclic, sparse, accessor and symbol-bearing structures are rejected", () => {
  const cycle = {};
  cycle.self = cycle;
  assert.throws(() => canonicalizeEvidenceValue(cycle), /cyclic/);
  assert.throws(() => canonicalizeEvidenceValue([, 1]), /sparse/);
  const hiddenArrayProperty = [1];
  Object.defineProperty(hiddenArrayProperty, "4294967295", { value: 2, enumerable: false });
  assert.throws(() => canonicalizeEvidenceValue(hiddenArrayProperty), /non-index/);
  assert.throws(() => computeEvidenceIntegrityHash(new Date()), /plain object/);
  const accessor = {};
  Object.defineProperty(accessor, "secret", { enumerable: true, get() { throw new Error("must not execute"); } });
  assert.throws(() => canonicalizeEvidenceValue(accessor), /data properties/);
  assert.throws(() => canonicalizeEvidenceValue({ [Symbol("x")]: 1 }), /symbol/);
});

test("CP140-H05: evidence integrity hash is stable and detects payload alteration", () => {
  const record = {
    schemaVersion: 1,
    canonicalizationVersion: EVIDENCE_CANONICALIZATION_VERSION,
    resultId: "record-001",
    output: { value: 82, probability: null }
  };
  record.integrityHash = computeEvidenceIntegrityHash(record);
  assert.match(record.integrityHash, /^[a-f0-9]{64}$/);
  assert.equal(verifyEvidenceIntegrityHash(record), true);
  assert.equal(verifyEvidenceIntegrityHash({ ...record, output: { value: 81, probability: null } }), false);
  assert.equal(verifyEvidenceIntegrityHash({ ...record, integrityHash: "bad" }), false);
});

test("CP140-H06: the integrity hash excludes only its own field", () => {
  const base = { schemaVersion: 1, canonicalizationVersion: EVIDENCE_CANONICALIZATION_VERSION, resultId: "r1" };
  const withHash = { ...base, integrityHash: "0".repeat(64) };
  assert.equal(computeEvidenceIntegrityHash(base), computeEvidenceIntegrityHash(withHash));
});

test("CP140-H07: snapshot hash uses the same canonicalization contract", () => {
  const first = { plan: { b: 2, a: 1 }, missing: null };
  const second = { missing: null, plan: { a: 1, b: 2 } };
  assert.equal(computeSha256(first), computeSha256(second));
});
