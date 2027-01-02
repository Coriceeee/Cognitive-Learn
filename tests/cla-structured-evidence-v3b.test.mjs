import test from 'node:test';
import assert from 'node:assert/strict';
import { tuitionEvidence, findTuitionEvidence, tuitionStatusLabel, structuredEvidenceSummary } from '../src/data/structuredAdmissionEvidence.ts';
import { buildSourcedTuitionScenario, tuitionIdFromSearch } from '../src/lib/sourcedTuitionScenario.ts';
const hcmusAdded = {"7420201": 38600000, "7420201_DKD": 54600000, "7440102_DKD": 50800000, "7440107": 38600000, "7440107_DKD": 50800000, "74401a1": 38600000, "7440112": 38600000, "7440112_DKD": 58900000, "7440122": 38600000, "7440122_DKD": 54600000, "7440201": 32600000, "7440206": 38600000, "7440228": 32600000, "7440228_DKD": 45000000, "7440301": 32600000, "7440301_DKD": 54600000, "7460101": 40500000, "7460112": 40500000, "7460112_DKD": 50800000, "7460117": 40500000, "7460117_DKD": 50800000, "7460201": 40500000, "7510401_DKD": 59800000, "7510402": 40500000, "7510402_DKD": 54600000, "7510406": 32600000, "7520207": 40500000, "75202a1": 40500000, "7520207_DKD": 49000000, "7520403": 37000000, "7520403_DKD": 50800000, "7520501": 32600000, "7850101": 32600000};
const ctuExpected = {"7220201": 28630000, "7220201C": 44000000, "7220201H": 28630000, "7340101": 28630000, "7340101C": 44000000, "7340101H": 28630000, "7340301": 28630000, "7340301S": 28630000, "7460108": 32750000, "7480101": 33400000, "7480103": 33400000, "7480107": 33400000, "7480201": 33400000, "7480201C": 44000000, "7480201H": 33400000, "7480202": 33400000, "7510605": 32750000, "7510605S": 32750000};
const q = {institutionId:'ctu',cohortYear:2026,academicStartYear:2026,programme:'7480201H'};
test('HCMUS expansion preserves every added source amount, withholds anomalous code',()=>{
 const rows=tuitionEvidence.filter(r=>r.institutionId==='hcmus');
 assert.equal(rows.length,43);
 assert.deepEqual(Object.fromEntries(rows.filter(r=>Object.hasOwn(hcmusAdded,r.programme)).map(r=>[r.programme,r.amount])),hcmusAdded);
 for(const programme of ['74240102','7440102','7440102_NN']) assert.equal(findTuitionEvidence({...q,institutionId:'hcmus',programme}),null);
});
test('CTU annual averages preserve campus/programme suffix and source values',()=>{
 const rows=tuitionEvidence.filter(r=>r.institutionId==='ctu');
 assert.deepEqual(Object.fromEntries(rows.map(r=>[r.programme,r.amount])),ctuExpected);
 assert.ok(rows.every(r=>r.cohortYear===2026&&r.academicStartYear===2026&&r.status==='PUBLISHED_ANNUAL_AVERAGE'&&r.currency==='VND'&&r.unit==='ACADEMIC_YEAR'));
 assert.match(tuitionStatusLabel('PUBLISHED_ANNUAL_AVERAGE'),/Bình quân năm.*tín chỉ/);
 assert.match(findTuitionEvidence(q).programmeLabel,/Hậu Giang/);
 assert.match(findTuitionEvidence({...q,programme:'7340301S'}).programmeLabel,/Sóc Trăng/);
});
test('source ids and exact scope are unique and do not imply later academic years',()=>{
 const rows=tuitionEvidence;
 assert.equal(rows.length,69); assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
 assert.equal(new Set(rows.map(r=>JSON.stringify([r.institutionId,r.cohortYear,r.academicStartYear,r.programme]))).size,rows.length);
 for(const change of [{cohortYear:2027},{academicStartYear:2027},{programme:'7480201S'},{institutionId:'hcmus'}]) assert.equal(findTuitionEvidence({...q,...change}),null);
 assert.ok(rows.every(r=>Number.isSafeInteger(r.amount)&&r.amount>0&&r.sourceUrl.startsWith('https://')));
});
test('CTU average is usable only as selected reference without aid or draft writes',()=>{
 const id=findTuitionEvidence(q).id;
 const a=Object.freeze({budget:'90000000',living:'24000000',other:'3000000',tuitionCap:'35000000',stressPercent:15,tuition:'1',confirmedAid:'5000000'});
 assert.equal(tuitionIdFromSearch('?tuitionEvidence='+encodeURIComponent(id)),id);
 const r=buildSourcedTuitionScenario(id,a);
 assert.equal(r.status,'READY'); assert.equal(r.evidence.status,'PUBLISHED_ANNUAL_AVERAGE'); assert.equal(r.total,60400000);
 assert.equal(r.rows[0].remaining,29600000); assert.equal(r.rows[1].net,64450000);
 assert.equal(r.aidAssumption,'EXCLUDED_FROM_COMPARISON'); assert.equal(a.tuition,'1');
 assert.equal(structuredEvidenceSummary().autoAppliedTuition,0); assert.equal(structuredEvidenceSummary().autoPromotedEligibility,0);
});
