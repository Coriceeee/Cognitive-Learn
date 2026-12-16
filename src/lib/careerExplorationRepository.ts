import { doc, getDocFromServer, onSnapshot, runTransaction, serverTimestamp, type Unsubscribe } from "firebase/firestore";
import { auth, db } from "./firebase";
import { DraftConflictError } from "./draftRevision";
import { isMatchingAccountRecord, isServerConfirmedSnapshot } from "../page/seed/services/realtimeReadPolicy";
import { copyCareerExplorationProfile, DEFAULT_CAREER_EXPLORATION_PROFILE, isCareerExplorationProfile, type CareerExplorationProfile } from "./careerExploration";

const COLLECTION = "career_exploration_profiles";
const DOCUMENT_KEYS_V1 = ["userId","schemaVersion","revision","ratings","conditionAnswers","combineWithAcademic","interestWeight","updatedAt"] as const;
const DOCUMENT_KEYS_V2 = [
  "userId","schemaVersion","revision","ratings","conditionAnswers","combineWithAcademic","interestWeight",
  "activities","skills","values","workPreferences","experienceSummary","evidenceSummary","updatedAt",
] as const;
export type CareerExplorationRepositoryState =
  | { status: "syncing" }
  | { status: "empty"; profile: CareerExplorationProfile; revision: 0 }
  | { status: "ready"; profile: CareerExplorationProfile; revision: number }
  | { status: "error"; message: string };
export type LoadedCareerExplorationProfile = { status: "empty" | "ready" | "unavailable"; profile: CareerExplorationProfile; revision: number };
function assertOwner(uid: string): void {
  if (!uid || auth.currentUser?.uid !== uid) throw new Error("Phiên đăng nhập đã thay đổi; từ chối truy cập dữ liệu hướng nghiệp.");
}
function signature(profile: CareerExplorationProfile): string {
  const ratings = Object.fromEntries(Object.entries(profile.ratings).sort(([a], [b]) => a.localeCompare(b)));
  const conditionAnswers = Object.fromEntries(Object.entries(profile.conditionAnswers).sort(([a], [b]) => a.localeCompare(b))
    .map(([domain, pair]) => [domain, Object.fromEntries(Object.entries(pair ?? {}).sort(([a], [b]) => a.localeCompare(b)))]));
  const skills = Object.fromEntries(Object.entries(profile.skills).sort(([a], [b]) => a.localeCompare(b)));
  return JSON.stringify({
    ratings, conditionAnswers, combineWithAcademic: profile.combineWithAcademic, interestWeight: profile.interestWeight,
    activities: profile.activities, skills, values: profile.values, workPreferences: profile.workPreferences,
    experienceSummary: profile.experienceSummary, evidenceSummary: profile.evidenceSummary,
  });
}
function readStored(raw: Record<string, unknown>, uid: string): { profile: CareerExplorationProfile; revision: number } {
  const schemaVersion = raw.schemaVersion;
  const expectedKeys = schemaVersion === 1 ? DOCUMENT_KEYS_V1 : schemaVersion === 2 ? DOCUMENT_KEYS_V2 : null;
  if (!expectedKeys || !isMatchingAccountRecord(raw, uid) || raw.userId !== uid
    || Object.keys(raw).some(key => !(expectedKeys as readonly string[]).includes(key))
    || !expectedKeys.every(key => key in raw) || !Number.isSafeInteger(raw.revision) || Number(raw.revision) < 1) {
    throw new Error("Hồ sơ hướng nghiệp trên Firestore sai chủ sở hữu, phiên bản hoặc cấu trúc.");
  }
  const profile: CareerExplorationProfile = {
    ratings: raw.ratings as CareerExplorationProfile["ratings"],
    conditionAnswers: raw.conditionAnswers as CareerExplorationProfile["conditionAnswers"],
    combineWithAcademic: raw.combineWithAcademic as boolean,
    interestWeight: raw.interestWeight as number,
    activities: schemaVersion === 1 ? [] : raw.activities as CareerExplorationProfile["activities"],
    skills: schemaVersion === 1 ? {} : raw.skills as CareerExplorationProfile["skills"],
    values: schemaVersion === 1 ? [] : raw.values as CareerExplorationProfile["values"],
    workPreferences: schemaVersion === 1 ? [] : raw.workPreferences as CareerExplorationProfile["workPreferences"],
    experienceSummary: schemaVersion === 1 ? "" : raw.experienceSummary as string,
    evidenceSummary: schemaVersion === 1 ? "" : raw.evidenceSummary as string,
  };
  if (!isCareerExplorationProfile(profile)) throw new Error("Hồ sơ hướng nghiệp trên Firestore có dữ liệu không hợp lệ; hệ thống không tự ghi đè.");
  return { profile: copyCareerExplorationProfile(profile), revision: Number(raw.revision) };
}

export function watchCareerExplorationProfile(uid: string, onState: (state: CareerExplorationRepositoryState) => void): Unsubscribe {
  assertOwner(uid);
  return onSnapshot(doc(db, COLLECTION, uid), { includeMetadataChanges: true }, snapshot => {
    if (auth.currentUser?.uid !== uid) return;
    if (!isServerConfirmedSnapshot(snapshot.metadata)) { onState({ status: "syncing" }); return; }
    if (!snapshot.exists()) { onState({ status: "empty", profile: copyCareerExplorationProfile(DEFAULT_CAREER_EXPLORATION_PROFILE), revision: 0 }); return; }
    try { onState({ status: "ready", ...readStored(snapshot.data(), uid) }); }
    catch (error) { onState({ status: "error", message: error instanceof Error ? error.message : "Không thể xác minh hồ sơ hướng nghiệp." }); }
  }, error => onState({ status: "error", message: error.code === "permission-denied"
    ? "Firestore chưa cho phép đọc hồ sơ hướng nghiệp. Kiểm tra tài khoản học sinh và quyền sử dụng dữ liệu."
    : "Không thể đồng bộ hồ sơ hướng nghiệp từ Firestore." }));
}
export async function loadCareerExplorationProfile(uid: string): Promise<LoadedCareerExplorationProfile> {
  assertOwner(uid);
  try {
    const snapshot = await getDocFromServer(doc(db, COLLECTION, uid)); assertOwner(uid);
    if (!snapshot.exists()) return { status: "empty", profile: copyCareerExplorationProfile(DEFAULT_CAREER_EXPLORATION_PROFILE), revision: 0 };
    return { status: "ready", ...readStored(snapshot.data(), uid) };
  } catch (error) {
    assertOwner(uid);
    if (error && typeof error === "object" && "code" in error && error.code === "permission-denied") {
      return { status: "unavailable", profile: copyCareerExplorationProfile(DEFAULT_CAREER_EXPLORATION_PROFILE), revision: 0 };
    }
    throw error;
  }
}
export async function saveCareerExplorationProfile(uid: string, profile: CareerExplorationProfile, expectedRevision: number): Promise<number> {
  assertOwner(uid);
  if (!isCareerExplorationProfile(profile) || !Number.isSafeInteger(expectedRevision) || expectedRevision < 0) throw new Error("Đánh giá hướng nghiệp hoặc phiên bản lưu không hợp lệ.");
  const nextProfile = copyCareerExplorationProfile(profile), reference = doc(db, COLLECTION, uid);
  const revision = await runTransaction(db, async transaction => {
    assertOwner(uid);
    const snapshot = await transaction.get(reference), raw = snapshot.exists() ? snapshot.data() as Record<string, unknown> : null;
    if (raw && (!isMatchingAccountRecord(raw, uid) || raw.userId !== uid)) throw new Error("Từ chối ghi đè hồ sơ hướng nghiệp của tài khoản khác.");
    const actualRevision = raw ? readStored(raw, uid).revision : 0;
    if (actualRevision !== expectedRevision) throw new DraftConflictError();
    const nextRevision = actualRevision + 1;
    transaction.set(reference, { userId: uid, schemaVersion: 2, revision: nextRevision, ...nextProfile, updatedAt: serverTimestamp() });
    return nextRevision;
  });
  assertOwner(uid);
  const verified = await getDocFromServer(reference); assertOwner(uid);
  if (!verified.exists()) throw new Error("Firestore chưa xác nhận bản lưu hướng nghiệp.");
  const saved = readStored(verified.data(), uid);
  if (saved.revision !== revision || signature(saved.profile) !== signature(nextProfile)) throw new Error("Dữ liệu hướng nghiệp trên Firestore chưa khớp hoàn toàn; thay đổi chưa được xác nhận.");
  return revision;
}
