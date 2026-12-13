const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const rules = fs.readFileSync("firestore.rules.CANDIDATE_CP140", "utf8");
const firebase = JSON.parse(fs.readFileSync("firebase.json", "utf8"));
const emulator = JSON.parse(fs.readFileSync("firebase.emulator.cp140.json", "utf8"));
const section = (start, end) => {
  const a = rules.indexOf(start);
  const b = rules.indexOf(end, a + start.length);
  assert.ok(a >= 0 && b > a, `Missing CP140 rules section: ${start}`);
  return rules.slice(a, b);
};

test("CP140-R01 candidate Rules are isolated and not selected by default Firebase config", () => {
  assert.equal(firebase.firestore, undefined);
  assert.equal(emulator.firestore.rules, "firestore.rules.CANDIDATE_CP140");
  assert.equal(emulator.emulators.firestore.host, "127.0.0.1");
  assert.equal(emulator.emulators.firestore.port, 8081);
  assert.equal(emulator.emulators.ui.enabled, false);
});

test("CP140-R02 input snapshots require owner scope, product consent and research disabled", () => {
  const snapshot = section("function validNoesisInputSnapshot(", "function validNoesisFactor(");
  assert.match(snapshot, /studentMayPersist\(uid\) \|\| adminOwnsDemo\(uid\)/);
  assert.match(snapshot, /validDataScope\(uid, data\)/);
  assert.match(snapshot, /data\.researchConsent == false/);
  assert.match(snapshot, /data\.researchUse == 'NOT_AUTHORIZED'/);
  assert.match(snapshot, /data\.inputValues/);
  assert.match(snapshot, /data\.indices/);
});

test("CP140-R03 snapshot and result must be atomically cross-linked", () => {
  const snapshot = section("function validNoesisInputSnapshot(", "function validNoesisFactor(");
  const record = section("function validNoesisEvidenceRecord(", "function validNoesisErasureReceipt(");
  assert.match(snapshot, /existsAfter\(recordPath\)/);
  assert.match(snapshot, /getAfter\(recordPath\)\.data\.inputSnapshotId == snapshotId/);
  assert.match(record, /existsAfter\(snapshotPath\)/);
  assert.match(record, /getAfter\(snapshotPath\)\.data\.recordId == recordId/);
  assert.match(record, /getAfter\(snapshotPath\)\.data\.snapshotHash == data\.inputSnapshotHash/);
});

test("CP140-R04 exact schema allowlists reject arbitrary text and identity fields", () => {
  const snapshot = section("function validNoesisInputSnapshot(", "function validNoesisFactor(");
  const record = section("function validNoesisEvidenceRecord(", "function validNoesisErasureReceipt(");
  assert.match(snapshot, /data\.keys\(\)\.hasOnly\(/);
  assert.match(record, /data\.keys\(\)\.hasOnly\(/);
  assert.match(snapshot, /validNoesisInputValues\(data\.inputValues\)/);
  assert.match(snapshot, /validNoesisIndices\(data\.indices\)/);
  assert.doesNotMatch(snapshot, /fullName|studentName|email|studentId|userId/);
  assert.doesNotMatch(record, /fullName|studentName|email|studentId|userId/);
});

test("CP140-R05 only fixed hashes, engine versions and non-calibrated uncertainty are accepted", () => {
  const record = section("function validNoesisEvidenceRecord(", "function validNoesisErasureReceipt(");
  assert.match(record, /data\.hashAlgorithm == 'SHA-256'/);
  assert.match(record, /data\.recordHash\.size\(\) == 64/);
  assert.match(record, /data\.uncertainty\.status == 'NOT_CALIBRATED'/);
  assert.match(record, /data\.uncertainty\.value == null/);
  assert.match(record, /data\.engine\.datasetVersion == null/);
  assert.match(record, /data\.engine\.modelVersion == null/);
});

test("CP140-R06 records and snapshots are create-only with bounded owner reads", () => {
  const snapshot = section("match /users/{uid}/noesis_input_snapshots/{snapshotId} {", "match /users/{uid}/noesis_evidence_records/{recordId} {");
  const record = section("match /users/{uid}/noesis_evidence_records/{recordId} {", "match /users/{uid}/noesis_evidence_erasure_receipts/{receiptId} {");
  assert.match(snapshot, /allow get: if selfAcademicOwner\(uid\)/);
  assert.match(snapshot, /request\.query\.limit <= 20/);
  assert.match(snapshot, /allow create: if validNoesisInputSnapshot/);
  assert.match(snapshot, /allow update: if false/);
  assert.match(record, /allow get: if selfAcademicOwner\(uid\)/);
  assert.match(record, /request\.query\.limit <= 20/);
  assert.match(record, /allow create: if validNoesisEvidenceRecord/);
  assert.match(record, /allow update: if false/);
});

test("CP140-R07 erasure is paired with an append-only receipt", () => {
  const snapshot = section("match /users/{uid}/noesis_input_snapshots/{snapshotId} {", "match /users/{uid}/noesis_evidence_records/{recordId} {");
  const record = section("match /users/{uid}/noesis_evidence_records/{recordId} {", "match /users/{uid}/noesis_evidence_erasure_receipts/{receiptId} {");
  const receipt = section("match /users/{uid}/noesis_evidence_erasure_receipts/{receiptId} {", "match /system_health/{document} {");
  assert.match(snapshot, /existsAfter\(noesisErasureReceiptPath\(uid, resource\.data\.recordId\)\)/);
  assert.match(record, /existsAfter\(noesisErasureReceiptPath\(uid, recordId\)\)/);
  assert.match(receipt, /allow create: if validNoesisErasureReceipt/);
  assert.match(receipt, /allow update, delete: if false/);
});

test("CP140-R08 product evidence never grants research participation", () => {
  const block = section("// CP140 — owner-scoped NOESIS product archive.", "match /system_health/{document} {");
  assert.match(block, /researchConsent == false/);
  assert.match(block, /researchUse == 'NOT_AUTHORIZED'/);
  assert.match(block, /reasonCode == 'USER_REQUEST'/);
  assert.match(block, /allow update: if false/);
});
