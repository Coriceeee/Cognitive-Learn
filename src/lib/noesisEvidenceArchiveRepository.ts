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

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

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

/** One Firestore document contains the result and its separately identified input snapshot. */
function readBundle(recordData: unknown): NoesisImmutableEvidenceBundle | null {
  if (!recordData || typeof recordData !== "object" || Array.isArray(recordData)) return null;
  const record = withoutServerTimestamp(recordData as Record<string, unknown>);
  const rawSnapshot = record.inputSnapshot;
  if (!rawSnapshot || typeof rawSnapshot !== "object" || Array.isArray(rawSnapshot)) return null;
  return {
    snapshot: rawSnapshot as NoesisImmutableInputSnapshot,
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

  const recordRef = doc(db, "users", uid, "noesis_evidence_records", bundle.record.recordId);
  const batch = writeBatch(db);
  batch.set(recordRef, { ...bundle.record, createdAt: serverTimestamp() });
  await batch.commit();

  try {
    const storedRecord = await getDocFromServer(recordRef);
    if (!storedRecord.exists()) {
      return { status: "ACKNOWLEDGED_UNVERIFIED", recordId: bundle.record.recordId };
    }
    const storedBundle = readBundle(storedRecord.data());
    if (!storedBundle || storedBundle.record.recordId !== storedRecord.id
      || !(await verifyNoesisImmutableEvidenceBundle(storedBundle)).valid) {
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
  return Promise.all(records.docs.map(async recordDocument => {
    const rawRecord = recordDocument.data();
    const createdAt = timestampIso(rawRecord.createdAt);
    const bundle = readBundle(rawRecord);
    if (!bundle || bundle.record.recordId !== recordDocument.id) {
      return {
        record: withoutServerTimestamp(rawRecord) as unknown as NoesisImmutableEvidenceRecord,
        snapshot: null,
        createdAt,
        integrity: { valid: false, failures: ["RECORD_OR_SNAPSHOT_INVALID"] },
      };
    }
    const integrity = bundle.record.dataScope === scope && bundle.snapshot.dataScope === scope
      ? await verifyNoesisImmutableEvidenceBundle(bundle)
      : { valid: false, failures: ["DATA_SCOPE_MISMATCH"] };
    return { record: bundle.record, snapshot: bundle.snapshot, createdAt, integrity };
  }));
}

/**
 * User-requested erasure creates a minimal append-only receipt and deletes the
 * one immutable result document that embeds its input snapshot in the same batch.
 * This does not claim deletion from backups, exports or external copies.
 */
export async function eraseNoesisImmutableEvidence(
  uid: string,
  recordId: string,
): Promise<NoesisArchiveEraseResult> {
  requireArchiveEnabled();
  currentUid(uid);
  if (!UUID.test(recordId)) throw new Error("NOESIS_ARCHIVE_RECORD_ID_INVALID");
  const recordRef = doc(db, "users", uid, "noesis_evidence_records", recordId);
  const recordDocument = await getDocFromServer(recordRef);
  if (!recordDocument.exists()) throw new Error("NOESIS_ARCHIVE_RECORD_NOT_FOUND");
  const rawRecord = recordDocument.data();
  // Erasure must remain available even if the record's content hash no longer verifies.
  // Only the minimum owner/scope/link fields are needed to create the receipt.
  const recordScope = rawRecord.dataScope;
  const snapshotId = rawRecord.inputSnapshotId;
  const recordHash = rawRecord.recordHash;
  const snapshotHash = rawRecord.inputSnapshotHash;
  if (rawRecord.recordId !== recordId
    || (recordScope !== "student" && recordScope !== "demo")
    || typeof snapshotId !== "string" || !UUID.test(snapshotId)
    || typeof recordHash !== "string" || recordHash.length !== 64
    || typeof snapshotHash !== "string" || snapshotHash.length !== 64) {
    throw new Error("NOESIS_ARCHIVE_ERASURE_METADATA_INVALID");
  }
  await assertOwnerScope(uid, recordScope, false);

  const receiptId = recordId;
  const receiptRef = doc(db, "users", uid, "noesis_evidence_erasure_receipts", receiptId);
  const batch = writeBatch(db);
  batch.set(receiptRef, {
    schemaVersion: 1,
    receiptId,
    recordId,
    snapshotId,
    recordHash,
    snapshotHash,
    dataScope: recordScope,
    reasonCode: "USER_REQUEST",
    createdAt: serverTimestamp(),
  });
  batch.delete(recordRef);
  await batch.commit();

  try {
    const [remainingRecord, receipt] = await Promise.all([
      getDocFromServer(recordRef),
      getDocFromServer(receiptRef),
    ]);
    if (!remainingRecord.exists() && receipt.exists()) {
      return { status: "ERASED_AND_VERIFIED", receiptId };
    }
  } catch {
    // Acknowledged deletion is not promoted to verified deletion without read-back.
  }
  return { status: "ERASURE_ACKNOWLEDGED_UNVERIFIED", receiptId };
}
