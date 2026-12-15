import {
  addDoc,collection,deleteDoc,doc,getDocsFromServer,limit,onSnapshot,orderBy,query,
  serverTimestamp,updateDoc,writeBatch,type Unsubscribe,
} from "firebase/firestore";
import {auth,db} from "./firebase";
import {isMatchingAccountRecord,isServerConfirmedSnapshot} from "../page/seed/services/realtimeReadPolicy";

const COLLECTION="advisor_conversations";
const turnsFor=(uid:string)=>collection(db,COLLECTION,uid,"turns");
export type AdvisorStoredTurn={
  id:string;role:"user"|"model";text:string;remote:boolean;
  privateIntent?:string;source?:string;destination?:string;linkLabel?:string;
};
export type AdvisorConversationState=
  |{status:"syncing"}
  |{status:"ready";turns:AdvisorStoredTurn[]}
  |{status:"error";message:string};
export type AdvisorTurnOptions={remote:boolean;privateIntent?:string|null};
export type AdvisorTurnCompletion={
  answer:string;source?:string|null;destination?:string|null;linkLabel?:string|null;
};
function assertOwner(uid:string){
  if(!uid||auth.currentUser?.uid!==uid)throw new Error("Phiên đăng nhập đã thay đổi; từ chối truy cập lịch sử trợ lý.");
}
function mapDocument(id:string,raw:Record<string,unknown>,uid:string):AdvisorStoredTurn[]{
  if(!isMatchingAccountRecord(raw,uid)||raw.schemaVersion!==1||
    typeof raw.question!=="string"||raw.question.length<2||raw.question.length>1500||
    !["PENDING","COMPLETE","FAILED"].includes(String(raw.status))||
    typeof raw.remote!=="boolean"||typeof raw.pageContext!=="string")
    throw new Error("Lịch sử trợ lý sai chủ sở hữu hoặc cấu trúc; đã ngừng hiển thị.");
  const common={id,remote:raw.remote,privateIntent:typeof raw.privateIntent==="string"?raw.privateIntent:undefined};
  const result:AdvisorStoredTurn[]=[{...common,role:"user",text:raw.question}];
  if(typeof raw.answer==="string"&&raw.answer.length)
    result.push({...common,role:"model",text:raw.answer,
      source:typeof raw.source==="string"?raw.source:undefined,
      destination:typeof raw.destination==="string"?raw.destination:undefined,
      linkLabel:typeof raw.linkLabel==="string"?raw.linkLabel:undefined});
  return result;
}
export function watchAdvisorConversation(uid:string,onState:(state:AdvisorConversationState)=>void):Unsubscribe{
  assertOwner(uid);
  const q=query(turnsFor(uid),orderBy("createdAt","desc"),limit(50));
  return onSnapshot(q,{includeMetadataChanges:true},snapshot=>{
    if(auth.currentUser?.uid!==uid)return;
    if(!isServerConfirmedSnapshot(snapshot.metadata)){onState({status:"syncing"});return;}
    try{
      const turns=snapshot.docs.slice().reverse().flatMap(item=>mapDocument(item.id,item.data(),uid));
      onState({status:"ready",turns});
    }catch(error){onState({status:"error",message:error instanceof Error?error.message:"Không thể xác minh lịch sử trợ lý."});}
  },error=>{
    onState({status:"error",message:error.code==="permission-denied"
      ?"Firestore từ chối đọc lịch sử trợ lý. Kiểm tra trạng thái tài khoản và Rules CP143 cho advisor_conversations; lịch sử chưa được tải."
      :"Không thể tải lịch sử trò chuyện từ Firestore."});
  });
}
export async function createAdvisorTurn(uid:string,question:string,pageContext:string,options:AdvisorTurnOptions):Promise<string>{
  assertOwner(uid);
  const text=question.trim();
  if(text.length<2||text.length>1500||pageContext.length>80||
    (options.privateIntent!=null&&options.privateIntent.length>24))
    throw new Error("Câu hỏi hoặc ngữ cảnh trợ lý không hợp lệ; chưa lưu.");
  const result=await addDoc(turnsFor(uid),{
    userId:uid,schemaVersion:1,question:text,answer:null,status:"PENDING",
    pageContext,privateIntent:options.privateIntent??null,remote:options.remote,
    source:null,destination:null,linkLabel:null,
    createdAt:serverTimestamp(),updatedAt:serverTimestamp(),
  });
  assertOwner(uid);
  return result.id;
}
export async function completeAdvisorTurn(uid:string,turnId:string,result:AdvisorTurnCompletion):Promise<void>{
  assertOwner(uid);
  if(!turnId||result.answer.length>4000)throw new Error("Phản hồi trợ lý vượt giới hạn lưu trữ.");
  await updateDoc(doc(turnsFor(uid),turnId),{
    answer:result.answer,status:"COMPLETE",source:result.source??null,
    destination:result.destination??null,linkLabel:result.linkLabel??null,
    updatedAt:serverTimestamp(),completedAt:serverTimestamp(),
  });
  assertOwner(uid);
}
export async function failAdvisorTurn(uid:string,turnId:string):Promise<void>{
  assertOwner(uid);
  await updateDoc(doc(turnsFor(uid),turnId),{
    status:"FAILED",updatedAt:serverTimestamp(),completedAt:serverTimestamp(),
  });
}
export async function clearAdvisorConversation(uid:string):Promise<void>{
  assertOwner(uid);
  while(true){
    const page=await getDocsFromServer(query(turnsFor(uid),orderBy("createdAt","asc"),limit(50)));
    if(page.empty)break;
    const batch=writeBatch(db);
    page.docs.forEach(item=>batch.delete(item.ref));
    await batch.commit();
    assertOwner(uid);
  }
}
