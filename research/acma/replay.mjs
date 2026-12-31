// Offline research replay; calls the production implementation, never AI or Firestore.
import { exploreCareer, CAREER_EXPLORATION_VERSION } from '../../src/lib/careerExploration.ts';
import { interestDomains } from '../../src/lib/atlasPersonalMatching.ts';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
export const PROTOCOL='cla-acma-replay-v1';
const methods=['M0','M1','M2','M3'];
const ids=interestDomains.map(d=>d.id), allowed=new Set(ids);
const subjects=new Set(['math','literature','english','physics','chemistry','biology','history','geography','civicEducation','informatics','technology']);
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const keysOnly=(x,ks)=>obj(x)&&Object.keys(x).every(k=>ks.includes(k));
const valid=(n,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=max;
const check=(v,m)=>{if(!v)throw Error(m);};
function validate(c){
  check(keysOnly(c,['id','ratings','scores','combine','interestWeight','reference']),'Unexpected case field');
  check(typeof c.id==='string'&&/^P[0-9]{3,8}$/.test(c.id),'Use opaque P-number ID');
  check(obj(c.ratings)&&Object.entries(c.ratings).every(([k,v])=>allowed.has(k)&&Number.isInteger(v)&&valid(v,4)),'Invalid ratings');
  check(obj(c.scores)&&Object.entries(c.scores).every(([k,v])=>subjects.has(k)&&valid(v,10)),'Invalid scores');
  check(typeof c.combine==='boolean'&&(c.interestWeight===null||Number.isInteger(c.interestWeight)&&valid(c.interestWeight,100)),'Invalid preference');
  check(!c.combine||c.interestWeight!==null,'Combined mode needs recorded weight');
  check(Array.isArray(c.reference)&&c.reference.length>=2&&c.reference.length<=3,'Require 2–3 ballots');
  for(const b of c.reference)check(Array.isArray(b)&&b.length>=1&&b.length<=3&&new Set(b).size===b.length&&b.every(i=>allowed.has(i)),'Invalid reference ballot');
}
const evidence=c=>({termId:'research-same-term',termLabel:'Same recorded term',source:'student_transcripts',scores:c.scores});
export const referenceConsensus=bs=>ids.filter(id=>bs.filter(b=>b.includes(id)).length>bs.length/2);
export function rankRows(rows,field,eligible=null){
  const ranked=rows.filter(r=>(eligible===null||eligible.has(r.id))&&r[field]!==null&&Number.isFinite(r[field])).map(r=>({id:r.id,score:r[field]})).sort((a,b)=>b.score-a.score||(a.id<b.id?-1:a.id>b.id?1:0));
  return {ranked,top3:ranked.slice(0,3).map(r=>r.id),tiesAt1:ranked.length>=2&&ranked[0].score===ranked[1].score,tiesAt3:ranked.length>=4&&ranked[2].score===ranked[3].score,covered:ranked.length>=3};
}
export function replayCase(c){
  validate(c);
  const e=evidence(c),fixed=exploreCareer(c.ratings,e,50),actual=exploreCareer(c.ratings,e,c.combine?c.interestWeight:null);
  const comparable=new Set(fixed.rows.filter(r=>r.interest!==null&&r.academic!==null).map(r=>r.id));
  const run=eligible=>({M0:rankRows(fixed.rows,'academic',eligible),M1:rankRows(fixed.rows,'interest',eligible),M2:rankRows(fixed.rows,'preferenceIndex',eligible),M3:rankRows(actual.rows,'preferenceIndex',eligible)});
  const native=run(null),common=run(comparable);
  return {id:c.id,reference:referenceConsensus(c.reference),comparableIds:[...comparable],native,common,weight:c.combine?c.interestWeight:null,m2m3Identical:JSON.stringify(common.M2.ranked)===JSON.stringify(common.M3.ranked)};
}
function metrics(r,ref){
  const hit1=Number(ref.includes(r.top3[0])),hit3=Number(r.top3.some(id=>ref.includes(id)));
  const precisionAt3=r.top3.filter(id=>ref.includes(id)).length/3;
  const dcg=r.ranked.slice(0,5).reduce((s,x,i)=>s+(ref.includes(x.id)?1/Math.log2(i+2):0),0);
  const ideal=Array.from({length:Math.min(ref.length,5)},(_,i)=>1/Math.log2(i+2)).reduce((a,b)=>a+b,0);
  return {hit1,hit3,precisionAt3,ndcgAt5:ideal?dcg/ideal:null};
}
const mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;
// Fixed seed, case-level paired resampling; not a population-generalization claim.
export function pairedBootstrap95(deltas, repetitions=5000, seed=20261229){
  check(Array.isArray(deltas)&&deltas.every(x=>[-1,0,1].includes(x)),'Invalid paired hit differences');
  check(Number.isInteger(repetitions)&&repetitions>=100&&repetitions<=100000&&Number.isInteger(seed)&&seed>0&&seed<=0xffffffff,'Invalid bootstrap settings');
  const n=deltas.length, estimate=mean(deltas);
  if(n<2)return {n,estimate,lower:null,upper:null,repetitions:0,seed,method:'PAIRED_CASE_PERCENTILE_95'};
  let state=seed>>>0;
  const random=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;};
  const samples=[];
  for(let b=0;b<repetitions;b++){let sum=0;for(let i=0;i<n;i++)sum+=deltas[Math.floor(random()*n)];samples.push(sum/n);}
  samples.sort((a,b)=>a-b);
  const quantile=p=>{const h=(samples.length-1)*p,j=Math.floor(h);return samples[j]+(samples[Math.ceil(h)]-samples[j])*(h-j);};
  return {n,estimate,lower:quantile(.025),upper:quantile(.975),repetitions,seed,method:'PAIRED_CASE_PERCENTILE_95'};
}
// Multi-label agreement. Pairwise Jaccard, exact set agreement and binary
// group decisions are descriptive; binary agreement can be inflated by negatives.
export function ballotAgreement(cases){
  const perCase=cases.map(c=>{
    const pairs=[];
    for(let i=0;i<c.reference.length;i++)for(let j=i+1;j<c.reference.length;j++){
      const a=new Set(c.reference[i]),b=new Set(c.reference[j]);
      const inter=[...a].filter(x=>b.has(x)).length,union=new Set([...a,...b]).size;
      const equal=ids.filter(id=>a.has(id)===b.has(id)).length;
      pairs.push({jaccard:inter/union,exact:Number(inter===union),binary:equal/ids.length});
    }
    return {id:c.id,raterCount:c.reference.length,pairs:pairs.length,jaccard:mean(pairs.map(p=>p.jaccard)),exactSet:mean(pairs.map(p=>p.exact)),binaryGroupAgreement:mean(pairs.map(p=>p.binary))};
  });
  return {n:perCase.length,meanJaccard:mean(perCase.map(c=>c.jaccard)),meanExactSetAgreement:mean(perCase.map(c=>c.exactSet)),meanBinaryGroupAgreement:mean(perCase.map(c=>c.binaryGroupAgreement)),aggregation:'equal weight per case, then average rater pairs',perCase};
}

// A sensitivity analysis, not a replacement for the preregistered ASCII tie-break.
export function tieHitBounds(r,ref,k){
  check(Number.isInteger(k)&&k>=1,'Invalid rank cutoff');
  if(r.ranked.length<k)return null;
  const threshold=r.ranked[k-1].score;
  const fixed=r.ranked.filter(x=>x.score>threshold);
  const boundary=r.ranked.filter(x=>x.score===threshold);
  const slots=k-fixed.length;
  const positive=boundary.filter(x=>ref.includes(x.id)).length;
  const fixedHit=fixed.some(x=>ref.includes(x.id));
  return {min:Number(fixedHit||slots>boundary.length-positive),max:Number(fixedHit||positive>0)};
}
export function referenceDiagnostics(cases){
  const labeled=cases.filter(c=>c.reference.length>0);
  const paired=labeled.filter(c=>methods.every(m=>c.common[m].covered));
  const coverage=Object.fromEntries(methods.map(m=>{
    const rows=labeled.map(c=>{
      const available=new Set(c.native[m].ranked.map(r=>r.id));
      const reachable=c.reference.filter(id=>available.has(id)).length;
      return {reachable,labels:c.reference.length,covered:c.native[m].covered};
    });
    return [m,{n:rows.length,anyReferenceReachable:rows.filter(r=>r.reachable>0).length,allReferencesReachable:rows.filter(r=>r.reachable===r.labels).length,noReferenceReachable:rows.filter(r=>r.reachable===0).length,coveredWithReference:rows.filter(r=>r.covered&&r.reachable>0).length}];
  }));
  const pairedTieBounds=Object.fromEntries(methods.map(m=>[m,Object.fromEntries([1,3].map(k=>{
    const bounds=paired.map(c=>tieHitBounds(c.common[m],c.reference,k));
    return ['hitAt'+k,{n:bounds.length,lower:mean(bounds.map(b=>b.min)),upper:mean(bounds.map(b=>b.max)),ambiguousCases:bounds.filter(b=>b.min!==b.max).length}];
  }))]));
  const pairedDeltaBounds=Object.fromEntries(['M0','M1','M2'].map(m=>{
    const a=pairedTieBounds.M3.hitAt3,b=pairedTieBounds[m].hitAt3;
    return [m,{n:a.n,lower:a.n?a.lower-b.upper:null,upper:a.n?a.upper-b.lower:null}];
  }));
  return {coverage,pairedTieBounds,pairedDeltaBounds,pairedCount:paired.length,unmappedReferenceCases:labeled.filter(c=>c.reference.some(id=>id==='education'||id==='creative')).length,note:'Reachability is label availability, not accuracy. Tie bounds are worst/best ordering at exact equal scores; delta bounds are conservative, not confidence intervals.'};
}

export function evaluate(input){
  check(keysOnly(input,['protocol','mode','authorized','sameTermConfirmed','cases'])&&input.protocol===PROTOCOL,'Invalid protocol');
  check(['SYNTHETIC','AUTHORIZED_DEIDENTIFIED'].includes(input.mode),'Declare mode');
  check(input.mode==='SYNTHETIC'||input.authorized===true,'Research authorization required; flag is not proof of consent');
  check(input.sameTermConfirmed===true,'Confirm same-term data');
  check(Array.isArray(input.cases)&&input.cases.length>0,'No cases');
  const cases=input.cases.map(replayCase);
  check(new Set(cases.map(c=>c.id)).size===cases.length,'Duplicate ID');
  const labeled=cases.filter(c=>c.reference.length);
  const paired=labeled.filter(c=>methods.every(m=>c.common[m].covered));
  const commonSupportMetrics=Object.fromEntries(methods.map(m=>{
    const v=paired.map(c=>metrics(c.common[m],c.reference));
    return [m,{n:v.length,hitAt1:mean(v.map(x=>x.hit1)),hitAt3:mean(v.map(x=>x.hit3)),precisionAt3:mean(v.map(x=>x.precisionAt3)),ndcgAt5:mean(v.map(x=>x.ndcgAt5)),tieAt1:paired.filter(c=>c.common[m].tiesAt1).length,tieAt3:paired.filter(c=>c.common[m].tiesAt3).length}];
  }));
  const nativeCoverage=Object.fromEntries(methods.map(m=>[m,{covered:cases.filter(c=>c.native[m].covered).length,total:cases.length,coveredLabeled:labeled.filter(c=>c.native[m].covered).length}]));
  const nativeIntentToEvaluate=Object.fromEntries(methods.map(m=>[m,{n:labeled.length,hitAt3:mean(labeled.map(c=>c.native[m].covered?metrics(c.native[m],c.reference).hit3:0))}]));
  const pairedDeltaHitAt3=Object.fromEntries(['M0','M1','M2'].map(m=>[m,mean(paired.map(c=>metrics(c.common.M3,c.reference).hit3-metrics(c.common[m],c.reference).hit3))]));
  const pairedIntervals=Object.fromEntries(['M0','M1','M2'].map(m=>[m,pairedBootstrap95(paired.map(c=>metrics(c.common.M3,c.reference).hit3-metrics(c.common[m],c.reference).hit3))]));
  const interRaterAgreement=ballotAgreement(input.cases);
  return {protocol:PROTOCOL,algorithm:CAREER_EXPLORATION_VERSION,mode:input.mode,pairedIntervals,interRaterAgreement,referenceDiagnostics:referenceDiagnostics(cases),total:cases.length,noConsensus:cases.length-labeled.length,pairedCount:paired.length,excludedFromPaired:cases.length-paired.length,commonSupportMetrics,nativeCoverage,nativeIntentToEvaluate,pairedDeltaHitAt3,identicalM2M3:paired.filter(c=>c.m2m3Identical).length,cases,
    limitations:['Agreement, not career success or admission probability.','Common-support metrics conditional on all methods having >=3 comparable groups; report coverage.','Creative and education lack academic mappings.','M3 differs from M2 only by chosen weight or abstention; NOESIS does not enter this score.','Alphabetical tie-break for research export, not production policy.','Synthetic results are technical checks only.']};
}
export function sensitivity(c){
  validate(c);
  return Array.from({length:11},(_,i)=>({weight:i*10,...rankRows(exploreCareer(c.ratings,evidence(c),i*10).rows,'preferenceIndex')}));
}
export function gradeSensitivity(c,subject,delta){
  validate(c);
  check(subjects.has(subject)&&Object.hasOwn(c.scores,subject)&&Number.isFinite(delta),'Invalid observed subject perturbation');
  const next=Math.max(0,Math.min(10,c.scores[subject]+delta)),w=c.combine?c.interestWeight:null;
  const a=rankRows(exploreCareer(c.ratings,evidence(c),w).rows,'preferenceIndex'),b=rankRows(exploreCareer(c.ratings,evidence({...c,scores:{...c.scores,[subject]:next}}),w).rows,'preferenceIndex');
  return {subject,beforeGrade:c.scores[subject],afterGrade:next,before:a.top3,after:b.top3,changed:JSON.stringify(a.top3)!==JSON.stringify(b.top3)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const [inputPath,outputPath]=process.argv.slice(2);
  check(inputPath&&outputPath,'Usage: node --experimental-strip-types research/acma/replay.mjs input.json output.json');
  const raw=readFileSync(inputPath),data=JSON.parse(raw.toString('utf8')),report=evaluate(data);
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
  report.provenance={commit:git('rev-parse','HEAD'),workingTreeClean:git('status','--porcelain').length===0,inputSha256:createHash('sha256').update(raw).digest('hex')};
  check(data.mode==='SYNTHETIC'||report.provenance.workingTreeClean,'Freeze a clean commit; keep data outside repository');
  report.sensitivity=data.cases.map(c=>({id:c.id,weights:sensitivity(c),grades:Object.keys(c.scores).flatMap(s=>[-0.5,0.5].map(d=>gradeSensitivity(c,s,d)))}));
  writeFileSync(outputPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({mode:report.mode,algorithm:report.algorithm,total:report.total,pairedCount:report.pairedCount,noConsensus:report.noConsensus,identicalM2M3:report.identicalM2M3,nativeCoverage:report.nativeCoverage,commonSupportMetrics:report.commonSupportMetrics},null,2));
}
