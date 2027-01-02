import test from 'node:test';import assert from 'node:assert/strict';import {audit,foldName,adapt,assertVocationalParity,SOURCE_INPUTS} from '../tools/cla_audit_four_sources.mjs';
const row=(id,source,name,code=null)=>({id,source,name,code});
test('fold Vietnamese accents and punctuation, retain campus distinction',()=>{assert.equal(foldName('ĐẠI HỌC A – B'),foldName('Dai hoc A B'));assert.notEqual(foldName('Đại học A'),foldName('Đại học A - phân hiệu B'));});
test('four namespaces, no merging',()=>{const r=audit([row('1','MOET','Trường A','X'),row('2','PUBLIC','TRƯỜNG A','X'),row('3','QCVN2025','Trường A'),row('4','HCM_GDNN','Trường B')]);assert.equal(r.summary.sourceRecords,4);assert.equal(r.groups[0].records.length,3);assert.equal(r.summary.singletonRecords,1);assert.equal(r.summary.verifiedLinks,0);assert.equal(r.summary.distinctActiveInstitutions,null);assert.equal(r.repeatedCodes.length,0);});
test('same source ambiguity and repeated code surfaced',()=>{const r=audit([row('1','MOET','A','X'),row('2','MOET','A','X'),row('3','PUBLIC','A','X')]);assert.equal(r.groups[0].ambiguousWithinSource,true);assert.equal(r.repeatedCodes.length,1);});
test('duplicate id and blank name fail closed',()=>{assert.throws(()=>audit([row('1','MOET','A'),row('1','PUBLIC','B')]));assert.throws(()=>audit([row('1','MOET',' ')]));});
test('same-source name only group does not claim cross-source',()=>{const r=audit([row('1','MOET','A'),row('2','MOET','A')]);assert.equal(r.summary.crossSourceGroups,0);assert.equal(r.summary.withinSourceOnlyGroups,1);});
test('adapt preserves provenance and pending state; refuses count or approval mismatch',()=>{const m={nationalAdmissionUnits2026:[{sourceRow:1,code:'A',name:'A'}],nationalAdmissionUnitSource:{snapshotEntries:1,url:'https://example.org'}};const p={publicDirectoryRows:[],publicDirectorySource:{sourceUrl:'https://example.org'}};const v={vocationalRows:[{id:'1',source:'HCM_GDNN',name:'B',sourceUrl:'https://example.org/b',reviewStatus:'PENDING_REVIEW',admissionEligibility:null}],vocationalMeta:{sourceRecords:1,qcvnRows:0,hcmRows:1,hcmReported:2,hcmCountMatches:false}};const r=adapt(m,p,v);assert.equal(r.summary.sourceRecords,2);assert.equal(r.summary.hcmCountMatches,false);assert.equal(r.singletons.find(x=>x.source==='HCM_GDNN').sourceUrl,'https://example.org/b');assert.throws(()=>adapt(m,p,{...v,vocationalMeta:{...v.vocationalMeta,sourceRecords:2}}));assert.throws(()=>adapt(m,p,{...v,vocationalRows:[{...v.vocationalRows[0],reviewStatus:'VERIFIED'}]}));});

test('four-source audit fingerprints offline source, shared metadata, loader and all browser shards',()=>{
 assert.equal(SOURCE_INPUTS.length,9);
 assert.equal(new Set(SOURCE_INPUTS).size,9);
 for(const f of ['vocationalCP153/meta.ts','loadVocationalDirectoryCP153.ts',...['01','02','03','04'].map(n=>'vocationalCP153/part-'+n+'.ts')])assert.ok(SOURCE_INPUTS.includes(f));
});
test('offline/browser parity rejects altered rows, order and metadata without publishing',()=>{
 const offline={vocationalRows:[{id:'a',name:'A'},{id:'b',name:'B'}],vocationalMeta:{sourceRecords:2}};
 assert.doesNotThrow(()=>assertVocationalParity(offline,structuredClone(offline)));
 for(const browser of [
  {...offline,vocationalRows:[...offline.vocationalRows].reverse()},
  {...offline,vocationalRows:[{id:'a',name:'changed'},offline.vocationalRows[1]]},
  {...offline,vocationalMeta:{sourceRecords:3}},
 ])assert.throws(()=>assertVocationalParity(offline,browser),/snapshot mismatch/);
});
