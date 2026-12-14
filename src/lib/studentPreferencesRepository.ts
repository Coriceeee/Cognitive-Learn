import {doc,getDocFromServer,onSnapshot,runTransaction,serverTimestamp,type Unsubscribe} from "firebase/firestore";
import {auth,db} from "./firebase";
import {DraftConflictError} from "./draftRevision";
import {isMatchingAccountRecord,isServerConfirmedSnapshot} from "../page/seed/services/realtimeReadPolicy";

export const GUIDE_MODULES=["origo","noesis","atlas","pronoia","evidentia","praxis","haven"] as const;
export type GuideModule=typeof GUIDE_MODULES[number];
export type StudentGuideState={
  version:1;
  permanentlyDisabled:boolean;
  welcomeSeen:boolean;
  visitedModules:GuideModule[];
  seenModuleGuides:GuideModule[];
  autoCompleted:boolean;
};
export type StudentPreferencesState=
  |{status:"syncing"}
  |{status:"ready";guide:StudentGuideState;revision:number}
  |{status:"error";message:string};
const COLLECTION="student_preferences";
const PREFIX="cla-guided-help:v1:";
const refFor=(uid:string)=>doc(db,COLLECTION,uid);
export const EMPTY_GUIDE_STATE:StudentGuideState={
  version:1,permanentlyDisabled:false,welcomeSeen:false,
  visitedModules:[],seenModuleGuides:[],autoCompleted:false,
};
function assertOwner(uid:string){
  if(!uid||auth.currentUser?.uid!==uid)throw new Error("Phiên đăng nhập đã thay đổi; từ chối truy cập tùy chọn.");
}
function validModules(value:unknown):GuideModule[]{
  if(!Array.isArray(value))return [];
  return [...new Set(value.filter((item):item is GuideModule=>typeof item==="string"&&(GUIDE_MODULES as readonly string[]).includes(item)))];
}
export function normalizeStudentGuideState(value:unknown):StudentGuideState{
  if(!value||typeof value!=="object"||Array.isArray(value))return EMPTY_GUIDE_STATE;
  const raw=value as Record<string,unknown>;
  const visitedModules=validModules(raw.visitedModules);
  const seenModuleGuides=validModules(raw.seenModuleGuides);
  const allDone=GUIDE_MODULES.every(module=>visitedModules.includes(module)&&seenModuleGuides.includes(module));
  return {
    version:1,
    permanentlyDisabled:raw.permanentlyDisabled===true,
    welcomeSeen:raw.welcomeSeen===true,
    visitedModules,seenModuleGuides,
    autoCompleted:raw.autoCompleted===true&&allDone,
  };
}
function mergeGuideState(a:StudentGuideState,b:StudentGuideState):StudentGuideState{
  const visitedModules=[...new Set([...a.visitedModules,...b.visitedModules])];
  const seenModuleGuides=[...new Set([...a.seenModuleGuides,...b.seenModuleGuides])];
  const allDone=GUIDE_MODULES.every(module=>visitedModules.includes(module)&&seenModuleGuides.includes(module));
  return {
    version:1,permanentlyDisabled:a.permanentlyDisabled||b.permanentlyDisabled,
    welcomeSeen:a.welcomeSeen||b.welcomeSeen,visitedModules,seenModuleGuides,
    autoCompleted:allDone&&(a.autoCompleted||b.autoCompleted||allDone),
  };
}
function validateStored(raw:Record<string,unknown>,uid:string){
  if(!isMatchingAccountRecord(raw,uid)||raw.schemaVersion!==1||
    !Number.isSafeInteger(raw.revision)||Number(raw.revision)<1||
    !raw.guide||typeof raw.guide!=="object"||Array.isArray(raw.guide))
    throw new Error("Tùy chọn tài khoản trên Firestore sai chủ sở hữu hoặc cấu trúc.");
  return {guide:normalizeStudentGuideState(raw.guide),revision:Number(raw.revision)};
}
async function migrateLegacyGuide(uid:string):Promise<void>{
  assertOwner(uid);
  if(typeof window==="undefined")return;
  const key=PREFIX+uid;
  let raw:string|null;
  try{raw=window.localStorage.getItem(key);}catch{throw new Error("Không thể đọc hướng dẫn cũ để di chuyển lên Firestore.");}
  if(!raw)return;
  let parsed:unknown;
  try{parsed=JSON.parse(raw);}catch{throw new Error("Tiến độ hướng dẫn cũ bị lỗi; dữ liệu trên thiết bị được giữ nguyên.");}
  if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw new Error("Tiến độ hướng dẫn cũ không hợp lệ; dữ liệu trên thiết bị được giữ nguyên.");
  const candidate=parsed as Record<string,unknown>;
  if(candidate.version!==1||typeof candidate.permanentlyDisabled!=="boolean"||
    typeof candidate.welcomeSeen!=="boolean"||!Array.isArray(candidate.visitedModules)||
    !Array.isArray(candidate.seenModuleGuides)||typeof candidate.autoCompleted!=="boolean"||
    [...candidate.visitedModules,...candidate.seenModuleGuides].some(item=>typeof item!=="string"||!(GUIDE_MODULES as readonly string[]).includes(item)))
    throw new Error("Tiến độ hướng dẫn cũ không khớp schema; dữ liệu trên thiết bị được giữ nguyên.");
  const legacy=normalizeStudentGuideState(parsed);
  const ref=refFor(uid);
  await runTransaction(db,async transaction=>{
    assertOwner(uid);
    const snapshot=await transaction.get(ref);
    const current=snapshot.exists()?validateStored(snapshot.data(),uid):null;
    const merged=current?mergeGuideState(current.guide,legacy):legacy;
    if(!current||JSON.stringify(merged)!==JSON.stringify(current.guide)){
      transaction.set(ref,{userId:uid,schemaVersion:1,revision:(current?.revision??0)+1,guide:merged,updatedAt:serverTimestamp()});
    }
  });
  assertOwner(uid);
  const verified=await getDocFromServer(ref);
  if(!verified.exists())throw new Error("Chưa xác nhận được tiến độ hướng dẫn trên Firestore.");
  const saved=validateStored(verified.data(),uid);
  const merged=mergeGuideState(saved.guide,legacy);
  if(JSON.stringify(merged)!==JSON.stringify(saved.guide))throw new Error("FireStore chưa xác nhận đủ tiến độ hướng dẫn cũ.");
  try{window.localStorage.removeItem(key);}catch{/* cloud copy is verified; old cache can be cleaned later */}
}
export function watchStudentGuideState(uid:string,onState:(state:StudentPreferencesState)=>void):Unsubscribe{
  assertOwner(uid);
  let active=true,checkedMigration=false;
  const stop=onSnapshot(refFor(uid),{includeMetadataChanges:true},snapshot=>{
    if(!active||auth.currentUser?.uid!==uid)return;
    if(!isServerConfirmedSnapshot(snapshot.metadata)){onState({status:"syncing"});return;}
    if(!checkedMigration){
      checkedMigration=true;
      void migrateLegacyGuide(uid).then(async()=>{
        if(!active||auth.currentUser?.uid!==uid)return;
        const verified=await getDocFromServer(refFor(uid));
        if(!active||auth.currentUser?.uid!==uid)return;
        if(!verified.exists()){onState({status:"ready",guide:EMPTY_GUIDE_STATE,revision:0});return;}
        const saved=validateStored(verified.data(),uid);
        onState({status:"ready",guide:saved.guide,revision:saved.revision});
      }).catch(error=>{
        if(active&&auth.currentUser?.uid===uid)onState({status:"error",message:error instanceof Error?error.message:"Không thể tải tiến độ hướng dẫn từ Firestore."});
      });
      onState({status:"syncing"});return;
    }
    try{
      if(!snapshot.exists()){onState({status:"ready",guide:EMPTY_GUIDE_STATE,revision:0});return;}
      const saved=validateStored(snapshot.data(),uid);
      onState({status:"ready",guide:saved.guide,revision:saved.revision});
    }catch(error){onState({status:"error",message:error instanceof Error?error.message:"Tùy chọn Firestore không hợp lệ."});}
  },error=>{if(active)onState({status:"error",message:error.code==="permission-denied"?"Firestore chưa cấp quyền lưu tùy chọn tài khoản.":"Không thể kết nối Firestore để tải tùy chọn tài khoản."});});
  return ()=>{active=false;stop();};
}
export async function saveStudentGuideState(uid:string,guide:StudentGuideState,expectedRevision:number):Promise<number>{
  assertOwner(uid);
  const normalized=normalizeStudentGuideState(guide);
  if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0)throw new Error("Revision tùy chọn không hợp lệ.");
  const ref=refFor(uid);
  const revision=await runTransaction(db,async transaction=>{
    assertOwner(uid);
    const snapshot=await transaction.get(ref);
    const current=snapshot.exists()?validateStored(snapshot.data(),uid):null;
    const actual=current?.revision??0;
    if(actual!==expectedRevision)throw new DraftConflictError();
    const next=actual+1;
    transaction.set(ref,{userId:uid,schemaVersion:1,revision:next,guide:normalized,updatedAt:serverTimestamp()});
    return next;
  });
  assertOwner(uid);
  return revision;
}
