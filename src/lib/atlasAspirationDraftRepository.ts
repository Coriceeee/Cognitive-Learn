import { doc, getDocFromServer, runTransaction, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./firebase";
import { DraftConflictError } from "./draftRevision";
import type { AspirationDraftChoice } from "./atlasAspirationDraft2026";

const COLLECTION = "atlas_aspiration_drafts";
const SCHEMA = "cla-atlas-aspiration-draft-v1";
const MAX_ITEMS = 15;
const ORIGINS = ["ptit_bvh_source_2026", "national_source_2026", "student_entered"] as const;
const SOURCE_KINDS = ["scheme", "cutoff", "reviewed"] as const;
const MATCH_STATUSES = ["MATCH", "UNCONFIRMED", "NO_OBSERVED_MATCH", "NO_PAIR"] as const;

export type StoredAspirationDraft = {
  items: AspirationDraftChoice[];
  revision: number;
};

function assertOwner(uid: string): void {
  if (!uid || auth.currentUser?.uid !== uid) {
    throw new Error("Phiên đăng nhập không còn thuộc tài khoản đang lưu bản nháp.");
  }
}

function isSafeSource(value: unknown): value is string | null {
  if (value === null) return true;
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function isChoice(value: unknown): value is AspirationDraftChoice {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === "string" && item.id.length > 0 && item.id.length <= 180
    && typeof item.universityName === "string" && item.universityName.trim().length > 0 && item.universityName.length <= 120
    && typeof item.majorName === "string" && item.majorName.trim().length > 0 && item.majorName.length <= 120
    && typeof item.majorCode === "string" && item.majorCode.trim().length > 0 && item.majorCode.length <= 30
    && item.year === 2026
    && typeof item.teacherTraining === "boolean"
    && ORIGINS.includes(item.origin as typeof ORIGINS[number])
    && isSafeSource(item.sourceUrl)
    && Array.isArray(item.combinations) && item.combinations.length <= 40
    && item.combinations.every(code => typeof code === "string" && code.length <= 12)
    && (item.universityId === undefined || (typeof item.universityId === "string" && item.universityId.length <= 80))
    && (item.campus === undefined || (typeof item.campus === "string" && item.campus.length <= 80))
    && (item.sourceKind === undefined || SOURCE_KINDS.includes(item.sourceKind as typeof SOURCE_KINDS[number]))
    && (item.matchStatus === undefined || MATCH_STATUSES.includes(item.matchStatus as typeof MATCH_STATUSES[number]));
}

function copyChoice(item: AspirationDraftChoice): AspirationDraftChoice {
  return {
    id: item.id,
    universityName: item.universityName,
    majorName: item.majorName,
    majorCode: item.majorCode,
    year: 2026,
    teacherTraining: item.teacherTraining,
    origin: item.origin,
    sourceUrl: item.sourceUrl,
    combinations: [...item.combinations],
    ...(item.universityId ? { universityId: item.universityId } : {}),
    ...(item.campus ? { campus: item.campus } : {}),
    ...(item.sourceKind ? { sourceKind: item.sourceKind } : {}),
    ...(item.matchStatus ? { matchStatus: item.matchStatus } : {}),
  };
}

function readRevision(value: unknown): number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

export async function loadAtlasAspirationDraft(uid: string): Promise<StoredAspirationDraft> {
  assertOwner(uid);
  const snapshot = await getDocFromServer(doc(db, COLLECTION, uid));
  if (!snapshot.exists()) return { items: [], revision: 0 };

  const raw = snapshot.data() as Record<string, unknown>;
  if (raw.userId !== uid || raw.schemaVersion !== 1 || !raw.data || typeof raw.data !== "object") {
    throw new Error("Bản nháp trên máy chủ không đúng chủ sở hữu hoặc phiên bản dữ liệu.");
  }
  const data = raw.data as Record<string, unknown>;
  if (data.schema !== SCHEMA || data.year !== 2026 || !Array.isArray(data.entries) || data.entries.length > MAX_ITEMS) {
    throw new Error("Bản nháp trên máy chủ không đúng cấu trúc hoặc vượt giới hạn 15 nguyện vọng.");
  }
  if (!data.entries.every(isChoice)) {
    throw new Error("Bản nháp có mục không hợp lệ; dữ liệu cục bộ không được tự động coi là đã xác minh.");
  }
  assertOwner(uid);
  return { items: data.entries.map(copyChoice), revision: readRevision(raw.revision) };
}

export async function saveAtlasAspirationDraft(
  uid: string,
  items: readonly AspirationDraftChoice[],
  expectedRevision: number
): Promise<number> {
  assertOwner(uid);
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
    throw new Error("Phiên bản bản nháp không hợp lệ.");
  }
  if (!Array.isArray(items) || items.length > MAX_ITEMS || !items.every(isChoice)) {
    throw new Error("Bản nháp không hợp lệ hoặc vượt giới hạn 15 nguyện vọng.");
  }

  const ref = doc(db, COLLECTION, uid);
  const entries = items.map(copyChoice);
  const nextRevision = await runTransaction(db, async transaction => {
    assertOwner(uid);
    const snapshot = await transaction.get(ref);
    const raw = snapshot.exists() ? snapshot.data() as Record<string, unknown> : null;
    if (raw && raw.userId !== uid) throw new Error("Từ chối ghi đè bản nháp của tài khoản khác.");
    const actualRevision = raw ? readRevision(raw.revision) : 0;
    if (actualRevision !== expectedRevision) throw new DraftConflictError();

    const revision = actualRevision + 1;
    transaction.set(ref, {
      userId: uid,
      schemaVersion: 1,
      revision,
      data: { schema: SCHEMA, year: 2026, entries },
      updatedAt: serverTimestamp(),
    });
    return revision;
  });
  assertOwner(uid);
  return nextRevision;
}
