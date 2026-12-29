import type {ReviewEntry} from './nationalIdentityReview';
export const identityReviewDecisions=['NEEDS_MORE_EVIDENCE','CONFLICT_FOUND','EVIDENCE_COLLECTED'] as const;
export type IdentityReviewDecision=typeof identityReviewDecisions[number];
export type IdentityReviewDraft={decision:IdentityReviewDecision;evidenceUrl:string;note:string};
export function normalizeIdentityReviewDraft(d:IdentityReviewDraft):IdentityReviewDraft{
 if(!identityReviewDecisions.includes(d.decision))throw Error('Trạng thái ghi chú không hợp lệ.');
 const evidenceUrl=d.evidenceUrl.trim(),note=d.note.trim();
 const url=new URL(evidenceUrl);
 if(url.protocol!=='https:'||url.username||url.password||evidenceUrl.length>1000||/\s/.test(evidenceUrl)||url.search||url.hash)throw Error('Chỉ dùng URL HTTPS công khai, không chứa thông tin đăng nhập, query hoặc fragment.');
 if(note.length<10||note.length>1000)throw Error('Ghi chú cần từ 10 đến 1.000 ký tự.');
 return {decision:d.decision,evidenceUrl:url.href,note};
}
export function identityReviewSubject(entry:ReviewEntry):string{
 if(entry.records.length<1||entry.records.length>100)throw Error('Nhóm vượt giới hạn rà soát.');
 const rows=entry.records.map(r=>[r.id,r.source,r.code??null,r.name,r.sourceUrl??null,r.sourceRow??null,r.sourcePage??null,r.addressAsListed??null,r.educationLevel??null,r.unitKind??null,r.parentCode??null,r.typeHint??null,r.territoryStatus??null]).sort((a,b)=>String(a[0])<String(b[0])?-1:String(a[0])>String(b[0])?1:0);
 return JSON.stringify(['cla-identity-review-v1',rows]);
}
export async function identityReviewHash(entry:ReviewEntry):Promise<string>{
 const bytes=new TextEncoder().encode(identityReviewSubject(entry));
 const hash=await globalThis.crypto.subtle.digest('SHA-256',bytes);
 return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
