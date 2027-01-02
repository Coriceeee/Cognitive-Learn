import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createAdmissionSession, fillMissingAdmissionInputs, sameAdmissionSession } from '../src/lib/admissionSessionState.ts';
import { parseConditionInput } from '../src/lib/admissionConditionInput.ts';
const record=createAdmissionSession({graduationYear:'2027',examYear:'2027',vsatYear:'2026'},2027);
test('shared years are explicitly declared, canonical, partial and exact-year',()=>{
 assert.deepEqual(createAdmissionSession({examYear:' 2027 ',vsatYear:''},2027),{year:2027,origin:'SELF_REPORTED_ASSUMPTIONS',values:{examYear:'2027'}});
 for(const input of [{},{wishRank:'1'},{examYear:'0'},{examYear:'2027.0'},{examYear:2027},{unknown:'2027'}]) assert.equal(createAdmissionSession(input,2027),null);
 assert.equal(createAdmissionSession({examYear:'2027'},2026),null);
 assert.equal(parseConditionInput('wishRank','5'),5);
});
test('explicit import fills only missing applicable fields and preserves manual values',()=>{
 const current=Object.freeze({examYear:'2026',graduationYear:'',wishRank:'3'});
 assert.deepEqual(fillMissingAdmissionInputs(record,2027,['graduationYear','examYear'],current),{examYear:'2026',graduationYear:'2027',wishRank:'3'});
 assert.deepEqual(fillMissingAdmissionInputs(record,2027,['wishRank'],{}),{});
 assert.deepEqual(fillMissingAdmissionInputs(record,2026,['examYear'],{}),{});
 assert.deepEqual(fillMissingAdmissionInputs(record,2027,['vsatYear'],{vsatYear:'invalid'}),{vsatYear:'invalid'});
 assert.deepEqual(fillMissingAdmissionInputs(null,2027,['examYear'],{}),{});
 assert.equal(current.graduationYear,'');
});
test('owner and generation must both match current auth; logout and stale same-UID callbacks fail',()=>{
 const a={uid:'a',generation:1};
 assert.equal(sameAdmissionSession(a,a,'a'),true);
 for(const [b,uid] of [[{uid:'b',generation:1},'b'],[{uid:'a',generation:2},'a'],[a,undefined],[null,'a']]) assert.equal(sameAdmissionSession(a,b,uid),false);
});
test('provider scope and worksheet contract remain session-only with explicit import and no verdict',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const provider=read('src/page/seed/hooks/AdmissionSessionProvider.tsx');
 const ui=read('src/page/atlas/components/EligibilityComparisonPanel.tsx');
 const origo=read('src/page/origo/AdmissionSessionPanel.tsx');
 assert.match(provider,/onAuthStateChanged/);assert.match(provider,/sameAdmissionSession\(owner,active.current,auth.currentUser\?\.uid\)/);
 assert.match(provider,/setSession\(\{owner,record:null\}\)/);assert.match(provider,/mounted=false; invalidate\(\); stop\(\)/);
 assert.match(read('src/page/seed/hooks/StudentProfileProvider.tsx'),/<AdmissionSessionProvider>\{children\}<\/AdmissionSessionProvider>/);
 assert.match(read('src/page/origo/OrigoPage.tsx'),/<AdmissionSessionPanel\s*\/>/);
 assert.match(ui,/key=\{session\?\.sessionKey \?\? 'no-session'\}/);
 assert.match(ui,/onClick=\{\(\)=>\{setInputs\(previous=>fillMissingAdmissionInputs/);
 assert.match(ui,/setConfirmed\(false\)/);assert.match(ui,/option && confirmed \? compareSelfReportedConditions/);
 assert.match(origo,/Xác nhận cho phiên hiện tại/);assert.match(origo,/tải lại trang sẽ mất/);
 for(const source of [provider,ui,origo]) assert.doesNotMatch(source,/localStorage|sessionStorage|setDoc|addDoc|updateDoc|runTransaction|fetch\(/);
});
