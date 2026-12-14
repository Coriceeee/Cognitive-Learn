/**
 * CP28 optional server-side withdrawal cleanup.
 * Dedicated Functions codebase, NOT included in default firebase.json.
 * Deploy ONLY after privacy review, Emulator testing and explicit authorization.
 */
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldPath, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { getStorage } from 'firebase-admin/storage';
import { createHash } from 'node:crypto';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import {
  USER_DATA_EXPORT_MAX_DEPTH, USER_DATA_EXPORT_MAX_DOCUMENTS,
  USER_DATA_EXPORT_PAGE_SIZE, assertUserDataExportWithinLimits,
  buildUserDataExportEnvelope, getUserDataQueryScopes, getUserDataRootPaths,
  validateStudentLifecycleActor, validateUserDataErasureRequest, validateUserDataExportRequest,
} from './src/userDataLifecycle.mjs';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { asMillis, cleanupWithdrawnStudentLinks, isProductConsentWithdrawal,
  PAGE_SIZE, verifyWithdrawnLinkCleanup } from './src/consentCleanup.mjs';
import { makeFirestoreCleanupAdapter } from './src/firestoreAdapter.mjs';

initializeApp();
const db = getFirestore();


export const claConsentWithdrawalCleanup = onDocumentWritten({
  document: 'student_consents/{uid}',
  retry: true,
  timeoutSeconds: 540,
  memory: '256MiB',
}, async event => {
  if (process.env.CLA_CONSENT_REVOCATION_ENABLED !== 'true') {
    console.log('CLA privacy cleanup disabled by deployment configuration.');
    return;
  }
  const uid = event.params.uid;
  const before = event.data?.before?.data() ?? null;
  const after = event.data?.after?.data() ?? null;
  if (!isProductConsentWithdrawal(before, after, uid)) return;
  const cutoffMs = asMillis(after?.updatedAt);
  if (cutoffMs === null) throw new Error('CP28_WITHDRAWAL_TIMESTAMP_MISSING');
  try {
    const result = await cleanupWithdrawnStudentLinks({
      uid, cutoffMs, adapter: makeFirestoreCleanupAdapter(db, FieldPath), pageSize: PAGE_SIZE,
    });
    const verification = await verifyWithdrawnLinkCleanup({
      uid, cutoffMs, adapter: makeFirestoreCleanupAdapter(db, FieldPath), pageSize: PAGE_SIZE,
    });
    // A concurrent or deferred stale link must force a retry, never a false
    // completion message. The verified result contains counts only, no PII.
    if (verification.remaining !== 0) throw new Error('CP28_REVOCATION_INCOMPLETE');
    console.log('CLA withdrawal cleanup', {
      status:'verified-at-check-time', deleted:result.deleted,
      examined:result.examined, remaining:verification.remaining,
    });
  } catch (error) {
    console.error('CLA withdrawal cleanup failed (retry pending)', {
      code: error?.code ?? error?.message ?? 'unknown',
    });
    throw error;
  }
});


function lifecycleError(error) {
  const code = error?.message ?? error?.code ?? "CP143_USER_DATA_LIFECYCLE_FAILED";
  if (code === "CP143_RECENT_AUTH_REQUIRED") return new HttpsError("failed-precondition", "RECENT_AUTH_REQUIRED");
  if (code === "CP143_ACTIVE_STUDENT_REQUIRED") return new HttpsError("permission-denied", "ACTIVE_STUDENT_REQUIRED");
  if (code === "CP143_INVALID_UID") return new HttpsError("unauthenticated", "INVALID_ACCOUNT");
  if (code === "CP143_EXPORT_DOCUMENT_LIMIT_EXCEEDED" || code === "CP143_EXPORT_SIZE_LIMIT_EXCEEDED") {
    return new HttpsError("resource-exhausted", code);
  }
  if (error instanceof HttpsError) return error;
  return new HttpsError("internal", "USER_DATA_LIFECYCLE_FAILED");
}

async function requireRecentStudent(request) {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "AUTHENTICATION_REQUIRED");
  const authorization = request.rawRequest?.headers?.authorization ?? "";
  const token = typeof authorization === "string" && authorization.startsWith("Bearer ")
    ? authorization.slice(7) : "";
  if (!token) throw new HttpsError("unauthenticated", "ID_TOKEN_REQUIRED");
  let claims;
  try {
    claims = await getAuth().verifyIdToken(token, true);
  } catch {
    throw new HttpsError("unauthenticated", "AUTH_TOKEN_INVALID_OR_REVOKED");
  }
  if (claims.uid !== uid) throw new HttpsError("permission-denied", "AUTH_UID_MISMATCH");
  const accountSnapshot = await db.doc(`users/${uid}`).get();
  try {
    validateStudentLifecycleActor({
      uid,
      account: accountSnapshot.exists ? accountSnapshot.data() : null,
      authTime: claims.auth_time,
      nowSeconds: Math.floor(Date.now() / 1000),
    });
  } catch (error) {
    throw lifecycleError(error);
  }
  return { uid, account: accountSnapshot.data() };
}

function serializeFirestoreValue(value) {
  if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
  if (Buffer.isBuffer(value)) return { encoding: "base64", data: value.toString("base64") };
  if (value && typeof value.toUint8Array === "function") {
    return { encoding: "base64", data: Buffer.from(value.toUint8Array()).toString("base64") };
  }
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(serializeFirestoreValue);
  if (value && typeof value.toDate === "function") {
    const date = value.toDate();
    return Number.isFinite(date.getTime()) ? date.toISOString() : null;
  }
  if (value && typeof value.latitude === "number" && typeof value.longitude === "number") {
    return { latitude: value.latitude, longitude: value.longitude };
  }
  if (value && typeof value.path === "string" && value.firestore) {
    return { documentPath: value.path };
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, serializeFirestoreValue(item)]));
  }
  return String(value);
}

function consumeExportDocument(state) {
  state.documentCount += 1;
  if (state.documentCount > USER_DATA_EXPORT_MAX_DOCUMENTS) {
    throw new Error("CP143_EXPORT_DOCUMENT_LIMIT_EXCEEDED");
  }
}

async function collectDocumentTree(reference, state, depth = 0) {
  if (depth > USER_DATA_EXPORT_MAX_DEPTH) throw new Error("CP143_EXPORT_NESTING_LIMIT_EXCEEDED");
  if (state.seen.has(reference.path)) return null;
  state.seen.add(reference.path);
  const [snapshot, subcollections] = await Promise.all([reference.get(), reference.listCollections()]);
  if (!snapshot.exists && subcollections.length === 0) return null;
  if (snapshot.exists) consumeExportDocument(state);
  const result = {
    path: reference.path,
    exists: snapshot.exists,
    data: snapshot.exists ? serializeFirestoreValue(snapshot.data()) : null,
    subcollections: {},
  };
  for (const subcollection of subcollections) {
    result.subcollections[subcollection.id] = await collectCollectionTree(subcollection, state, depth + 1);
  }
  return result;
}

async function collectCollectionTree(collectionReference, state, depth) {
  const documents = [];
  let cursor = null;
  while (true) {
    const remaining = USER_DATA_EXPORT_MAX_DOCUMENTS - state.documentCount;
    if (remaining <= 0) throw new Error("CP143_EXPORT_DOCUMENT_LIMIT_EXCEEDED");
    const pageSize = Math.min(USER_DATA_EXPORT_PAGE_SIZE, remaining);
    let pageQuery = collectionReference.orderBy(FieldPath.documentId()).limit(pageSize);
    if (cursor) pageQuery = pageQuery.startAfter(cursor);
    const page = await pageQuery.get();
    for (const snapshot of page.docs) {
      const item = await collectDocumentTree(snapshot.ref, state, depth);
      if (item) documents.push(item);
    }
    if (page.size < pageSize) break;
    cursor = page.docs[page.docs.length - 1];
  }
  return documents;
}

async function collectQueryScope(scope, state) {
  const documents = [];
  let cursor = null;
  while (true) {
    const remaining = USER_DATA_EXPORT_MAX_DOCUMENTS - state.documentCount;
    if (remaining <= 0) throw new Error("CP143_EXPORT_DOCUMENT_LIMIT_EXCEEDED");
    const pageSize = Math.min(USER_DATA_EXPORT_PAGE_SIZE, remaining);
    let pageQuery = db.collection(scope.collection)
      .where(scope.field, "==", scope.uid)
      .orderBy(FieldPath.documentId())
      .limit(pageSize);
    if (cursor) pageQuery = pageQuery.startAfter(cursor);
    const page = await pageQuery.get();
    for (const snapshot of page.docs) {
      const item = await collectDocumentTree(snapshot.ref, state);
      if (item) documents.push(item);
    }
    if (page.size < pageSize) break;
    cursor = page.docs[page.docs.length - 1];
  }
  return documents;
}

async function buildStudentExport(uid) {
  const state = { documentCount: 0, seen: new Set() };
  const documents = [];
  for (const path of getUserDataRootPaths(uid)) {
    const item = await collectDocumentTree(db.doc(path), state);
    if (item) documents.push({ kind: "account-root", ...item });
  }
  for (const scope of getUserDataQueryScopes(uid)) {
    const items = await collectQueryScope(scope, state);
    if (items.length) documents.push({
      kind: "query-scope",
      collection: scope.collection,
      field: scope.field,
      documents: items,
    });
  }
  const storageStatus = process.env.CLA_STORAGE_BUCKET
    ? "CONFIGURED_BINARY_NOT_INCLUDED"
    : "NOT_CONFIGURED";
  const authUser = await getAuth().getUser(uid);
  const authentication = {
    email: authUser.email ?? null,
    emailVerified: authUser.emailVerified,
    displayName: authUser.displayName ?? null,
    photoURL: authUser.photoURL ?? null,
    phoneNumber: authUser.phoneNumber ?? null,
    disabled: authUser.disabled,
    metadata: {
      creationTime: authUser.metadata.creationTime ?? null,
      lastSignInTime: authUser.metadata.lastSignInTime ?? null,
    },
    providers: authUser.providerData.map(provider => ({
      providerId: provider.providerId,
      uid: provider.uid,
      email: provider.email ?? null,
      displayName: provider.displayName ?? null,
      photoURL: provider.photoURL ?? null,
      phoneNumber: provider.phoneNumber ?? null,
    })),
  };
  const envelope = buildUserDataExportEnvelope({
    uid,
    exportedAt: new Date().toISOString(),
    documents,
    documentCount: state.documentCount,
    storageStatus,
    authentication,
  });
  const json = JSON.stringify(envelope, null, 2);
  const byteLength = Buffer.byteLength(json, "utf8");
  assertUserDataExportWithinLimits({ documentCount: state.documentCount, byteLength });
  return {
    filename: `cognitive-learn-data-${new Date().toISOString().slice(0, 10)}.json`,
    mimeType: "application/json",
    exportedAt: envelope.exportedAt,
    documentCount: state.documentCount,
    byteLength,
    sha256: createHash("sha256").update(json, "utf8").digest("hex"),
    json,
    storageStatus,
  };
}

async function deleteQueryScope(scope) {
  let cursor = null;
  let deleted = 0;
  while (true) {
    let pageQuery = db.collection(scope.collection)
      .where(scope.field, "==", scope.uid)
      .orderBy(FieldPath.documentId())
      .limit(USER_DATA_EXPORT_PAGE_SIZE);
    if (cursor) pageQuery = pageQuery.startAfter(cursor);
    const page = await pageQuery.get();
    if (page.empty) break;
    for (const snapshot of page.docs) {
      deleted += await db.recursiveDelete(snapshot.ref);
    }
    if (page.size < USER_DATA_EXPORT_PAGE_SIZE) break;
    cursor = page.docs[page.docs.length - 1];
  }
  return deleted;
}

async function deleteStudentStorageObjects(uid) {
  const bucketName = process.env.CLA_STORAGE_BUCKET?.trim();
  if (!bucketName) return "NOT_CONFIGURED";
  const bucket = getStorage().bucket(bucketName);
  await bucket.deleteFiles({ prefix: `users/${uid}/` });
  return "DELETED";
}

/** Server-confirmed JSON export; disabled until the dedicated privacy codebase is explicitly enabled. */
export const claExportStudentData = onCall({
  region: "asia-southeast1",
  timeoutSeconds: 300,
  memory: "512MiB",
  maxInstances: 2,
}, async request => {
  if (process.env.CLA_USER_DATA_EXPORT_ENABLED !== "true") {
    throw new HttpsError("failed-precondition", "USER_DATA_EXPORT_DISABLED");
  }
  try {
    const { uid } = await requireRecentStudent(request);
    validateUserDataExportRequest(request.data);
    return await buildStudentExport(uid);
  } catch (error) {
    if (error instanceof HttpsError) throw error;
    throw lifecycleError(error);
  }
});

/** Irreversible account erasure; requires fresh auth and a separate typed confirmation. */
export const claDeleteStudentAccount = onCall({
  region: "asia-southeast1",
  timeoutSeconds: 540,
  memory: "512MiB",
  maxInstances: 1,
}, async request => {
  if (process.env.CLA_ACCOUNT_ERASURE_ENABLED !== "true") {
    throw new HttpsError("failed-precondition", "ACCOUNT_ERASURE_DISABLED");
  }
  let command;
  try {
    command = validateUserDataErasureRequest(request.data);
  } catch {
    throw new HttpsError("invalid-argument", "INVALID_ERASURE_REQUEST");
  }
  const { uid, account } = await requireRecentStudent(request);
  const lockRef = db.doc(`privacy_deletion_requests/${uid}`);
  const auditRef = db.doc(`privacy_deletion_audit/${command.requestId}`);
  const userRef = db.doc(`users/${uid}`);
  let authDeleted = false;
  let lockAcquired = false;
  let userRootDeletionStarted = false;
  let originalUserData = account;
  let deletedDocumentCount = 0;
  let storageStatus = "NOT_CONFIGURED";
  try {
    await db.runTransaction(async transaction => {
      const [lockSnapshot, auditSnapshot] = await Promise.all([
        transaction.get(lockRef), transaction.get(auditRef),
      ]);
      const lockData = lockSnapshot.exists ? lockSnapshot.data() : null;
      const lockUpdatedAt = lockData?.updatedAt?.toMillis?.() ?? 0;
      const staleRunningRequest = lockData?.status === "RUNNING"
        && lockUpdatedAt > 0 && Date.now() - lockUpdatedAt > 15 * 60 * 1000;
      if (lockData && lockData.requestId !== command.requestId
        && !["RETRYABLE", "AUTH_DELETE_RETRY"].includes(lockData.status)
        && !staleRunningRequest) {
        throw new HttpsError("already-exists", "ANOTHER_ERASURE_REQUEST_IS_PENDING");
      }
      transaction.set(lockRef, {
        schemaVersion: 1, requestId: command.requestId,
        status: "RUNNING", updatedAt: FieldValue.serverTimestamp(),
      }, { merge: true });
      if (!auditSnapshot.exists) transaction.create(auditRef, {
        schemaVersion: 1, requestId: command.requestId,
        scopeVersion: "cp143-user-data-v1", status: "IN_PROGRESS",
        requestedAt: FieldValue.serverTimestamp(),
      });
    });
    lockAcquired = true;

    const userSnapshot = await userRef.get();
    if (!userSnapshot.exists) throw new HttpsError("failed-precondition", "USER_ROOT_MISSING");
    originalUserData = userSnapshot.data();
    const rootPaths = getUserDataRootPaths(uid).filter(path => path !== `users/${uid}`);
    for (const path of rootPaths) {
      deletedDocumentCount += await db.recursiveDelete(db.doc(path));
    }
    for (const scope of getUserDataQueryScopes(uid)) {
      deletedDocumentCount += await deleteQueryScope(scope);
    }
    storageStatus = await deleteStudentStorageObjects(uid);
    userRootDeletionStarted = true;
    deletedDocumentCount += await db.recursiveDelete(userRef);
    await getAuth().deleteUser(uid);
    authDeleted = true;

    try {
      await auditRef.set({
        status: "COMPLETED",
        completedAt: FieldValue.serverTimestamp(),
        deletedDocumentCount,
        storageStatus,
      }, { merge: true });
      await lockRef.delete();
    } catch (auditError) {
      console.error("CP143 deletion completed; audit cleanup requires reconciliation", {
        requestId: command.requestId,
        code: auditError?.code ?? "unknown",
      });
    }
    return {
      status: "DELETED",
      requestId: command.requestId,
      deletedDocumentCount,
      storageStatus,
    };
  } catch (error) {
    if (!authDeleted && lockAcquired) {
      if (userRootDeletionStarted && originalUserData) {
        try {
          // Restore only the minimal account root so the authenticated owner can retry.
          // Other records already deleted remain erased; this is a retryable partial state.
          await userRef.set(originalUserData);
        } catch (restoreError) {
          console.error("CP143 account root restoration failed", {
            requestId: command.requestId,
            code: restoreError?.code ?? "unknown",
          });
        }
      }
      await Promise.allSettled([
        lockRef.set({
          schemaVersion: 1, requestId: command.requestId,
          status: "RETRYABLE", updatedAt: FieldValue.serverTimestamp(),
          lastErrorCode: error?.code ?? "CP143_ERASURE_RETRYABLE",
        }, { merge: true }),
        auditRef.set({
          status: "RETRYABLE", updatedAt: FieldValue.serverTimestamp(),
          lastErrorCode: error?.code ?? "CP143_ERASURE_RETRYABLE",
        }, { merge: true }),
      ]);
    }
    if (error instanceof HttpsError) throw error;
    throw lifecycleError(error);
  }
});
