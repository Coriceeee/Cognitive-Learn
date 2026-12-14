'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');

test('CP142 Rules candidate is separate from frozen CP21 and CP31 baselines',()=>{
  const candidate=read('firestore.rules.CANDIDATE_CP142');
  const cp21=read('firestore.rules.CANDIDATE_CP21');
  const cp31=read('firestore.rules.CANDIDATE');
  assert.match(candidate,/match \/atlas_aspiration_drafts\/\{uid\}/);
  assert.doesNotMatch(cp21,/atlas_aspiration_drafts/);
  assert.doesNotMatch(cp31,/atlas_aspiration_drafts/);
});

test('CP142 aspiration draft rules are owner-scoped, revisioned and bounded',()=>{
  const rules=read('firestore.rules.CANDIDATE_CP142');
  assert.match(rules,/function validAspirationDraftData\(\)/);
  assert.match(rules,/data\.schema == 'cla-atlas-aspiration-draft-v1'/);
  assert.match(rules,/data\.year == 2026/);
  assert.match(rules,/data\.entries\.size\(\) <= 15/);
  assert.match(rules,/allow get: if selfAcademicOwner\(uid\)/);
  assert.match(rules,/allow list: if false/);
  assert.match(rules,/allow create: if ownerRecord\(uid\) && validDraftCreate\(\) && validAspirationDraftData\(\)/);
  assert.match(rules,/allow update: if ownerRecord\(uid\) && validDraftUpdate\(\) && validAspirationDraftData\(\)/);
  assert.match(rules,/allow delete: if selfAcademicOwner\(uid\)/);
});

test('CP142 emulator is fixed to a local demo project, candidate rules and disabled UI',()=>{
  const config=JSON.parse(read('firebase.emulator.cp142.json'));
  assert.equal(config.firestore.rules,'firestore.rules.CANDIDATE_CP142');
  assert.equal(config.emulators.firestore.host,'127.0.0.1');
  assert.equal(config.emulators.firestore.port,8086);
  assert.equal(config.emulators.ui.enabled,false);
  const gate=read('tools/firestoreSecurityGateCP142.cjs');
  assert.match(gate,/demo-cla-cp142-security/);
  assert.match(gate,/firestore.rules.CANDIDATE_CP142/);
  assert.match(gate,/productionDeploymentPerformed: false/);
  assert.doesNotMatch(gate,/firebase deploy/);
});
