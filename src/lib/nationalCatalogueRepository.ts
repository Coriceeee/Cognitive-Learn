import {collection,doc,getDocFromServer,getDocsFromServer,limit,orderBy,query,startAt,endAt,startAfter,type QueryDocumentSnapshot} from 'firebase/firestore';
import {auth,db} from './firebase';
import {foldName} from './nationalIdentityReview';
export type CatalogueRow={id:string;name:string;kind:string;reviewedAsOf:string;evidence:{url:string;title:string;reviewedOn:string}[]};
export type CataloguePage={releaseId:string;count:number;rows:CatalogueRow[];cursor:QueryDocumentSnapshot|null;hasMore:boolean;reviewedAsOf:string};
const safe=(x:unknown)=>{try{if(typeof x!=='string')return false;const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash;}catch{return false;}};
export async function loadCataloguePage(search:string,cursor:QueryDocumentSnapshot|null=null,previousRelease:string|null=null):Promise<CataloguePage|null>{
 const uid=auth.currentUser?.uid;if(!uid)throw Error('Cần đăng nhập.');
 const ptr=doc(db,'national_catalogue','current'),p=await getDocFromServer(ptr);
 if(auth.currentUser?.uid!==uid||p.metadata.fromCache||p.metadata.hasPendingWrites)throw Error('Chưa xác nhận máy chủ.');
 if(!p.exists())return null;
 const r=p.data();if(r.schema!=='cla-national-release-v1'||!(/^[a-f0-9]{64}$/).test(r.releaseId)||!Number.isInteger(r.count)||r.count<0||r.count>5000||typeof r.reviewedAsOf!=='string')throw Error('Phiên bản danh mục không hợp lệ.');
 if(r.mode==='SYNTHETIC'&&!__CLA_FIREBASE_QA__)throw Error('Không sử dụng danh mục giả lập trên LIVE.');
 if(r.mode!=='MANUALLY_REVIEWED'&&r.mode!=='SYNTHETIC')throw Error('Chưa có bản công bố hợp lệ.');
 if(cursor&&previousRelease!==r.releaseId)throw Error('Danh mục đã đổi phiên bản. Tải lại từ đầu.');
 const prefix=foldName(search.trim()),col=collection(db,'national_catalogue_releases',r.releaseId,'institutions');
 const constraints=[orderBy('searchName'),...(cursor?[startAfter(cursor)]:prefix?[startAt(prefix)]:[]),...(prefix?[endAt(prefix+'\uf8ff')]:[]),limit(21)];
 const result=await getDocsFromServer(query(col,...constraints));
 const p2=await getDocFromServer(ptr);
 if(auth.currentUser?.uid!==uid||result.metadata.fromCache||result.metadata.hasPendingWrites||p2.metadata.fromCache||p2.metadata.hasPendingWrites||p2.data()?.releaseId!==r.releaseId)throw Error('Phiên bản hoặc phiên đăng nhập đã thay đổi.');
 const docs=result.docs.slice(0,20);
 const rows=docs.map(d=>{const x=d.data();if(x.id!==d.id||typeof x.name!=='string'||x.identityStatus!=='IDENTITY_REVIEWED'||x.territory!=='VIETNAM'||x.admissionEligibility!==null||!Array.isArray(x.evidence)||!x.evidence.length||!x.evidence.every(e=>e&&safe(e.url)&&typeof e.title==='string'&&typeof e.reviewedOn==='string')||!['INSTITUTION','CAMPUS','VOCATIONAL_CENTER'].includes(x.kind)||typeof x.reviewedAsOf!=='string')throw Error('Bản ghi công bố không hợp lệ.');return {id:d.id,name:x.name,kind:x.kind,reviewedAsOf:x.reviewedAsOf,evidence:x.evidence};});
 return {releaseId:r.releaseId,count:r.count,reviewedAsOf:r.reviewedAsOf,rows,cursor:docs[docs.length-1]??null,hasMore:result.docs.length>20};
}
