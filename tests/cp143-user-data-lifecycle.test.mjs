import { test } from "node:test";
import assert from "node:assert/strict";
import {
  USER_DATA_ROOT_COLLECTIONS,
  USER_DATA_QUERY_SCOPES,
  USER_DATA_EXPORT_MAX_DOCUMENTS,
  USER_DATA_EXPORT_MAX_BYTES,
  assertUserDataExportWithinLimits,
  buildUserDataExportEnvelope,
  getUserDataQueryScopes,
  getUserDataRootPaths,
  validateStudentLifecycleActor,
  validateUserDataErasureRequest,
  validateUserDataExportRequest,
} from "../functions-privacy/src/userDataLifecycle.mjs";

const uid = "student_001";
const requestId = "00000000-0000-4000-8000-000000000001";

test("CP143 lifecycle root inventory covers every durable user-owned Firestore domain", () => {
  for (const name of [
    "student_consents", "users", "learning_profiles", "student_transcripts",
    "atlas_workspaces", "atlas_aspiration_drafts", "orion_drafts", "pulse_drafts",
    "haven_drafts", "exam_calendars", "student_preferences", "advisor_conversations",
    "daily_companion", "learning_journeys", "pipeline_evidence",
    "companion_push_devices", "companion_push_delivery", "module_drafts", "user_files",
  ]) assert.ok(USER_DATA_ROOT_COLLECTIONS.includes(name), name);
  assert.deepEqual(getUserDataRootPaths(uid).slice(-1), [`users/${uid}`]);
  assert.ok(getUserDataRootPaths(uid).every(path => path.endsWith(`/${uid}`)));
});

test("CP143 lifecycle query inventory includes both sides of shared records and targeted audit records", () => {
  const scopes = getUserDataQueryScopes(uid);
  assert.deepEqual(scopes, USER_DATA_QUERY_SCOPES.map(scope => ({ ...scope, uid })));
  assert.ok(scopes.some(scope => scope.collection === "student_links" && scope.field === "studentId"));
  assert.ok(scopes.some(scope => scope.collection === "student_links" && scope.field === "viewerId"));
  assert.ok(scopes.some(scope => scope.collection === "student_shared_reports" && scope.field === "studentId"));
  assert.ok(scopes.some(scope => scope.collection === "student_shared_reports" && scope.field === "viewerId"));
  assert.ok(scopes.some(scope => scope.collection === "admin_account_audit" && scope.field === "targetUid"));
});

test("CP143 export request is versioned, exact and rejects unknown fields", () => {
  assert.deepEqual(validateUserDataExportRequest({ schemaVersion: 1 }), { schemaVersion: 1 });
  assert.throws(() => validateUserDataExportRequest({ schemaVersion: 1, uid }), /INVALID_EXPORT_REQUEST/);
  assert.throws(() => validateUserDataExportRequest({ schemaVersion: 2 }), /INVALID_EXPORT_REQUEST/);
  assert.throws(() => validateUserDataExportRequest(null), /INVALID_EXPORT_REQUEST/);
});

test("CP143 erasure request requires a UUID and an explicit typed confirmation token", () => {
  assert.deepEqual(validateUserDataErasureRequest({
    schemaVersion: 1, requestId, confirmation: "DELETE_MY_CLA_ACCOUNT",
  }), { schemaVersion: 1, requestId, confirmation: "DELETE_MY_CLA_ACCOUNT" });
  assert.throws(() => validateUserDataErasureRequest({
    schemaVersion: 1, requestId, confirmation: "delete",
  }), /INVALID_ERASURE_REQUEST/);
  assert.throws(() => validateUserDataErasureRequest({
    schemaVersion: 1, requestId: "not-a-uuid", confirmation: "DELETE_MY_CLA_ACCOUNT",
  }), /INVALID_ERASURE_REQUEST/);
  assert.throws(() => validateUserDataErasureRequest({
    schemaVersion: 1, requestId, confirmation: "DELETE_MY_CLA_ACCOUNT", uid,
  }), /INVALID_ERASURE_REQUEST/);
});

test("CP143 lifecycle operations require a recently authenticated active Student", () => {
  assert.deepEqual(validateStudentLifecycleActor({
    uid, account: { role: "student", active: true }, authTime: 1000, nowSeconds: 1200,
  }), { uid, role: "student", active: true });
  assert.throws(() => validateStudentLifecycleActor({
    uid, account: { role: "admin", active: true }, authTime: 1000, nowSeconds: 1200,
  }), /ACTIVE_STUDENT_REQUIRED/);
  assert.throws(() => validateStudentLifecycleActor({
    uid, account: { role: "student", active: false }, authTime: 1000, nowSeconds: 1200,
  }), /ACTIVE_STUDENT_REQUIRED/);
  assert.throws(() => validateStudentLifecycleActor({
    uid, account: { role: "student", active: true }, authTime: 1000, nowSeconds: 1401,
  }), /RECENT_AUTH_REQUIRED/);
});

test("CP143 export envelope identifies its server source and states file-copy limitations", () => {
  const envelope = buildUserDataExportEnvelope({
    uid, exportedAt: "2026-12-14T08:30:00.000Z",
    documents: [{ path: `learning_profiles/${uid}`, data: { userId: uid } }],
    documentCount: 1,
    authentication: { email: "student@example.test", emailVerified: true, providers: [] },
  });
  assert.equal(envelope.source, "Firestore server snapshot");
  assert.deepEqual(envelope.authentication, { email: "student@example.test", emailVerified: true, providers: [] });
  assert.equal(envelope.userId, uid);
  assert.equal(envelope.documentCount, 1);
  assert.equal(envelope.storage.binaryFilesIncluded, false);
  assert.ok(envelope.limitations.some(item => item.includes("ngoại tuyến")));
});

test("CP143 export limits are bounded and fail closed", () => {
  assert.equal(assertUserDataExportWithinLimits({ documentCount: 10, byteLength: 1000 }), true);
  assert.throws(() => assertUserDataExportWithinLimits({
    documentCount: USER_DATA_EXPORT_MAX_DOCUMENTS + 1, byteLength: 10,
  }), /DOCUMENT_LIMIT_EXCEEDED/);
  assert.throws(() => assertUserDataExportWithinLimits({
    documentCount: 10, byteLength: USER_DATA_EXPORT_MAX_BYTES + 1,
  }), /SIZE_LIMIT_EXCEEDED/);
});
