'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');

test('CP143 rules candidate extends the frozen CP142 candidate without editing its baseline',()=>{
  const rules=read('firestore.rules.CANDIDATE_CP143');
  const previous=read('firestore.rules.CANDIDATE_CP142');
  assert.match(rules,/match \/exam_calendars\/\{uid\}/);
  assert.match(rules,/match \/student_preferences\/\{uid\}/);
  assert.match(rules,/match \/advisor_conversations\/\{uid\}\/turns\/\{turnId\}/);
  assert.match(rules,/function validExamCalendar\(uid\)/);
  assert.match(rules,/function validStudentPreferences\(uid\)/);
  assert.match(rules,/function validAdvisorTurn\(uid\)/);
  const addedCP143=rules.slice(rules.indexOf('    // CP143:'),rules.indexOf('    // CP142:'));
  const cp140Start=rules.indexOf('    // CP140 — one owner-scoped immutable NOESIS document');
  const systemStart=rules.indexOf('    match /system_health/{document} {',cp140Start);
  const addedCP140=rules.slice(cp140Start,systemStart);
  const cp140Baseline=read('firestore.rules.CANDIDATE_CP140');
  const baselineStart=cp140Baseline.indexOf('    // CP140 — one owner-scoped immutable NOESIS document');
  const baselineEnd=cp140Baseline.indexOf('    match /system_health/{document} {',baselineStart);
  assert.equal(addedCP140,cp140Baseline.slice(baselineStart,baselineEnd));
  assert.equal(rules.replace(addedCP143,'').replace(addedCP140,''),previous);
});

test('CP143 calendar, preferences and chat rules are owner-scoped, bounded and consent-gated',()=>{
  const rules=read('firestore.rules.CANDIDATE_CP143');
  assert.match(rules,/allow get: if selfAcademicOwner\(uid\)/);
  assert.match(rules,/allow list: if false/);
  assert.match(rules,/data\.events\.size\(\) <= 20/);
  assert.match(rules,/validExamReminder\(events\[19\]\)/);
  assert.match(rules,/validGuideModuleList\(guide\.visitedModules\)/);
  assert.match(rules,/data\.question\.size\(\) <= 1500/);
  assert.match(rules,/data\.answer\.size\(\) <= 4000/);
  assert.match(rules,/request\.query\.limit <= 50/);
  assert.match(rules,/resource\.data\.status == 'PENDING'/);
});

test('CP143 emulator is isolated to loopback, fixed demo project and candidate Rules only',()=>{
  const config=JSON.parse(read('firebase.emulator.cp143.json'));
  assert.equal(config.firestore.rules,'firestore.rules.CANDIDATE_CP143');
  assert.equal(config.emulators.firestore.host,'127.0.0.1');
  assert.equal(config.emulators.firestore.port,8087);
  assert.equal(config.emulators.ui.enabled,false);
  const gate=read('tools/firestoreSecurityGateCP143.cjs');
  assert.match(gate,/demo-cla-cp143-user-data/);
  assert.match(gate,/firestore.rules.CANDIDATE_CP143/);
  assert.match(gate,/productionDeploymentPerformed: false/);
  assert.doesNotMatch(gate,/firebase deploy/);
});


test('CP143 user preferences and guided-tour state use the current seven product module IDs',()=>{
  const rules=read('firestore.rules.CANDIDATE_CP143');
  const preferences=read('src/lib/studentPreferencesRepository.ts');
  const tour=read('src/components/common/StudentGuidedTour.tsx');
  const nav=read('src/components/common/ModuleSectionNav.tsx');
  const ids=['origo','noesis','atlas','pronoia','evidentia','praxis','haven'];
  for(const id of ids){
    assert.ok(preferences.includes(`"${id}"`),id);
    assert.ok(tour.includes(`brand: "${id.toUpperCase()}"`),id);
    assert.ok(rules.includes(`'${id}'`),id);
  }
  for(const brand of ['ORIGO','NOESIS','ATLAS','PRONOIA','EVIDENTIA','PRAXIS'])
    assert.ok(nav.includes(`brandName: "${brand}"`),brand);
  assert.ok(nav.includes('brandName: "HAVEN"'));
  assert.doesNotMatch(tour,/brand: "SEED"|brand: "LUMEN"|brand: "ORION"|brand: "PULSE"/);
});


test('Firebase deployment config points to the reviewed CP143 Rules without candidate drift',()=>{
  const config=JSON.parse(read('firebase.json'));
  assert.equal(config.firestore?.rules,'firestore.rules');
  assert.equal(read('firestore.rules'),read('firestore.rules.CANDIDATE_CP143'));
});
