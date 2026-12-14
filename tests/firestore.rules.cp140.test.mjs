/** CP140 candidate Firestore rules tests. Emulator only; never connect to production. */
import { before, after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import {
  collection, deleteDoc, doc, getDoc, getDocs, limit, query, serverTimestamp,
  setDoc, updateDoc, writeBatch,
} from "firebase/firestore";

const PROJECT_ID = "demo-cla-cp140-evidence";
const UID = Object.freeze({
  student: "student_cp140_01",
  other: "student_cp140_02",
  noConsent: "student_cp140_03",
  admin: "admin_cp140_01",
  teacher: "teacher_cp140_01",
});
const RECORD_ID = "10000000-0000-4000-8000-000000000001";
const SNAPSHOT_ID = "20000000-0000-4000-8000-000000000002";
const HASH_RECORD = "b".repeat(64);
const HASH_SNAPSHOT = "a".repeat(64);
const INPUT_VALUES = Array(24).fill(null);
INPUT_VALUES[0] = 75; INPUT_VALUES[4] = 75; INPUT_VALUES[5] = 60;
INPUT_VALUES[7] = 60; INPUT_VALUES[10] = 65; INPUT_VALUES[11] = 65;
INPUT_VALUES[16] = 1; INPUT_VALUES[19] = 60; INPUT_VALUES[22] = 20; INPUT_VALUES[23] = 30;
let env;

const account = (uid, role) => ({
  email: uid + "@example.test", role, active: true, fullName: "Test Account",
  createdAt: "2026-12-13T00:00:00.000Z",
});
const dbAs = uid => env.authenticatedContext(uid, { email: uid + "@example.test" }).firestore();
const recordRef = (db, uid, id = RECORD_ID) => doc(db, "users", uid, "noesis_evidence_records", id);
const receiptRef = (db, uid, id = RECORD_ID) => doc(db, "users", uid, "noesis_evidence_erasure_receipts", id);

function makeSnapshot(scope = "student", overrides = {}) {
  const index = (value, status, inputCodes = []) => ({
    value, status, inputMask: inputCodes.reduce((mask, code) => mask | (1 << code), 0),
    sourceVerification: "NOT_INDEPENDENTLY_VERIFIED",
  });
  return {
    schemaVersion: 1,
    archiveVersion: "cla-noesis-evidence-archive-v1",
    snapshotId: SNAPSHOT_ID,
    recordId: RECORD_ID,
    recordKind: "NOESIS_INPUT_SNAPSHOT",
    dataScope: scope,
    purpose: "PRODUCT_EXPLANATION",
    researchConsent: false,
    researchUse: "NOT_AUTHORIZED",
    mappingVersion: "cla-cognitive-proxy-v2",
    specificationVersion: "cla-noesis-transparency-v1",
    capturedAt: "2026-12-13T10:00:00.000Z",
    capturedAtMeaning: "VECTOR_GENERATED_NOT_RAW_INPUT_CAPTURE",
    inputFieldSchemaVersion: "cla-noesis-input-fields-v1",
    inputValues: INPUT_VALUES,
    indices: {
      SCI: index(75, "OBSERVED_INPUT", [4]),
      MAS: index(60, "OBSERVED_INPUT", [7]),
      CSL: index(65, "OBSERVED_INPUT", [11]),
      CRI: index(68, "DERIVED", [0, 5, 10]),
      GVI: index(20, "DERIVED", [16]),
      BDI: index(15, "DERIVED", [4, 19]),
      FRI: index(24, "DERIVED", [22, 23]),
    },
    hashAlgorithm: "SHA-256",
    snapshotHash: HASH_SNAPSHOT,
    ...overrides,
  };
}

function makeRecord(scope = "student", recordOverrides = {}, snapshotOverrides = {}) {
  return {
    schemaVersion: 1,
    archiveVersion: "cla-noesis-evidence-archive-v1",
    recordId: RECORD_ID,
    resultId: RECORD_ID,
    recordKind: "NOESIS_PRODUCT_EVIDENCE",
    dataScope: scope,
    purpose: "PRODUCT_EXPLANATION",
    researchConsent: false,
    researchUse: "NOT_AUTHORIZED",
    inputSnapshotId: SNAPSHOT_ID,
    inputSnapshotHash: HASH_SNAPSHOT,
    inputSnapshot: makeSnapshot(scope, snapshotOverrides),
    engine: {
      name: "CognitiveEngine",
      mappingVersion: "cla-cognitive-proxy-v2",
      specificationVersion: "cla-noesis-transparency-v1",
      featureVersion: "cla-noesis-transparency-v1",
      datasetVersion: null,
      modelVersion: null,
      codeCommitHash: "c".repeat(40),
    },
    output: {
      value: 68,
      unit: "điểm trên thang 0–100",
      status: "AVAILABLE",
      traceStatus: "TRACE_MATCH",
    },
    factors: {
      SCI: { value: 75, weight: 0.3, contribution: 22.5 },
      MAS: { value: 60, weight: 0.25, contribution: 15 },
      CSL: { value: 65, weight: 0.2, contribution: 13 },
      CRI: { value: 68, weight: 0.25, contribution: 17 },
    },
    uncertainty: { status: "NOT_CALIBRATED", value: null },
    evidenceRefs: ["NOESIS_INPUT_SNAPSHOT", "NOESIS_INDEX_SPEC", "NOESIS_COMPOSITE_TRACE"],
    limitations: [
      "PROXY_NOT_VALIDATED", "SOURCE_NOT_INDEPENDENTLY_VERIFIED",
      "CONFIDENCE_NOT_CALIBRATED", "DATASET_VERSION_UNAVAILABLE",
      "RESEARCH_CONSENT_NOT_GRANTED", "CAUSAL_CLAIM_NOT_SUPPORTED",
    ],
    humanOverride: null,
    hashAlgorithm: "SHA-256",
    recordHash: HASH_RECORD,
    createdAt: serverTimestamp(),
    ...recordOverrides,
  };
}

async function writeRecord(db, uid = UID.student, scope = "student", recordOverrides = {}, snapshotOverrides = {}) {
  await setDoc(recordRef(db, uid), makeRecord(scope, recordOverrides, snapshotOverrides));
}

before(async () => {
  const host = process.env.FIRESTORE_EMULATOR_HOST;
  assert.ok(host, "STOP: FIRESTORE_EMULATOR_HOST is missing; start the dedicated CP140 emulator.");
  assert.match(process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT || PROJECT_ID, /^demo-/);
  const [hostname, portString] = host.split(":");
  assert.ok(["127.0.0.1", "localhost"].includes(hostname)
    && /^\d+$/.test(portString) && Number(portString) === 8081,
  "SECURITY STOP: CP140 must use the local Firestore Emulator on port 8081.");
  env = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      host: hostname,
      port: Number(portString),
      rules: readFileSync(new URL("../firestore.rules.CANDIDATE_CP140", import.meta.url), "utf8"),
    },
  });
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await Promise.all([
      setDoc(doc(db, "users", UID.student), account(UID.student, "student")),
      setDoc(doc(db, "users", UID.other), account(UID.other, "student")),
      setDoc(doc(db, "users", UID.noConsent), account(UID.noConsent, "student")),
      setDoc(doc(db, "users", UID.admin), account(UID.admin, "admin")),
      setDoc(doc(db, "users", UID.teacher), account(UID.teacher, "teacher")),
      setDoc(doc(db, "student_consents", UID.student), {
        userId: UID.student, schemaVersion: 1, noticeVersion: "cla-student-privacy-v1",
        productAccepted: true, researchConsent: false, updatedAt: serverTimestamp(),
      }),
      setDoc(doc(db, "student_consents", UID.other), {
        userId: UID.other, schemaVersion: 1, noticeVersion: "cla-student-privacy-v1",
        productAccepted: true, researchConsent: false, updatedAt: serverTimestamp(),
      }),
    ]);
  });
});

after(async () => { await env?.cleanup(); });

test("CP140-E01 student creates one immutable record containing the linked input snapshot", async () => {
  const db = dbAs(UID.student);
  await assertSucceeds(writeRecord(db));
  const stored = await assertSucceeds(getDoc(recordRef(db, UID.student)));
  assert.equal(stored.data().inputSnapshot.snapshotId, SNAPSHOT_ID);
  assert.equal(stored.data().inputSnapshot.recordId, stored.data().recordId);
  assert.equal(stored.data().inputSnapshotHash, stored.data().inputSnapshot.snapshotHash);
  assert.equal(stored.data().researchConsent, false);
});

test("CP140-E02 incomplete or separate snapshot documents are rejected", async () => {
  const db = dbAs(UID.student);
  await assertFails(setDoc(doc(db, "users", UID.student, "noesis_input_snapshots", SNAPSHOT_ID), makeSnapshot()));
  await assertFails(setDoc(recordRef(db, UID.student), makeRecord("student", { inputSnapshot: null })));
});

test("CP140-E03 cross-UID create and reads are denied", async () => {
  const db = dbAs(UID.student);
  await assertFails(writeRecord(db, UID.other, "student"));
  await assertFails(getDoc(recordRef(dbAs(UID.other), UID.student)));
  await assertFails(getDoc(recordRef(dbAs(UID.teacher), UID.student)));
});

test("CP140-E04 evidence cannot be edited or directly deleted", async () => {
  const db = dbAs(UID.student);
  await assertSucceeds(writeRecord(db));
  const target = recordRef(db, UID.student);
  await assertFails(updateDoc(target, { "output.value": 100 }));
  await assertFails(updateDoc(target, { "inputSnapshot.inputValues": [99] }));
  await assertFails(deleteDoc(target));
});

test("CP140-E05 user erasure requires a matching receipt and deletes the record atomically", async () => {
  const db = dbAs(UID.student);
  await assertSucceeds(writeRecord(db));
  // Simulate an integrity failure from a privileged migration/tamper; owner erasure must remain possible.
  await env.withSecurityRulesDisabled(async context => {
    await updateDoc(recordRef(context.firestore(), UID.student), { "output.value": 99 });
  });
  const batch = writeBatch(db);
  batch.set(receiptRef(db, UID.student), {
    schemaVersion: 1, receiptId: RECORD_ID, recordId: RECORD_ID, snapshotId: SNAPSHOT_ID,
    recordHash: HASH_RECORD, snapshotHash: HASH_SNAPSHOT, dataScope: "student",
    reasonCode: "USER_REQUEST", createdAt: serverTimestamp(),
  });
  batch.delete(recordRef(db, UID.student));
  await assertSucceeds(batch.commit());
  const [record, receipt] = await Promise.all([
    assertSucceeds(getDoc(recordRef(db, UID.student))),
    assertSucceeds(getDoc(receiptRef(db, UID.student))),
  ]);
  assert.equal(record.exists(), false);
  assert.equal(receipt.exists(), true);
});

test("CP140-E06 a forged erasure receipt cannot authorize deletion", async () => {
  const db = dbAs(UID.student);
  await assertSucceeds(writeRecord(db));
  const batch = writeBatch(db);
  batch.set(receiptRef(db, UID.student), {
    schemaVersion: 1, receiptId: RECORD_ID, recordId: RECORD_ID, snapshotId: SNAPSHOT_ID,
    recordHash: "d".repeat(64), snapshotHash: HASH_SNAPSHOT, dataScope: "student",
    reasonCode: "USER_REQUEST", createdAt: serverTimestamp(),
  });
  batch.delete(recordRef(db, UID.student));
  await assertFails(batch.commit());
});

test("CP140-E07 research consent cannot be changed to true by the product archive", async () => {
  const db = dbAs(UID.student);
  await assertFails(writeRecord(db, UID.student, "student", { researchConsent: true }));
  await assertFails(writeRecord(db, UID.student, "student", {}, { researchConsent: true }));
});

test("CP140-E08 unconsented student cannot create a product evidence archive", async () => {
  await assertFails(writeRecord(dbAs(UID.noConsent), UID.noConsent, "student"));
});

test("CP140-E09 admin can create only own demo-scope archive", async () => {
  const db = dbAs(UID.admin);
  await assertSucceeds(writeRecord(db, UID.admin, "demo"));
  await assertFails(writeRecord(db, UID.admin, "student"));
});

test("CP140-E10 schema whitelist rejects personal identity and arbitrary notes", async () => {
  const db = dbAs(UID.student);
  await assertFails(writeRecord(db, UID.student, "student", {}, { fullName: "private" }));
  await assertFails(writeRecord(db, UID.student, "student", { studentId: UID.student }));
});

test("CP140-E11 only bounded owner list queries are allowed", async () => {
  const db = dbAs(UID.student);
  await assertSucceeds(writeRecord(db));
  await assertSucceeds(getDocs(query(collection(db, "users", UID.student, "noesis_evidence_records"), limit(20))));
  await assertFails(getDocs(collection(db, "users", UID.student, "noesis_evidence_records")));
});

test("CP140-E12 wrong hash shape and unsupported scope are denied", async () => {
  const db = dbAs(UID.student);
  await assertFails(writeRecord(db, UID.student, "student", {}, { snapshotHash: "not-a-hash" }));
  await assertFails(writeRecord(db, UID.student, "student", { dataScope: "demo" }));
});
