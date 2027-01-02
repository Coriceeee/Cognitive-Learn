import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tuitionEvidence, findTuitionEvidence, checkCriterion, tuitionStatusLabel } from '../src/data/structuredAdmissionEvidence.ts';
import { buildSourcedTuitionScenario, tuitionIdFromSearch } from '../src/lib/sourcedTuitionScenario.ts';
const q = {institutionId:'hcmus',cohortYear:2026,academicStartYear:2026,programme:'7480107'};
test('HCMUS source codes and published annual amounts are exact',()=>{
 const r=tuitionEvidence.filter(x=>x.institutionId==='hcmus');
 assert.deepEqual(Object.fromEntries(r.filter(x=>["7420101","7420101_DKD","7460108","7460108_DKD","7480101_TT","7480201_DKD","7480201_NN","7480107","7520402","7140103"].includes(x.programme)).map(x=>[x.programme,x.amount])),{"7420101":38600000,"7420101_DKD":54600000,"7460108":40500000,"7460108_DKD":50800000,"7480101_TT":70000000,"7480201_DKD":49500000,"7480201_NN":40500000,"7480107":40500000,"7520402":32600000,"7140103":35800000});
 assert.ok(r.every(x=>x.cohortYear===2026&&x.academicStartYear===2026&&x.currency==='VND'&&x.unit==='ACADEMIC_YEAR'&&x.status==='PUBLISHED_AMOUNT'));
 assert.equal(tuitionStatusLabel('PUBLISHED_ESTIMATE'),'Dự kiến');
 assert.equal(tuitionStatusLabel('PUBLISHED_AMOUNT'),'Mức công bố trong nguồn');
});
test('no cohort, institution or programme substitution',()=>{
 assert.equal(findTuitionEvidence(q).amount,40500000);
 for(const change of [{institutionId:'uit'},{cohortYear:2027},{academicStartYear:2027},{programme:'STANDARD'},{programme:'7480107_DKD'}]) assert.equal(findTuitionEvidence({...q,...change}),null);
});
test('new source ID reaches existing preview without aid or manual tuition',()=>{
 const id=findTuitionEvidence(q).id;
 assert.equal(tuitionIdFromSearch('?tuitionEvidence='+encodeURIComponent(id)),id);
 const a=Object.freeze({budget:'90000000',living:'24000000',other:'3000000',tuitionCap:'40000000',stressPercent:15,confirmedAid:'1000000',tuition:'1'});
 const r=buildSourcedTuitionScenario(id,a);
 assert.equal(r.status,'READY'); assert.equal(r.total,67500000); assert.equal(r.rows[0].remaining,22500000); assert.equal(r.rows[1].net,71550000); assert.equal(r.tuitionCapStatus,'EXCEEDS'); assert.equal(r.aidAssumption,'EXCLUDED_FROM_COMPARISON'); assert.equal(a.tuition,'1');
});
test('HVNH PTXT1 and V-SAT years are separate conditions, not eligibility decisions',()=>{
 const c={institutionId:'hvnh',admissionYear:2027,scope:'REGULAR_UNDERGRAD',method:'PTXT1'};
 assert.equal(checkCriterion('hvnh:2027:ptxt1:exam',c,{examYear:2027}).status,'MATCHES_CHECKED_CONDITION');
 assert.equal(checkCriterion('hvnh:2027:ptxt1:exam',c,{examYear:2026}).status,'DOES_NOT_MATCH_CHECKED_CONDITION');
 const v={...c,method:'PTXT3'};
 assert.equal(checkCriterion('hvnh:2027:ptxt3:vsat',v,{examYear:2027}).status,'UNKNOWN');
 assert.equal(checkCriterion('hvnh:2027:ptxt3:vsat',v,{vsatYear:2027}).status,'MATCHES_CHECKED_CONDITION');
 assert.equal(checkCriterion('hvnh:2027:ptxt3:vsat',v,{vsatYear:2026}).status,'DOES_NOT_MATCH_CHECKED_CONDITION');
 assert.equal(checkCriterion('hvnh:2027:ptxt3:vsat',c,{vsatYear:2027}).status,'NOT_APPLICABLE');
});
test('both views render source-specific labels and status',()=>{
 for(const p of ['src/page/atlas/components/StructuredAdmissionEvidencePanel.tsx','src/page/haven/SourcedTuitionPreview.tsx']){
  const s=readFileSync(new URL('../'+p,import.meta.url),'utf8');
  assert.match(s,/institutionLabel/);assert.match(s,/programmeLabel/);assert.match(s,/tuitionStatusLabel\(/);
 }
});
