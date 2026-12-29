const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('candidate preserves CP143 and adds only national review',()=>{
 const base=read('firestore.rules.CANDIDATE_CP143'),candidate=read('firestore.rules.CANDIDATE_NATIONAL_REVIEW');
 const start=candidate.indexOf('    // National identity review:'),end=candidate.indexOf('    match /system_health/{document} {',start);
 assert.ok(start>=0&&end>start);assert.equal(candidate.slice(0,start)+candidate.slice(end),base);
 const block=candidate.slice(start,end);assert.ok(block.includes('allow update, delete: if false'));assert.ok(block.includes('data.reviewerUid == request.auth.uid'));assert.ok(block.includes('data.createdAt == request.time'));assert.ok(block.includes("activeRole('admin')"));assert.ok(block.includes('allow read, write: if false'));
});
test('isolated demo emulator only',()=>{
 const cfg=JSON.parse(read('firebase.emulator.national-review.json'));assert.equal(cfg.firestore.rules,'firestore.rules.CANDIDATE_NATIONAL_REVIEW');assert.equal(cfg.emulators.firestore.host,'127.0.0.1');assert.equal(cfg.emulators.ui.enabled,false);
 const gate=read('tools/firestoreSecurityGateNATIONAL_REVIEW.cjs');assert.ok(gate.includes('demo-cla-national-review'));assert.ok(!gate.includes('firebase deploy'));
});

test('published release remains server-only and pinned to the current pointer',()=>{
 const r=read('firestore.rules.CANDIDATE_NATIONAL_REVIEW');
 const b=r.slice(r.indexOf('    // Published identity-only catalogue.'),r.indexOf('    match /system_health/{document} {'));
 assert.ok(b.includes('currentNationalRelease(releaseId)'));assert.ok(b.includes('request.query.limit <= 25'));assert.ok(b.includes('allow write: if false;'));assert.ok(b.includes('allow list, write: if false;'));
});
