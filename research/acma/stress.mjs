// Exhaustive declared grid; not student data and not an accuracy test.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {exploreCareer,CAREER_EXPLORATION_VERSION} from '../../src/lib/careerExploration.ts';
import {careerScoreBands} from '../../src/lib/careerExplanation.ts';
const mappings={technology:['math','informatics'],engineering:['math','physics'],health:['biology','chemistry'],business:['math','civicEducation'],humanities:['literature','history'],science:['math','physics','chemistry'],law:['literature','civicEducation'],creative:[],education:[]};
const grades=[0,2,5,8,10],weights=Array.from({length:11},(_,i)=>i*10);
const ev=scores=>({termId:'synthetic-term',termLabel:'Synthetic term',source:'student_transcripts',scores});
const row=(r,id)=>r.rows.find(x=>x.id===id);
export function stressACMA(){
 const counts={formula:0,missing:0,invalid:0,monotonic:0,ties:0};
 for(const [id,subjects] of Object.entries(mappings)){
  for(let rating=0;rating<=4;rating++)for(const g of grades)for(const w of weights){
   const scores=Object.fromEntries(subjects.map(s=>[s,g]));
   const actual=row(exploreCareer({[id]:rating},ev(scores),w),id);
   assert.deepEqual(actual.subjects.map(s=>s.code),subjects);
   assert.equal(actual.interest,25*rating);
   assert.equal(actual.academic,subjects.length?10*g:null);
   // Independent integer arithmetic for this grid (all expected P are exact multiples of 0.5).
   assert.equal(actual.preferenceIndex,subjects.length?(25*rating*w+10*g*(100-w))/100:null);
   assert.equal(actual.status,subjects.length?'COMPLETE':'NOT_APPLICABLE');
   counts.formula++;
   if(subjects.length&&rating<4){
    assert.ok(row(exploreCareer({[id]:rating+1},ev(scores),w),id).preferenceIndex>=actual.preferenceIndex);
    counts.monotonic++;
   }
   if(subjects.length&&g<10){
    const raised={...scores,[subjects[0]]:g+1};
    assert.ok(row(exploreCareer({[id]:rating},ev(raised),w),id).preferenceIndex>=actual.preferenceIndex);
    counts.monotonic++;
   }
  }
  if(!subjects.length)continue;
  const full=Object.fromEntries(subjects.map(s=>[s,8]));
  for(const w of [0,50,100]){
   for(const s of subjects){
    const partial={...full};delete partial[s];
    const a=row(exploreCareer({[id]:3},ev(partial),w),id);
    assert.equal(a.academic,null);assert.equal(a.preferenceIndex,null);counts.missing++;
   }
   assert.equal(row(exploreCareer({},ev(full),w),id).preferenceIndex,null);counts.missing++;
   for(const invalid of [-1,11,NaN,Infinity,'8']){
    const scores={...full,[subjects[0]]:invalid};
    assert.equal(row(exploreCareer({[id]:3},ev(scores),w),id).preferenceIndex,null);counts.invalid++;
   }
   for(const invalid of [-1,5,2.5,NaN,'3']){
    assert.equal(row(exploreCareer({[id]:invalid},ev(full),w),id).preferenceIndex,null);counts.invalid++;
   }
   for(const evidence of [null,{...ev(full),termId:''},{...ev(full),source:'unknown'}]){
    assert.equal(row(exploreCareer({[id]:3},evidence,w),id).preferenceIndex,null);counts.invalid++;
   }
  }
  for(const w of [null,-1,101,NaN,Infinity]){
   assert.equal(row(exploreCareer({[id]:3},ev(full),w),id).preferenceIndex,null);counts.invalid++;
  }
 }
 const all=Object.fromEntries(Object.keys(mappings).map(id=>[id,2]));
 const scores=Object.fromEntries(Object.values(mappings).flat().map(s=>[s,5]));
 for(const w of weights){
  const result=exploreCareer(all,ev(scores),w);
  assert.equal(result.comparableCount,7);assert.equal(result.probability,null);
  const bands=careerScoreBands(result);
  assert.equal(bands.length,1);assert.equal(bands[0].rank,1);assert.equal(bands[0].rows.length,7);
  assert.equal(bands[0].score,50);counts.ties++;
 }
 return {mode:'SYNTHETIC_TECHNICAL_ONLY',algorithm:CAREER_EXPLORATION_VERSION,counts,checks:Object.values(counts).reduce((a,b)=>a+b,0),limitations:['Counts are grid checks, not independent student profiles.','Formula correctness is not validity of the rubric or accuracy of career advice.','No real student data, external AI or Firestore.']};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)console.log(JSON.stringify(stressACMA(),null,2));
