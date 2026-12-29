import {collection,doc,getDocFromServer,getDocsFromServer,limit,orderBy,query,serverTimestamp,setDoc} from 'firebase/firestore';
import {auth,db} from './firebase';
import {identityReviewHash,normalizeIdentityReviewDraft,type IdentityReviewDraft} from './nationalReviewContract';
import type {ReviewEntry} from './nationalIdentityReview';
export type IdentityReviewEvent={id:string;reviewerUid:string;decision:string;evidenceUrl:string;note:string;createdAt:string};
async function requireAdmin(uid:string){
 if(auth.currentUser?.uid!==uid)throw Error('Phiên đăng nhập đã thay đổi.');
 const account=await getDocFromServer(doc(db,'users',uid));
 if(auth.currentUser?.uid!==uid||!account.exists()||account.data().role!=='admin'||account.data().active!==true)throw Error('Cần tài khoản Admin đang hoạt động.');
}
export async function loadIdentityReview(entry:ReviewEntry,uid:string){
 await requireAdmin(uid);
 const hash=await identityReviewHash(entry);
 const snap=await getDocsFromServer(query(collection(db,'national_identity_reviews',hash,'events'),orderBy('createdAt','desc'),limit(20)));
 if(auth.currentUser?.uid!==uid||snap.metadata.fromCache||snap.metadata.hasPendingWrites)throw Error('Không có xác nhận máy chủ.');
 return snap.docs.map(d=>{const x=d.data();return {id:d.id,reviewerUid:String(x.reviewerUid),decision:String(x.decision),evidenceUrl:String(x.evidenceUrl),note:String(x.note),createdAt:x.createdAt?.toDate?.().toISOString()??'Chưa rõ'};});
}
export async function appendIdentityReview(entry:ReviewEntry,uid:string,draft:IdentityReviewDraft){
 const normalized=normalizeIdentityReviewDraft(draft);
 await requireAdmin(uid);
 const hash=await identityReviewHash(entry);
 if(auth.currentUser?.uid!==uid)throw Error('Phiên đăng nhập đã thay đổi.');
 const ref=doc(collection(db,'national_identity_reviews',hash,'events'));
 await setDoc(ref,{schemaVersion:1,subjectHash:hash,reviewerUid:uid,subjectLabel:entry.name.slice(0,300),recordCount:entry.records.length,...normalized,createdAt:serverTimestamp()});
 const confirmed=await getDocFromServer(ref);
 if(auth.currentUser?.uid!==uid||!confirmed.exists()||confirmed.metadata.fromCache||confirmed.metadata.hasPendingWrites)throw Error('Chưa xác nhận được ghi chú; hãy tải lại trước khi thử lưu lại.');
 return ref.id;
}
