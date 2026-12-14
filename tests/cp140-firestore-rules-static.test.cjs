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
const cp140 = section("// CP140 — one owner-scoped immutable NOESIS document", "match /system_health/{document} {");

test("CP140-R01 candidate Rules are isolated and not selected by default Firebase config", () => {
  assert.equal(firebase.firestore, undefined);
  assert.equal(emulator.firestore.rules, "firestore.rules.CANDIDATE_CP140");
  assert.equal(emulator.emulators.firestore.host, "127.0.0.1");
  assert.equal(emulator.emulators.firestore.port, 8081);
  assert.equal(emulator.emulators.ui.enabled, false);
});

test("CP140-R02 record creation requires owner scope and product consent, with research disabled", () => {
  const record = cp140;
  assert.match(record, /canCreateNoesisArchive\(uid, data\.dataScope\)/);
  assert.match(record, /data\.researchConsent == false/);
  assert.match(record, /data\.researchUse == 'NOT_AUTHORIZED'/);
  assert.match(record, /data\.purpose == 'PRODUCT_EXPLANATION'/);
});

test("CP140-R03 embedded input snapshot is separately identified and hash-linked", () => {
  const record = cp140;
  assert.match(record, /snapshot is map/);
  assert.match(record, /snapshot\.snapshotId == data\.inputSnapshotId/);
  assert.match(record, /snapshot\.recordId == recordId/);
  assert.match(record, /snapshot\.snapshotHash == data\.inputSnapshotHash/);
  assert.match(record, /snapshot\.dataScope == data\.dataScope/);
});

test("CP140-R04 exact schema sizes and numeric-only snapshots reject identity fields and free text", () => {
  const record = cp140;
  assert.match(record, /data\.keys\(\)\.size\(\) == 22/);
  assert.match(record, /snapshot\.keys\(\)\.size\(\) == 18/);
  assert.match(record, /snapshot\.inputValues is list/);
  assert.match(record, /snapshot\.inputValues\.size\(\) == 24/);
  assert.match(record, /snapshot\.inputFieldSchemaVersion/);
  assert.match(record, /snapshot\.indices is map/);
  assert.match(cp140, /snapshot\.indices\.keys\(\)\.size\(\) == 7/);
  assert.doesNotMatch(record, /fullName|studentName|email|studentId|userId/);
});

test("CP140-R05 only fixed hashes, engine versions and non-calibrated uncertainty are accepted", () => {
  const record = cp140;
  assert.match(record, /data\.hashAlgorithm == 'SHA-256'/);
  assert.match(record, /data\.recordHash\.size\(\) == 64/);
  assert.match(record, /uncertainty\.status == 'NOT_CALIBRATED'/);
  assert.match(record, /uncertainty\.value == null/);
  assert.match(record, /engine\.get\(\x27datasetVersion\x27, \x27MISSING\x27\) == null/);
  assert.match(record, /engine\.get\(\x27modelVersion\x27, \x27MISSING\x27\) == null/);
});

test("CP140-R06 archive records are create-only with bounded owner reads", () => {
  const record = section("match /users/{uid}/noesis_evidence_records/{recordId} {", "match /users/{uid}/noesis_evidence_erasure_receipts/{receiptId} {");
  assert.match(record, /allow get: if selfAcademicOwner\(uid\)/);
  assert.match(record, /request\.query\.limit <= 20/);
  assert.match(record, /allow create: if validNoesisEvidenceRecord/);
  assert.match(record, /allow update: if false/);
});

test("CP140-R07 erasure requires a matching append-only receipt", () => {
  const record = section("match /users/{uid}/noesis_evidence_records/{recordId} {", "match /users/{uid}/noesis_evidence_erasure_receipts/{receiptId} {");
  const receipt = section("match /users/{uid}/noesis_evidence_erasure_receipts/{receiptId} {", "match /system_health/{document} {");
  assert.match(record, /existsAfter\(noesisErasureReceiptPath\(uid, recordId\)\)/);
  assert.match(record, /getAfter\(noesisErasureReceiptPath\(uid, recordId\)\)\.data\.recordHash == resource\.data\.recordHash/);
  assert.match(receipt, /allow create: if validNoesisErasureReceipt/);
  assert.match(receipt, /allow update, delete: if false/);
});

test("CP140-R08 product evidence cannot grant research participation", () => {
  const block = section("// CP140 — one owner-scoped immutable NOESIS document", "match /system_health/{document} {");
  assert.match(block, /researchConsent == false/);
  assert.match(block, /researchUse == 'NOT_AUTHORIZED'/);
  assert.match(block, /reasonCode == 'USER_REQUEST'/);
  assert.match(block, /allow update: if false/);
});


test("CP140 immutable evidence authorization is included in the integrated CP143 user-data candidate", () => {
  const integrated = fs.readFileSync("firestore.rules.CANDIDATE_CP143", "utf8");
  const start = integrated.indexOf("    // CP140 — one owner-scoped immutable NOESIS document");
  const end = integrated.indexOf("    match /system_health/{document} {", start);
  const baselineStart = rules.indexOf("    // CP140 — one owner-scoped immutable NOESIS document");
  const baselineEnd = rules.indexOf("    match /system_health/{document} {", baselineStart);
  assert.ok(start >= 0 && end > start, "CP143 candidate must include the complete CP140 immutable evidence rules");
  assert.equal(integrated.slice(start, end), rules.slice(baselineStart, baselineEnd));
});
