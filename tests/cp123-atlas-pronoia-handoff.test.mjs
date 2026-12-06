import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createDecisionLedger,
  studentDecisionLedger,
  pinDecisionHandoff,
  checkDecisionHandoff,
  clearDecisionHandoff,
} from '../src/lib/studentDecisionSnapshot.ts';
import {
  stageAdmissionGoal,
  readAdmissionGoal,
  clearAdmissionGoal,
} from '../src/lib/admissionGoalHandoff.ts';

const uid = 'cp123_student_A';
const otherUid = 'cp123_student_B';
const goal = { majorName: 'Công nghệ thông tin', universityName: 'Trường A', majorCode: '7480201', year: 2026 };
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const dependencies = ['profile', 'transcript', 'goal', 'sources'];

test('CP123 requires current profile, transcript, explicit goal and source revisions before an Atlas goal handoff can be pinned', () => {
  const ledger = createDecisionLedger();
  assert.equal(ledger.capture(uid, 'Atlas', dependencies), null);
  ledger.observe(uid, 'profile', 'profile-revision-1');
  ledger.observe(uid, 'transcript', 'transcript-revision-1');
  ledger.observe(uid, 'goal', JSON.stringify(goal));
  assert.equal(ledger.capture(uid, 'Atlas', dependencies), null, 'source revision is mandatory');
  ledger.observe(uid, 'sources', 'atlas-source-revision-2026-01');
  const snapshot = ledger.capture(uid, 'Atlas', dependencies);
  assert.ok(snapshot);
  assert.equal(ledger.check(uid, snapshot, dependencies), 'CURRENT');
  ledger.observe(uid, 'sources', 'atlas-source-revision-2026-02');
  assert.equal(ledger.check(uid, snapshot, dependencies), 'STALE');
});

test('CP123 pinned goal handoff is same-account only and becomes unusable after source or transcript changes', () => {
  studentDecisionLedger.clear();
  clearDecisionHandoff('goal');
  for (const [key, value] of [
    ['profile', 'profile-rev-1'],
    ['transcript', 'transcript-rev-1'],
    ['goal', JSON.stringify(goal)],
    ['sources', 'atlas-source-rev-1'],
  ]) assert.equal(studentDecisionLedger.observe(uid, key, value), true);
  assert.equal(pinDecisionHandoff(uid, 'goal'), true);
  assert.equal(checkDecisionHandoff(uid, 'goal'), 'CURRENT');
  assert.equal(checkDecisionHandoff(otherUid, 'goal'), 'INVALID');
  studentDecisionLedger.observe(uid, 'transcript', 'transcript-rev-2');
  assert.equal(checkDecisionHandoff(uid, 'goal'), 'STALE');
  studentDecisionLedger.clear();
  clearDecisionHandoff('goal');
});

test('CP123 selected admission goal is short-lived, same-UID, and does not persist to browser storage', () => {
  clearAdmissionGoal();
  assert.equal(stageAdmissionGoal(uid, goal, 100), true);
  assert.deepEqual(readAdmissionGoal(uid, 101), goal);
  assert.equal(readAdmissionGoal(otherUid, 102), null);
  assert.equal(stageAdmissionGoal(uid, goal, 200), true);
  assert.equal(readAdmissionGoal(uid, 300200), null);
  const handoff = read('src/lib/admissionGoalHandoff.ts');
  assert.doesNotMatch(handoff, /localStorage|sessionStorage|collection\(|setDoc\(|addDoc\(/);
  clearAdmissionGoal();
});

test('CP123 Atlas asks before transfer and PRONOIA asks again before applying the goal to its editable draft', () => {
  const atlas = read('src/page/atlas/components/AtlasAspirationDraftEditor.tsx');
  const pronoia = read('src/page/orion/OrionPage.tsx');
  const stage = atlas.indexOf('stageAdmissionGoal(uid, item)');
  const confirm = atlas.indexOf("window.confirm('Chuyển mục tiêu sang PRONOIA?");
  const sourcePin = atlas.indexOf('pinDecisionHandoff(uid,"goal")');
  const route = atlas.indexOf("navigateTo('/pronoia/inputs')");
  assert.ok(stage >= 0 && confirm > stage && sourcePin > confirm && route > sourcePin);
  assert.ok(atlas.includes('studentDecisionLedger.observe(uid,"sources",sourceRevision)'));
  assert.ok(atlas.includes('studentDecisionLedger.observe(uid,"goal",JSON.stringify(item))'));
  assert.doesNotMatch(atlas, /Chuyển mục tiêu sang Orion/);
  assert.ok(atlas.includes("if (window.location.pathname !== '/pronoia/inputs') clearAdmissionGoal()"));
  assert.ok(pronoia.includes('setAdmissionGoal(readAdmissionGoal(draftOwnerUid))'));
  assert.ok(pronoia.includes('checkDecisionHandoff(draftOwnerUid,"goal") !== "CURRENT"'));
  assert.ok(pronoia.includes('Dùng mục tiêu này'));
  assert.ok(pronoia.includes('captureAdvisorDecision(draftOwnerUid,{kind:"goal",value:goal})'));
  assert.ok(pronoia.includes('setTargetMajor(nextGoal)'));
  assert.ok(pronoia.includes('clearDecisionHandoff("goal")'));
  const readEffect = pronoia.match(/useEffect\(\(\) => \{[\s\S]*?setAdmissionGoal\(readAdmissionGoal\(draftOwnerUid\)\);[\s\S]*?\}, \[draftOwnerUid\]\);/)?.[0] ?? '';
  assert.ok(readEffect, 'PRONOIA must read the pending goal on owner-scoped mount');
  assert.doesNotMatch(readEffect, /setTargetMajor\(/, 'reading the handoff must not silently overwrite the student draft');
});
