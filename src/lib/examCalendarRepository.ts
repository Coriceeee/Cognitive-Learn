import {
  doc, getDocFromServer, onSnapshot, runTransaction, serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { auth, db } from "./firebase";
import { DraftConflictError } from "./draftRevision";
import { isMatchingAccountRecord, isServerConfirmedSnapshot } from "../page/seed/services/realtimeReadPolicy";
import { isExamCalendarDocument, type ExamCalendarDocument, type ExamReminder } from "./examCalendar";
import { examCalendarKey } from "./examCalendarStorage";

const COLLECTION = "exam_calendars";
const refFor = (uid: string) => doc(db, COLLECTION, uid);

export type StoredExamCalendar = ExamCalendarDocument & {
  revision: number;
  updatedAt?: unknown;
};
export type ExamCalendarState =
  | { status: "syncing" }
  | { status: "ready"; events: ExamReminder[]; revision: number }
  | { status: "error"; message: string };

function assertOwner(uid: string) {
  if (!uid || auth.currentUser?.uid !== uid) throw new Error("Phiên đăng nhập đã thay đổi; từ chối truy cập lịch thi.");
}
function isPermissionDenied(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && "code" in error
    && (error as {code?: unknown}).code === "permission-denied");
}
function validateStored(raw: Record<string, unknown>, uid: string): StoredExamCalendar {
  if (!isMatchingAccountRecord(raw, uid) || raw.schemaVersion !== 1 ||
      !Number.isSafeInteger(raw.revision) || Number(raw.revision) < 1 ||
      !isExamCalendarDocument({schemaVersion:raw.schemaVersion,userId:raw.userId,events:raw.events},uid)) {
    throw new Error("Lịch thi trên Firestore sai chủ sở hữu hoặc cấu trúc; dữ liệu chưa được hiển thị.");
  }
  return raw as unknown as StoredExamCalendar;
}

/** One-time owner-verified migration. Browser storage is never used as an ongoing database. */
export async function migrateLegacyExamCalendar(uid: string): Promise<"NONE" | "MIGRATED"> {
  assertOwner(uid);
  if (typeof window === "undefined") return "NONE";
  const key = examCalendarKey(uid);
  let raw: string | null;
  try { raw = window.localStorage.getItem(key); }
  catch { throw new Error("Không thể đọc bản lịch cũ để di chuyển lên Firestore."); }
  if (!raw) return "NONE";
  let legacy: unknown;
  try { legacy = JSON.parse(raw); }
  catch { throw new Error("Bản lịch cũ bị lỗi định dạng; không xóa dữ liệu trên thiết bị."); }
  if (!isExamCalendarDocument(legacy,uid)) throw new Error("Bản lịch cũ không khớp UID hoặc cấu trúc; cần đối soát trước khi di chuyển.");
  const legacyEvents = legacy.events;
  const ref = refFor(uid);
  await runTransaction(db,async transaction=>{
    assertOwner(uid);
    const snapshot=await transaction.get(ref);
    const current=snapshot.exists()?validateStored(snapshot.data(),uid):null;
    const merged=[...(current?.events??[])];
    for(const event of legacyEvents){
      const index=merged.findIndex(item=>item.id===event.id);
      if(index<0) merged.push(event);
      else if(JSON.stringify(merged[index])!==JSON.stringify(event))
        throw new Error("Bản lịch cũ và Firestore có cùng mã kỳ thi nhưng nội dung khác nhau; không tự ghi đè.");
    }
    if(merged.length>20) throw new Error("Không thể gộp lịch cũ vì vượt giới hạn 20 kỳ thi; cần kiểm duyệt trước.");
    if(!current || merged.length!==current.events.length){
      transaction.set(ref,{
        userId:uid,schemaVersion:1,revision:(current?.revision??0)+1,
        events:merged,updatedAt:serverTimestamp(),
      });
    }
  });
  assertOwner(uid);
  const verified=await getDocFromServer(ref);
  if(!verified.exists()) throw new Error("Chưa xác nhận được bản lịch đã di chuyển lên Firestore.");
  const saved=validateStored(verified.data(),uid);
  const savedIds=new Set(saved.events.map(item=>item.id));
  if(!legacyEvents.every(item=>savedIds.has(item.id)))
    throw new Error("Firestore chưa xác nhận đủ các mục của bản lịch cũ; bản trên thiết bị được giữ nguyên.");
  try { window.localStorage.removeItem(key); }
  catch { /* Firestore is already authoritative; an old copy may remain for manual cleanup. */ }
  return "MIGRATED";
}

export function watchExamCalendar(uid:string,onState:(state:ExamCalendarState)=>void):Unsubscribe {
  assertOwner(uid);
  let active=true;
  let migrationChecked=false;
  const stop=onSnapshot(refFor(uid),{includeMetadataChanges:true},snapshot=>{
    if(!active||auth.currentUser?.uid!==uid)return;
    if(!isServerConfirmedSnapshot(snapshot.metadata)){onState({status:"syncing"});return;}
    if(!migrationChecked){
      migrationChecked=true;
      void migrateLegacyExamCalendar(uid).then(async()=>{
        if(!active||auth.currentUser?.uid!==uid)return;
        const verified=await getDocFromServer(refFor(uid));
        if(!active||auth.currentUser?.uid!==uid)return;
        if(!verified.exists()){onState({status:"ready",events:[],revision:0});return;}
        const saved=validateStored(verified.data(),uid);
        onState({status:"ready",events:saved.events,revision:saved.revision});
      }).catch(error=>{
        const message=isPermissionDenied(error)
          ?"Firestore từ chối ghi lịch thi cũ. Kiểm tra trạng thái tài khoản, quyền sử dụng sản phẩm và Rules CP143; bản lịch cũ vẫn được giữ trên thiết bị."
          :error instanceof Error?error.message:"Không thể đồng bộ lịch thi lên Firestore.";
        if(active&&auth.currentUser?.uid===uid)onState({status:"error",message});
      });
      onState({status:"syncing"});
      return;
    }
    try{
      if(!snapshot.exists()){onState({status:"ready",events:[],revision:0});return;}
      const saved=validateStored(snapshot.data(),uid);
      onState({status:"ready",events:saved.events,revision:saved.revision});
    }catch(error){
      onState({status:"error",message:error instanceof Error?error.message:"Lịch thi trên Firestore không hợp lệ."});
    }
  },error=>{
    if(active)onState({status:"error",message:error.code==="permission-denied"
      ?"Firestore từ chối đọc lịch thi. Kiểm tra trạng thái tài khoản và Rules CP143 cho dữ liệu lịch thi. Không thể xác định lịch đang trống hay đã có dữ liệu."
      :"Không thể kết nối Firestore để tải lịch thi."});
  });
  return ()=>{active=false;stop();};
}

export async function saveExamCalendar(uid:string,events:readonly ExamReminder[],expectedRevision:number):Promise<number>{
  assertOwner(uid);
  const payload:ExamCalendarDocument={schemaVersion:1,userId:uid,events:[...events]};
  if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||!isExamCalendarDocument(payload,uid))
    throw new Error("Dữ liệu lịch thi không hợp lệ; chưa lưu.");
  const ref=refFor(uid);
  const revision=await runTransaction(db,async transaction=>{
    assertOwner(uid);
    const snapshot=await transaction.get(ref);
    const current=snapshot.exists()?validateStored(snapshot.data(),uid):null;
    const actual=current?.revision??0;
    if(actual!==expectedRevision)throw new DraftConflictError();
    const next=actual+1;
    transaction.set(ref,{userId:uid,schemaVersion:1,revision:next,events:payload.events,updatedAt:serverTimestamp()});
    return next;
  });
  assertOwner(uid);
  return revision;
}
