import test from 'node:test';
import assert from 'node:assert/strict';
import {stressACMA} from '../research/acma/stress.mjs';
import {rankRows,tieHitBounds,evaluate,PROTOCOL} from '../research/acma/replay.mjs';
test('ACMA independent grid: all nine groups, weights, valid zero, missing, invalid and ties',()=>{
 const r=stressACMA();assert.equal(r.counts.formula,2475);assert.equal(r.counts.ties,11);assert.ok(r.checks>2475);
});
test('tie bounds include unavoidable hit, possible hit and impossible hit',()=>{
 const r=rankRows([{id:'a',score:10},{id:'b',score:9},{id:'c',score:9},{id:'d',score:9}],'score');
 assert.deepEqual(tieHitBounds(r,['a'],3),{min:1,max:1});
 assert.deepEqual(tieHitBounds(r,['d'],3),{min:0,max:1});
 assert.deepEqual(tieHitBounds(r,['b','c'],3),{min:1,max:1});
 assert.deepEqual(tieHitBounds(r,['z'],3),{min:0,max:0});
 assert.equal(tieHitBounds(r,['a'],5),null);
});
test('unmapped expert labels reported separately from ranking and no consensus',()=>{
 const c={id:'P001',ratings:{technology:2,engineering:2,health:2,education:4},scores:{math:5,informatics:5,physics:5,biology:5,chemistry:5},combine:true,interestWeight:50,reference:[['education'],['education']]};
 const r=evaluate({protocol:PROTOCOL,mode:'SYNTHETIC',authorized:false,sameTermConfirmed:true,cases:[c]});
 assert.equal(r.referenceDiagnostics.unmappedReferenceCases,1);
 assert.equal(r.referenceDiagnostics.coverage.M3.noReferenceReachable,1);
 assert.equal(r.referenceDiagnostics.coverage.M1.anyReferenceReachable,1);
 assert.equal(r.referenceDiagnostics.pairedTieBounds.M3.hitAt3.lower,0);
 assert.equal(r.commonSupportMetrics.M3.hitAt3,0);
});
test('no paired support keeps tie bounds null',()=>{
 const c={id:'P001',ratings:{},scores:{},combine:false,interestWeight:null,reference:[['law'],['technology']]};
 const r=evaluate({protocol:PROTOCOL,mode:'SYNTHETIC',authorized:false,sameTermConfirmed:true,cases:[c]});
 assert.deepEqual(r.referenceDiagnostics.pairedTieBounds.M3.hitAt3,{n:0,lower:null,upper:null,ambiguousCases:0});
 assert.equal(r.referenceDiagnostics.pairedDeltaBounds.M0.lower,null);
});
