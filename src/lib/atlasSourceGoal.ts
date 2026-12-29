import {nationalCutoffs,cutoffKey,nationalProgramHistory,type NationalCutoff} from './nationalAdmissionRegistry.ts';
import {formatAdmissionGoal,type AdmissionGoal} from './admissionGoalHandoff.ts';
/** Preference only: a historical source is not an admission target or eligibility decision. */
export function buildSourceGoal(key:string,records:readonly NationalCutoff[]=nationalCutoffs){
 const matches=records.filter(r=>cutoffKey(r)===key);
 if(matches.length!==1)return null;
 const r=matches[0];
 const clean=(s:unknown,max:number):s is string=>typeof s==='string'&&s.length>0&&s.length<=max&&s===s.trim()&&!/[\x00-\x1f\x7f-\x9f]/.test(s);
 if(!clean(r.major,120)||!clean(r.university,120)||!clean(r.campus,120)||!clean(r.code,30)||!Number.isInteger(r.year)||r.year<2000||r.year>2100)return null;
 try{const url=new URL(r.source);if(url.protocol!=='https:'||url.username||url.password)return null;}catch{return null;}
 const universityName=r.university===r.campus?r.university:r.university+' · '+r.campus;
 const goal:AdmissionGoal={majorName:r.major,universityName,majorCode:r.code,year:r.year};
 // Never silently truncate the campus or source identity to fit the existing draft.
 const full=goal.majorName+' · '+goal.universityName+' ('+goal.majorCode+', '+goal.year+')';
 if(universityName.length>120||full.length>120||formatAdmissionGoal(goal)!==full)return null;
 return {goal,sourceRevision:JSON.stringify(['atlas-cutoff-preference-v1',key,r.source,r.reviewedAt,r.label,r.scale,r.cutoff,r.note,r.combinations??null]),source:r.source,label:r.label,referenceYear:r.year};
}
/** Same institution/campus/code history; never treat different methods as a comparable series. */
export function buildSourceHistory(key:string){
 return nationalProgramHistory(key).map(y=>({year:y.year,records:y.records.map(r=>({key:cutoffKey(r),label:r.label,method:r.method,scale:r.scale,cutoff:r.cutoff,source:r.source,note:r.note}))}));
}
