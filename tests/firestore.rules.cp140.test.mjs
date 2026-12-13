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
let env;

const account = (uid, role) => ({
  email: uid + "@example.test", role, active: true, fullName: "Test Account",
  createdAt: "2026-12-13T00:00:00.000Z",
});
const dbAs = uid => env.authenticatedContext(uid, { email: uid + "@example.test" }).firestore();
const ref = (db, uid, collectionName, id) => doc(db, "users", uid, collectionName, id);

function makeSnapshot(scope = "student", overrides = {}) {
  const index = (value, status, inputKeys = []) => ({
    value, status, inputKeys, sourceVerification: "NOT_INDEPENDENTLY_VERIFIED",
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
    inputValues: {
      planCompletionRate: 75, motivationLevel: 60, learningStrategy: 65,
      SCI: 75, MAS: 60, CSL: 65, goalSwitchFrequency: 1,
      previousPlanCompletionRate: 60, taskAbandonmentRate: 20, contextSwitchRate: 30,
    },
    indices: {
      SCI: index(75, "OBSERVED_INPUT", ["planCompletionRate"]),
      MAS: index(60, "OBSERVED_INPUT", ["motivationLevel"]),
      CSL: index(65, "OBSERVED_INPUT", ["learningStrategy"]),
      CRI: index(68, "DERIVED", ["SCI", "MAS", "CSL"]),
      GVI: index(20, "DERIVED", ["goalSwitchFrequency"]),
      BDI: index(15, "DERIVED", ["planCompletionRate", "previousPlanCompletionRate"]),
      FRI: index(24, "DERIVED", ["taskAbandonmentRate", "contextSwitchRate"]),
    },
    hashAlgorithm: "SHA-256",
    snapshotHash: HASH_SNAPSHOT,
    createdAt: serverTimestamp(),
    ...overrides,
  };
}

function makeRecord(scope = "student", overrides = {}) {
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
    ...overrides,
  };
}

async function writePair(db, uid = UID.student, scope = "student", snapshotOverrides = {}, recordOverrides = {}) {
  const batch = writeBatch(db);
  batch.set(ref(db, uid, "noesis_input_snapshots", SNAPSHOT_ID), makeSnapshot(scope, snapshotOverrides));
  batch.set(ref(db, uid, "noesis_evidence_records", RECORD_ID), makeRecord(scope, recordOverrides));
  await batch.commit();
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

test("CP140-E01 student creates the linked input snapshot and evidence record atomically", async () => {
  const db = dbAs(UID.student);
  await assertSucceeds(writePair(db));
  const record = await assertSucceeds(getDoc(ref(db, UID.student, "noesis_evidence_records", RECORD_ID)));
  const snapshot = await assertSucceeds(getDoc(ref(db, UID.student, "noesis_input_snapshots", SNAPSHOT_ID)));
  assert.equal(record.data().inputSnapshotId, snapshot.data().snapshotId);
  assert.equal(record.data().inputSnapshotHash, snapshot.data().snapshotHash);
  assert.equal(record.data().researchConsent, false);
});

test("CP140-E02 snapshot-only and record-only writes are rejected", async () => {
  const db = dbAs(UID.student);
  await assertFails(setDoc(ref(db, UID.student, "noesis_input_snapshots", SNAPSHOT_ID), makeSnapshot()));
  await assertFails(setDoc(ref(db, UID.student, "noesis_evidence_records", RECORD_ID), makeRecord()));
});

test("CP140-E03 cross-UID create and reads are denied", async () => {
  const db = dbAs(UID.student);
  await assertFails(writePair(db, UID.other, "student"));
  await assertFails(getDoc(ref(dbAs(UID.other), UID.student, "noesis_evidence_records", RECORD_ID)));
  await assertFails(getDoc(ref(dbAs(UID.teacher), UID.student, "noesis_input_snapshots", SNAPSHOT_ID)));
});

test("CP140-E04 existing evidence and snapshot cannot be edited or directly deleted", async () => {
  const db = dbAs(UID.student);
  await assertSucceeds(writePair(db));
  const recordRef = ref(db, UID.student, "noesis_evidence_records", RECORD_ID);
  const snapshotRef = ref(db, UID.student, "noesis_input_snapshots", SNAPSHOT_ID);
  await assertFails(updateDoc(recordRef, { "output.value": 100 }));
  await assertFails(updateDoc(snapshotRef, { "inputValues.planCompletionRate": 99 }));
  await assertFails(deleteDoc(recordRef));
  await assertFails(deleteDoc(snapshotRef));
});

test("CP140-E05 user erasure requires a matching receipt and deletes both documents atomically", async () => {
  const db = dbAs(UID.student);
  await assertSucceeds(writePair(db));
  const receiptRef = ref(db, UID.student, "noesis_evidence_erasure_receipts", RECORD_ID);
  const batch = writeBatch(db);
  batch.set(receiptRef, {
    schemaVersion: 1, receiptId: RECORD_ID, recordId: RECORD_ID, snapshotId: SNAPSHOT_ID,
    recordHash: HASH_RECORD, snapshotHash: HASH_SNAPSHOT, dataScope: "student",
    reasonCode: "USER_REQUEST", createdAt: serverTimestamp(),
  });
  batch.delete(ref(db, UID.student, "noesis_evidence_records", RECORD_ID));
  batch.delete(ref(db, UID.student, "noesis_input_snapshots", SNAPSHOT_ID));
  await assertSucceeds(batch.commit());
  const [record, snapshot, receipt] = await Promise.all([
    assertSucceeds(getDoc(ref(db, UID.student, "noesis_evidence_records", RECORD_ID))),
    assertSucceeds(getDoc(ref(db, UID.student, "noesis_input_snapshots", SNAPSHOT_ID))),
    assertSucceeds(getDoc(receiptRef)),
  ]);
  assert.equal(record.exists(), false);
  assert.equal(snapshot.exists(), false);
  assert.equal(receipt.exists(), true);
});

test("CP140-E06 a forged erasure receipt cannot authorize deletion", async () => {
  const db = dbAs(UID.student);
  await assertSucceeds(writePair(db));
  const batch = writeBatch(db);
  batch.set(ref(db, UID.student, "noesis_evidence_erasure_receipts", RECORD_ID), {
    schemaVersion: 1, receiptId: RECORD_ID, recordId: RECORD_ID, snapshotId: SNAPSHOT_ID,
    recordHash: "d".repeat(64), snapshotHash: HASH_SNAPSHOT, dataScope: "student",
    reasonCode: "USER_REQUEST", createdAt: serverTimestamp(),
  });
  batch.delete(ref(db, UID.student, "noesis_evidence_records", RECORD_ID));
  batch.delete(ref(db, UID.student, "noesis_input_snapshots", SNAPSHOT_ID));
  await assertFails(batch.commit());
});

test("CP140-E07 research consent cannot be changed to true by the product archive", async () => {
  const db = dbAs(UID.student);
  await assertFails(writePair(db, UID.student, "student", { researchConsent: true }, {}));
  await assertFails(writePair(db, UID.student, "student", {}, { researchConsent: true }));
});

test("CP140-E08 unconsented student cannot create a product evidence archive", async () => {
  await assertFails(writePair(dbAs(UID.noConsent), UID.noConsent, "student"));
});

test("CP140-E09 admin can create only own demo-scope archive", async () => {
  const db = dbAs(UID.admin);
  await assertSucceeds(writePair(db, UID.admin, "demo"));
  await assertFails(writePair(db, UID.admin, "student"));
});

test("CP140-E10 schema whitelist rejects personal identity and arbitrary notes", async () => {
  const db = dbAs(UID.student);
  await assertFails(writePair(db, UID.student, "student", { fullName: "private" }, {}));
  await assertFails(writePair(db, UID.student, "student", {}, { studentId: UID.student }));
});

test("CP140-E11 only bounded owner list queries are allowed", async () => {
  const db = dbAs(UID.student);
  await assertSucceeds(writePair(db));
  await assertSucceeds(getDocs(query(collection(db, "users", UID.student, "noesis_evidence_records"), limit(20))));
  await assertFails(getDocs(collection(db, "users", UID.student, "noesis_evidence_records")));
});

test("CP140-E12 wrong hash shape and unsupported scope are denied", async () => {
  const db = dbAs(UID.student);
  await assertFails(writePair(db, UID.student, "student", { snapshotHash: "not-a-hash" }, {}));
  await assertFails(writePair(db, UID.student, "student", {}, { dataScope: "demo" }));
});
