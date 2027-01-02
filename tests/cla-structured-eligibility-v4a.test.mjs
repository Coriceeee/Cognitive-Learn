import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {conditionOptions, compareSelfReportedConditions, parseConditionInput} from '../src/lib/structuredEligibilityComparison.ts';
const banking={institutionId:'hvnh',admissionYear:2027,scope:'REGULAR_UNDERGRAD',method:'PTXT2'};
const teacher={institutionId:'qnu',admissionYear:2027,scope:'TEACHER_TRAINING',method:'PROGRAMME_WIDE'};
test('only four source contexts are exposed; no historical year fallback',()=>{
 const options=conditionOptions(2027);assert.equal(options.length,4);
 assert.equal(new Set(options.map(x=>x.id)).size,4);
 assert.deepEqual(options.find(x=>x.context.method==='PTXT2').fields,['graduationYear','examYear']);
 assert.deepEqual(conditionOptions(2026),[]);
});
test('explicit text validation preserves missing and rejects malformed input',()=>{
 for(const raw of ['', ' ', '0', '2027.0','2e3','2027abc',2027,null,undefined,'1899','2101']) assert.equal(parseConditionInput('examYear',raw),undefined);
 assert.equal(parseConditionInput('examYear','2027'),2027);
 for(const raw of ['0','1001','1.5','-1','001']) assert.equal(parseConditionInput('wishRank',raw),undefined);
 assert.equal(parseConditionInput('wishRank','5'),5);
});
test('all checked conditions matching still never grants overall eligibility',()=>{
 const input=Object.freeze({graduationYear:'2026',examYear:'2027'});
 const r=compareSelfReportedConditions(Object.freeze(banking),input);
 assert.deepEqual(r.counts,{checked:2,matches:2,nonmatches:0,unknown:0});
 assert.equal(r.overallEligibility,'NOT_ASSESSED');assert.equal(r.inputOrigin,'SELF_REPORTED_ASSUMPTIONS');
 assert.ok(r.rows.every(x=>x.rule.sourceUrl.startsWith('https://hvnh.edu.vn/')&&x.rule.locator));
 assert.deepEqual(input,{graduationYear:'2026',examYear:'2027'});
});
test('unknown and nonmatching are distinct; no unrelated field inference',()=>{
 assert.deepEqual(compareSelfReportedConditions(banking,{graduationYear:'2025',vsatYear:'2027'}).counts,{checked:2,matches:0,nonmatches:1,unknown:1});
 assert.deepEqual(compareSelfReportedConditions({...banking,method:'PTXT3'},{examYear:'2027'}).counts,{checked:1,matches:0,nonmatches:0,unknown:1});
 assert.equal(compareSelfReportedConditions(teacher,{wishRank:'6'}).rows[0].status,'DOES_NOT_MATCH_CHECKED_CONDITION');
});
test('wrong institution, scope, method or year yields no rule, not an eligibility verdict',()=>{
 for(const change of [{institutionId:'ctu'},{scope:'TEACHER_TRAINING'},{method:'INVALID'},{admissionYear:2026}]) {
  const r=compareSelfReportedConditions({...banking,...change},{examYear:'2027',graduationYear:'2027'});
  assert.equal(r.rows.length,0);assert.equal(r.overallEligibility,'NOT_ASSESSED');
 }
});
test('UI mounts a temporary explicit worksheet and resets when scope/year/input changes',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const ui=read('src/page/atlas/components/EligibilityComparisonPanel.tsx');
 assert.match(ui,/setSelected\(event.target.value\); clear\(\)/);
 assert.match(ui,/setInputs\(previous => .*setConfirmed\(false\)/);
 assert.match(ui,/option && confirmed \? compareSelfReportedConditions/);
 assert.match(ui,/Không lưu thông tin vừa nhập/);
 assert.doesNotMatch(ui,/localStorage|sessionStorage|setDoc|addDoc|updateDoc|fetch\(/);
 assert.match(read('src/page/atlas/components/StructuredAdmissionEvidencePanel.tsx'),/EligibilityComparisonPanel key=\{year\} year=\{year\}/);
 assert.match(read('src/page/origo/OrigoPage.tsx'),/\/atlas\/vietnam#atlas-eligibility-check/);
});
