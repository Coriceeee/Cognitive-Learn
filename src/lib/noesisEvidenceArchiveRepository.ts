import {
  collection, doc, getDocFromServer, getDocsFromServer,
  limit, orderBy, query, serverTimestamp, writeBatch,
} from "firebase/firestore";
import { auth, db } from "./firebase";
import { readProductConsent } from "./studentConsentPolicy";
import {
  verifyNoesisImmutableEvidenceBundle,
  type NoesisArchiveDataScope,
  type NoesisArchiveIntegrity,
  type NoesisImmutableEvidenceBundle,
  type NoesisImmutableEvidenceRecord,
  type NoesisImmutableInputSnapshot,
} from "./noesisEvidenceArchive";

const ARCHIVE_RELEASE_APPROVED = false as const;
/** Both the source-level release approval and environment opt-in are required. */
export const NOESIS_EVIDENCE_ARCHIVE_ENABLED =
  ARCHIVE_RELEASE_APPROVED && import.meta.env.VITE_CLA_NOESIS_EVIDENCE_ARCHIVE_ENABLED === "true";

export type NoesisArchiveEntry = {
  record: NoesisImmutableEvidenceRecord;
  snapshot: NoesisImmutableInputSnapshot | null;
  createdAt: string | null;
  integrity: NoesisArchiveIntegrity;
};
export type NoesisArchiveSaveResult =
  | { status: "VERIFIED"; recordId: string; createdAt: string | null }
  | { status: "ACKNOWLEDGED_UNVERIFIED"; recordId: string };
export type NoesisArchiveEraseResult =
  | { status: "ERASED_AND_VERIFIED"; receiptId: string }
  | { status: "ERASURE_ACKNOWLEDGED_UNVERIFIED"; receiptId: string };

function requireArchiveEnabled(): void {
  if (!NOESIS_EVIDENCE_ARCHIVE_ENABLED) throw new Error("NOESIS_ARCHIVE_RELEASE_GATE_CLOSED");
}

function currentUid(expectedUid: string): void {
  if (!auth.currentUser?.uid || auth.currentUser.uid !== expectedUid) {
    throw new Error("NOESIS_ARCHIVE_OWNER_MISMATCH");
  }
}

async function assertOwnerScope(uid: string, scope: NoesisArchiveDataScope, requireProductConsent: boolean): Promise<void> {
  currentUid(uid);
  const userSnapshot = await getDocFromServer(doc(db, "users", uid));
  const user = userSnapshot.data();
  if (!userSnapshot.exists() || user?.active !== true) throw new Error("NOESIS_ARCHIVE_ACCOUNT_INACTIVE");
  if (scope === "student") {
    if (user.role !== "student") throw new Error("NOESIS_ARCHIVE_ROLE_SCOPE_MISMATCH");
    if (requireProductConsent) {
      const consentSnapshot = await getDocFromServer(doc(db, "student_consents", uid));
      if (readProductConsent(consentSnapshot.data() ?? null, uid) !== "accepted") {
        throw new Error("NOESIS_ARCHIVE_PRODUCT_CONSENT_REQUIRED");
      }
    }
    return;
  }
  if (scope === "demo" && user.role === "admin") return;
  throw new Error("NOESIS_ARCHIVE_ROLE_SCOPE_MISMATCH");
}

function timestampIso(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as { toDate?: () => Date; seconds?: number; nanoseconds?: number };
  try {
    const date = typeof candidate.toDate === "function"
      ? candidate.toDate()
      : typeof candidate.seconds === "number"
        ? new Date(candidate.seconds * 1000 + Math.floor((candidate.nanoseconds ?? 0) / 1e6))
        : null;
    return date && Number.isFinite(date.getTime()) ? date.toISOString() : null;
  } catch {
    return null;
  }
}

function withoutServerTimestamp(data: Record<string, unknown>): Record<string, unknown> {
  const copy = { ...data };
  delete copy.createdAt;
  return copy;
}

function readBundle(snapshotData: unknown, recordData: unknown): NoesisImmutableEvidenceBundle | null {
  if (!snapshotData || typeof snapshotData !== "object" || Array.isArray(snapshotData)
    || !recordData || typeof recordData !== "object" || Array.isArray(recordData)) return null;
  const snapshot = withoutServerTimestamp(snapshotData as Record<string, unknown>);
  const record = withoutServerTimestamp(recordData as Record<string, unknown>);
  return {
    snapshot: snapshot as unknown as NoesisImmutableInputSnapshot,
    record: record as unknown as NoesisImmutableEvidenceRecord,
  };
}

export async function saveNoesisImmutableEvidence(
  uid: string,
  scope: NoesisArchiveDataScope,
  bundle: NoesisImmutableEvidenceBundle,
): Promise<NoesisArchiveSaveResult> {
  requireArchiveEnabled();
  await assertOwnerScope(uid, scope, true);
  if (bundle.record.dataScope !== scope || bundle.snapshot.dataScope !== scope) {
    throw new Error("NOESIS_ARCHIVE_DATA_SCOPE_MISMATCH");
  }
  const integrity = await verifyNoesisImmutableEvidenceBundle(bundle);
  if (!integrity.valid) throw new Error("NOESIS_ARCHIVE_BUNDLE_INVALID");

  const snapshotRef = doc(db, "users", uid, "noesis_input_snapshots", bundle.snapshot.snapshotId);
  const recordRef = doc(db, "users", uid, "noesis_evidence_records", bundle.record.recordId);
  const batch = writeBatch(db);
  batch.set(snapshotRef, { ...bundle.snapshot, createdAt: serverTimestamp() });
  batch.set(recordRef, { ...bundle.record, createdAt: serverTimestamp() });
  await batch.commit();

  try {
    const [storedSnapshot, storedRecord] = await Promise.all([
      getDocFromServer(snapshotRef),
      getDocFromServer(recordRef),
    ]);
    if (!storedSnapshot.exists() || !storedRecord.exists()) {
      return { status: "ACKNOWLEDGED_UNVERIFIED", recordId: bundle.record.recordId };
    }
    const storedBundle = readBundle(storedSnapshot.data(), storedRecord.data());
    if (!storedBundle) return { status: "ACKNOWLEDGED_UNVERIFIED", recordId: bundle.record.recordId };
    const storedIntegrity = await verifyNoesisImmutableEvidenceBundle(storedBundle);
    if (!storedIntegrity.valid
      || storedRecord.data().inputSnapshotId !== storedSnapshot.data().snapshotId
      || storedRecord.data().inputSnapshotHash !== storedSnapshot.data().snapshotHash) {
      return { status: "ACKNOWLEDGED_UNVERIFIED", recordId: bundle.record.recordId };
    }
    return {
      status: "VERIFIED",
      recordId: bundle.record.recordId,
      createdAt: timestampIso(storedRecord.data().createdAt),
    };
  } catch {
    // The write was acknowledged. Do not retry blindly and create a second record.
    return { status: "ACKNOWLEDGED_UNVERIFIED", recordId: bundle.record.recordId };
  }
}

export async function listNoesisImmutableEvidence(
  uid: string,
  scope: NoesisArchiveDataScope,
): Promise<NoesisArchiveEntry[]> {
  requireArchiveEnabled();
  await assertOwnerScope(uid, scope, false);
  const recordsQuery = query(
    collection(db, "users", uid, "noesis_evidence_records"),
    orderBy("createdAt", "desc"),
    limit(20),
  );
  const records = await getDocsFromServer(recordsQuery);
  const entries: NoesisArchiveEntry[] = [];
  for (const recordDocument of records.docs) {
    const rawRecord = recordDocument.data();
    const record = withoutServerTimestamp(rawRecord) as unknown as NoesisImmutableEvidenceRecord;
    const createdAt = timestampIso(rawRecord.createdAt);
    let snapshot: NoesisImmutableInputSnapshot | null = null;
    let integrity: NoesisArchiveIntegrity = { valid: false, failures: ["SNAPSHOT_NOT_FOUND"] };
    if (record.recordId !== recordDocument.id) {
      integrity = { valid: false, failures: ["RECORD_DOCUMENT_ID_MISMATCH"] };
    } else if (typeof record.inputSnapshotId === "string" && /^[0-9a-f-]{36}$/.test(record.inputSnapshotId)) {
      const snapshotDocument = await getDocFromServer(
        doc(db, "users", uid, "noesis_input_snapshots", record.inputSnapshotId),
      );
      if (snapshotDocument.exists()) {
        const rawSnapshot = snapshotDocument.data();
        snapshot = withoutServerTimestamp(rawSnapshot) as unknown as NoesisImmutableInputSnapshot;
        const bundle = readBundle(rawSnapshot, rawRecord);
        if (snapshotDocument.id !== record.inputSnapshotId) {
          integrity = { valid: false, failures: ["SNAPSHOT_DOCUMENT_ID_MISMATCH"] };
        } else if (bundle) integrity = await verifyNoesisImmutableEvidenceBundle(bundle);
        if (snapshot.dataScope !== scope || record.dataScope !== scope) {
          integrity = { valid: false, failures: ["DATA_SCOPE_MISMATCH"] };
        }
      }
    }
    entries.push({ record, snapshot, createdAt, integrity });
  }
  return entries;
}

/**
 * User-requested erasure is a paired atomic operation: an append-only minimal
 * receipt is created while both the record and its input snapshot are deleted.
 * This does not claim deletion from backups, exports or other external copies.
 */
export async function eraseNoesisImmutableEvidence(
  uid: string,
  recordId: string,
): Promise<NoesisArchiveEraseResult> {
  requireArchiveEnabled();
  currentUid(uid);
  if (!/^[0-9a-f-]{36}$/.test(recordId)) throw new Error("NOESIS_ARCHIVE_RECORD_ID_INVALID");
  const recordRef = doc(db, "users", uid, "noesis_evidence_records", recordId);
  const recordDocument = await getDocFromServer(recordRef);
  if (!recordDocument.exists()) throw new Error("NOESIS_ARCHIVE_RECORD_NOT_FOUND");
  const rawRecord = recordDocument.data();
  const record = withoutServerTimestamp(rawRecord) as unknown as NoesisImmutableEvidenceRecord;
  if (record.dataScope !== "student" && record.dataScope !== "demo") {
    throw new Error("NOESIS_ARCHIVE_INVALID_DATA_SCOPE");
  }
  await assertOwnerScope(uid, record.dataScope, false);
  if (typeof record.inputSnapshotId !== "string") throw new Error("NOESIS_ARCHIVE_SNAPSHOT_REFERENCE_INVALID");
  const snapshotRef = doc(db, "users", uid, "noesis_input_snapshots", record.inputSnapshotId);
  const snapshotDocument = await getDocFromServer(snapshotRef);
  if (!snapshotDocument.exists()) throw new Error("NOESIS_ARCHIVE_SNAPSHOT_NOT_FOUND");
  const bundle = readBundle(snapshotDocument.data(), rawRecord);
  if (!bundle || !(await verifyNoesisImmutableEvidenceBundle(bundle)).valid) {
    throw new Error("NOESIS_ARCHIVE_INTEGRITY_FAILED");
  }

  const receiptId = record.recordId;
  const receiptRef = doc(db, "users", uid, "noesis_evidence_erasure_receipts", receiptId);
  const batch = writeBatch(db);
  batch.set(receiptRef, {
    schemaVersion: 1,
    receiptId,
    recordId,
    snapshotId: record.inputSnapshotId,
    recordHash: record.recordHash,
    snapshotHash: bundle.snapshot.snapshotHash,
    dataScope: record.dataScope,
    reasonCode: "USER_REQUEST",
    createdAt: serverTimestamp(),
  });
  batch.delete(recordRef);
  batch.delete(snapshotRef);
  await batch.commit();

  try {
    const [remainingRecord, remainingSnapshot, receipt] = await Promise.all([
      getDocFromServer(recordRef),
      getDocFromServer(snapshotRef),
      getDocFromServer(receiptRef),
    ]);
    if (!remainingRecord.exists() && !remainingSnapshot.exists() && receipt.exists()) {
      return { status: "ERASED_AND_VERIFIED", receiptId };
    }
  } catch {
    // Acknowledged deletion is not promoted to verified deletion without read-back.
  }
  return { status: "ERASURE_ACKNOWLEDGED_UNVERIFIED", receiptId };
}
