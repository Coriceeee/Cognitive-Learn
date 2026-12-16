/**
 * CP143 — bounded, owner-scoped user-data lifecycle policy.
 * This module is pure: Firebase adapters and privileged side effects live in index.mjs.
 */
export const USER_DATA_SCHEMA_VERSION = 1;
export const USER_DATA_EXPORT_MAX_DOCUMENTS = 2500;
export const USER_DATA_EXPORT_MAX_BYTES = 4 * 1024 * 1024;
export const USER_DATA_EXPORT_PAGE_SIZE = 100;
export const USER_DATA_EXPORT_MAX_DEPTH = 8;
export const USER_DATA_SCOPE_VERSION = "cp143-user-data-v1";

export const USER_DATA_ROOT_COLLECTIONS = Object.freeze([
  "student_consents",
  "learning_profiles",
  "student_transcripts",
  "atlas_workspaces",
  "career_exploration_profiles",
  "atlas_aspiration_drafts",
  "orion_drafts",
  "pulse_drafts",
  "haven_drafts",
  "exam_calendars",
  "student_preferences",
  "advisor_conversations",
  "daily_companion",
  "learning_journeys",
  "pipeline_evidence",
  "companion_push_devices",
  "companion_push_delivery",
  "module_drafts",
  "user_files",
  "users",
]);

export const USER_DATA_QUERY_SCOPES = Object.freeze([
  Object.freeze({ collection: "student_links", field: "studentId" }),
  Object.freeze({ collection: "student_links", field: "viewerId" }),
  Object.freeze({ collection: "student_shared_reports", field: "studentId" }),
  Object.freeze({ collection: "student_shared_reports", field: "viewerId" }),
  Object.freeze({ collection: "admin_account_audit", field: "targetUid" }),
]);

const UID = /^[A-Za-z0-9_-]{6,128}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EXPORT_KEYS = new Set(["schemaVersion"]);
const ERASURE_KEYS = new Set(["schemaVersion", "requestId", "confirmation"]);

function isPlainObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

export function validateUserDataExportRequest(value) {
  if (!isPlainObject(value) || value.schemaVersion !== USER_DATA_SCHEMA_VERSION
    || Object.keys(value).some(key => !EXPORT_KEYS.has(key))) {
    throw new Error("CP143_INVALID_EXPORT_REQUEST");
  }
  return Object.freeze({ schemaVersion: USER_DATA_SCHEMA_VERSION });
}

export function validateUserDataErasureRequest(value) {
  if (!isPlainObject(value) || value.schemaVersion !== USER_DATA_SCHEMA_VERSION
    || Object.keys(value).some(key => !ERASURE_KEYS.has(key))
    || !UUID.test(value.requestId ?? "")
    || value.confirmation !== "DELETE_MY_CLA_ACCOUNT") {
    throw new Error("CP143_INVALID_ERASURE_REQUEST");
  }
  return Object.freeze({
    schemaVersion: USER_DATA_SCHEMA_VERSION,
    requestId: value.requestId,
    confirmation: value.confirmation,
  });
}

export function validateStudentLifecycleActor({ uid, account, authTime, nowSeconds }) {
  if (typeof uid !== "string" || !UID.test(uid)) throw new Error("CP143_INVALID_UID");
  if (!Number.isSafeInteger(authTime) || !Number.isSafeInteger(nowSeconds)
    || authTime > nowSeconds + 30 || nowSeconds - authTime > 300) {
    throw new Error("CP143_RECENT_AUTH_REQUIRED");
  }
  if (!account || account.active !== true || account.role !== "student") {
    throw new Error("CP143_ACTIVE_STUDENT_REQUIRED");
  }
  return Object.freeze({ uid, role: "student", active: true });
}

export function getUserDataRootPaths(uid) {
  if (typeof uid !== "string" || !UID.test(uid)) throw new Error("CP143_INVALID_UID");
  return USER_DATA_ROOT_COLLECTIONS.map(collection => `${collection}/${uid}`);
}

export function getUserDataQueryScopes(uid) {
  if (typeof uid !== "string" || !UID.test(uid)) throw new Error("CP143_INVALID_UID");
  return USER_DATA_QUERY_SCOPES.map(scope => Object.freeze({ ...scope, uid }));
}

export function assertUserDataExportWithinLimits({ documentCount, byteLength }) {
  if (!Number.isSafeInteger(documentCount) || documentCount < 0
    || documentCount > USER_DATA_EXPORT_MAX_DOCUMENTS) {
    throw new Error("CP143_EXPORT_DOCUMENT_LIMIT_EXCEEDED");
  }
  if (!Number.isSafeInteger(byteLength) || byteLength < 0
    || byteLength > USER_DATA_EXPORT_MAX_BYTES) {
    throw new Error("CP143_EXPORT_SIZE_LIMIT_EXCEEDED");
  }
  return true;
}

export function buildUserDataExportEnvelope({ uid, exportedAt, documents, documentCount, storageStatus = "NOT_CONFIGURED", authentication = null }) {
  if (typeof uid !== "string" || !UID.test(uid)
    || typeof exportedAt !== "string" || !Number.isFinite(Date.parse(exportedAt))
    || !Array.isArray(documents) || !Number.isSafeInteger(documentCount) || documentCount < 0) {
    throw new Error("CP143_INVALID_EXPORT_ENVELOPE");
  }
  return {
    schemaVersion: USER_DATA_SCHEMA_VERSION,
    scopeVersion: USER_DATA_SCOPE_VERSION,
    product: "Cognitive Learn AI",
    source: "Firestore server snapshot",
    exportedAt,
    userId: uid,
    documentCount,
    authentication,
    storage: {
      status: storageStatus,
      binaryFilesIncluded: false,
      note: "Bản xuất JSON bao gồm dữ liệu Firestore; tệp nhị phân không được nhúng trong tệp này.",
    },
    limitations: [
      "Dữ liệu đang nằm trong bản sao ngoại tuyến của trình duyệt hoặc thiết bị khác không được xóa bởi bản xuất này.",
      "Tệp nhị phân trong Firebase Storage không được nhúng vào JSON.",
    ],
    documents,
  };
}
