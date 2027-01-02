import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseAnnualBudgetAmount} from '../src/lib/annualBudgetScenario.ts';
import {buildSourcedTuitionScenario,tuitionIdFromSearch} from '../src/lib/sourcedTuitionScenario.ts';
const id='uit:2025:STANDARD:2027';
const draft=Object.freeze({budget:'90000000',living:'24000000',other:'3000000',tuitionCap:'50000000',stressPercent:15,tuition:'1',confirmedAid:'9000000',possibleAid:'2000000'});
test('VND parser accepts integers and genuine zero; rejects blank, malformed and out of range',()=>{
 for(const [s,n] of [['0',0],[' 47000000 ',47000000],['1000000000000',1e12]]) assert.equal(parseAnnualBudgetAmount(s),n);
 for(const s of ['', ' ', '1.5','1e6','-1','+1','1,000','\\d', '1000000000001',null,0]) assert.ok(Number.isNaN(parseAnnualBudgetAmount(s)));
});
test('exact source year and programme, no substitution',()=>{
 assert.equal(buildSourcedTuitionScenario(id,draft).evidence.amount,47000000);
 assert.equal(buildSourcedTuitionScenario('uit:2025:ADVANCED:2027',draft).evidence.amount,60000000);
 for(const bad of ['uit:2027:STANDARD:2027','uit:2025:STANDARD:2029','uit:2025:OTHER:2027','']) assert.equal(buildSourcedTuitionScenario(bad,draft).status,'NO_SOURCE');
});
test('preview reuses budget engine and does not carry over manual tuition or aid',()=>{
 const r=buildSourcedTuitionScenario(id,draft);
 assert.equal(r.status,'READY'); assert.equal(r.total,74000000); assert.equal(r.rows.length,2);
 assert.equal(r.rows[0].net,74000000); assert.equal(r.rows[0].remaining,16000000);
 assert.equal(r.rows[1].net,78050000); assert.equal(r.rows[1].remaining,11950000);
 assert.equal(r.tuitionCapStatus,'WITHIN'); assert.equal(r.aidAssumption,'EXCLUDED_FROM_COMPARISON');
 assert.equal(draft.tuition,'1'); assert.equal(draft.confirmedAid,'9000000'); assert.equal(draft.possibleAid,'2000000');
});
test('missing or invalid assumptions abstain and zero remains valid',()=>{
 for(const patch of [{budget:''},{living:''},{other:'bad'},{tuitionCap:'-1'},{stressPercent:101}]) assert.equal(buildSourcedTuitionScenario(id,{...draft,...patch}).status,'INCOMPLETE_OR_INVALID_INPUT');
 const r=buildSourcedTuitionScenario(id,{budget:'0',living:'0',other:'0',tuitionCap:'0',stressPercent:0});
 assert.equal(r.status,'READY'); assert.equal(r.rows[0].remaining,-47000000); assert.equal(r.tuitionCapStatus,'EXCEEDS');
 assert.equal(buildSourcedTuitionScenario(id,{...draft,tuitionCap:''}).tuitionCapStatus,'UNKNOWN');
});
test('URL resolves only one exact source id',()=>{
 assert.equal(tuitionIdFromSearch('?tuitionEvidence='+encodeURIComponent(id)),id);
 for(const query of ['','?tuitionEvidence=bad','?tuitionEvidence='+id+'&tuitionEvidence='+id,'?tuitionEvidence='+id+'x']) assert.equal(tuitionIdFromSearch(query),'');
});
test('UI keeps explicit confirmation separate from draft writes and uses shared VND parser',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const parent=read('src/page/haven/HavenBudgetScenario.tsx'), child=read('src/page/haven/SourcedTuitionPreview.tsx'), atlas=read('src/page/atlas/components/StructuredAdmissionEvidencePanel.tsx'), schema=read('src/lib/havenDraftSchema.ts');
 assert.match(parent,/const read = parseAnnualBudgetAmount/); assert.match(schema,/const amount = parseAnnualBudgetAmount\(raw\)/);
 assert.match(parent,/<SourcedTuitionPreview value=\{value\}/); assert.doesNotMatch(parent,/useState/);
 assert.match(child,/confirmed === selected/); assert.match(child,/onClick=\{\(\) => setConfirmed\(selected\)\}/); assert.doesNotMatch(child,/saveDraft|onChange\(\{|localStorage|sessionStorage/);
 assert.match(atlas,/\/pronoia\/finance\?tuitionEvidence=/);
});
