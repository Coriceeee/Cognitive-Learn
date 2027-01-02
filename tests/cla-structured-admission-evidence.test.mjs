import test from 'node:test';
import assert from 'node:assert/strict';
import {tuitionEvidence,findTuitionEvidence,eligibilityCriteria,checkCriterion,historicalAwardEvidence,structuredEvidenceSummary} from '../src/data/structuredAdmissionEvidence.ts';
const fee={institutionId:'uit',cohortYear:2025,academicStartYear:2027,programme:'STANDARD'};
const banking={institutionId:'hvnh',admissionYear:2027,scope:'REGULAR_UNDERGRAD',method:'PTXT2'};
const teacher={institutionId:'qnu',admissionYear:2027,scope:'TEACHER_TRAINING',method:'PROGRAMME_WIDE'};
test('published estimates preserve exact cohort and academic year',()=>{
 assert.equal(findTuitionEvidence(fee).amount,47000000); assert.equal(findTuitionEvidence(fee).status,'PUBLISHED_ESTIMATE');
 assert.equal(findTuitionEvidence({...fee,programme:'ADVANCED'}).amount,60000000);
 assert.equal(findTuitionEvidence({...fee,cohortYear:2027}),null); assert.equal(findTuitionEvidence({...fee,academicStartYear:2029}),null);
 assert.equal(findTuitionEvidence({...fee,institutionId:'hust'}),null); assert.equal(findTuitionEvidence({...fee,programme:'OTHER'}),null);
});
test('source tuition rows reproduce the two published schedules without overlap',()=>{
 assert.equal(tuitionEvidence.filter(r=>r.institutionId==='uit').length,8); assert.equal(new Set(tuitionEvidence.map(r=>r.id)).size,tuitionEvidence.length);
 assert.deepEqual(tuitionEvidence.filter(r=>r.programme==='STANDARD').map(r=>r.amount),[37000000,42000000,47000000,53000000]);
 assert.deepEqual(tuitionEvidence.filter(r=>r.programme==='ADVANCED').map(r=>r.amount),[55000000,60000000,60000000,65000000]);
});
test('banking admission condition is partial and exact by year and method',()=>{
 const id='hvnh:2027:ptxt2:graduation';
 assert.equal(checkCriterion(id,banking,{graduationYear:2026}).status,'MATCHES_CHECKED_CONDITION');
 assert.equal(checkCriterion(id,banking,{graduationYear:2025}).status,'DOES_NOT_MATCH_CHECKED_CONDITION');
 assert.equal(checkCriterion(id,{...banking,admissionYear:2026},{graduationYear:2026}).status,'NOT_APPLICABLE');
 assert.equal(checkCriterion(id,{...banking,method:'PTXT1'},{graduationYear:2026}).status,'NOT_APPLICABLE');
 assert.equal(checkCriterion('hvnh:2027:ptxt2:exam',banking,{examYear:2027}).status,'MATCHES_CHECKED_CONDITION');
});
test('missing or invalid self-reported values never become failed or satisfied criteria',()=>{
 for(const value of [null,undefined,'2027',NaN,0,2026.5,Infinity]) assert.equal(checkCriterion('hvnh:2027:ptxt2:graduation',banking,{graduationYear:value}).status,'UNKNOWN');
 assert.equal(checkCriterion('invalid',banking,{}).status,'NOT_APPLICABLE');
});
test('teacher rank boundaries and programme scope remain exact',()=>{
 const id='qnu:2027:teacher:rank';
 for(const wishRank of [1,5]) assert.equal(checkCriterion(id,teacher,{wishRank}).status,'MATCHES_CHECKED_CONDITION');
 assert.equal(checkCriterion(id,teacher,{wishRank:6}).status,'DOES_NOT_MATCH_CHECKED_CONDITION');
 assert.equal(checkCriterion(id,teacher,{wishRank:0}).status,'UNKNOWN');
 assert.equal(checkCriterion(id,{...teacher,scope:'REGULAR_UNDERGRAD'},{wishRank:1}).status,'NOT_APPLICABLE');
});
test('historical award records are not annual cash or current eligibility',()=>{
 assert.equal(historicalAwardEvidence.length,2);
 assert.ok(historicalAwardEvidence.every(r=>r.cohortYear===2025&&r.coveragePercent===100&&r.unit==='FIRST_SEMESTER_TUITION'&&r.slots===1));
});
test('source identity and no automatic promotion are explicit',()=>{
 const rows=[...tuitionEvidence,...eligibilityCriteria,...historicalAwardEvidence];
 assert.equal(new Set(rows.map(r=>r.id)).size,76);
 assert.ok(rows.every(r=>r.reviewedOn==='2027-01-02'&&['tuyensinh.uit.edu.vn','hvnh.edu.vn','tuyensinh.qnu.edu.vn','tuyensinh.hcmus.edu.vn','tuyensinh.ctu.edu.vn'].includes(new URL(r.sourceUrl).hostname)));
 assert.deepEqual(structuredEvidenceSummary(),{version:'cla-structured-admission-evidence-v3',scope:'PILOT_ONLY',tuitionRows:69,eligibilityCriteria:5,historicalAwardRows:2,autoPromotedEligibility:0,autoAppliedTuition:0,autoAppliedAid:0,nationalDenominator:null});
});
