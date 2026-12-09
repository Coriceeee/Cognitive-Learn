import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createJourneyCycle, appendJourneyCheckIn, reassessJourneyCycle } from '../src/lib/closedLoopJourney.ts';
import { assessJourneySnapshot } from '../src/lib/journeySnapshotGate.ts';
import { buildStudentJourneyHandoff } from '../src/lib/studentJourneyBridge.ts';

const uid = 'student_cp70_A';
const NOW = '2026-11-22T06:00:00.000Z';
const mk = () => ({ ...createJourneyCycle({ id: 'cycle_cp70_001', scenarioId: 'focused',
  scenarioTitle: 'Tập trung', targetMajor: 'Kỹ thuật', subjects: [
    { key: 'math', label: 'Toán', baseline: 6, target: 8 },
  ], plannedWeeklyHours: 12, weeksLeft: 8, startedAt: NOW }), userId: uid });
const meta = { fromCache: false, hasPendingWrites: false };
const record = (data, id = data.id) => [{ id, data }];
const file = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const handoff = (overrides = {}) => buildStudentJourneyHandoff({
  uid, signedOut: false, status: 'empty', fromServer: true, hasProfile: true, latest: null, ...overrides,
});

test('CP70.01 cached snapshots cannot publish cycles, even if all records are otherwise valid', () => {
  assert.deepEqual(assessJourneySnapshot(uid, record(mk()), { fromCache: true, hasPendingWrites: false }),
    { state: 'WAITING_FOR_SERVER', cycles: [] });
});
test('CP70.02 pending Firestore local writes cannot publish cycles as server-confirmed', () => {
  assert.deepEqual(assessJourneySnapshot(uid, record(mk()), { fromCache: false, hasPendingWrites: true }),
    { state: 'WAITING_FOR_SERVER', cycles: [] });
});
test('CP70.03 confirmed empty server snapshot is distinguishable from empty cache', () => {
  assert.equal(assessJourneySnapshot(uid, [], meta).state, 'VERIFIED_EMPTY');
  assert.equal(assessJourneySnapshot(uid, [], { ...meta, fromCache: true }).state, 'WAITING_FOR_SERVER');
});
test('CP70.04 owner mismatch fails closed and drops the full batch', () => {
  const value = mk();
  assert.equal(assessJourneySnapshot('student_cp70_B', record(value), meta).state, 'INVALID');
  assert.equal(assessJourneySnapshot(uid, [record(value)[0], record({ ...value, userId: 'student_cp70_B', id: 'cycle_cp70_002' })[0]], meta).cycles.length, 0);
});
test('CP70.05 document ID and payload ID must agree', () => {
  assert.equal(assessJourneySnapshot(uid, record(mk(), 'other_document_id'), meta).state, 'INVALID');
});
test('CP70.06 tampered cycle fields and missing owner do not become a student journey', () => {
  assert.equal(assessJourneySnapshot(uid, record({ ...mk(), userId: undefined }), meta).state, 'INVALID');
  assert.equal(assessJourneySnapshot(uid, record({ ...mk(), checkIns: 'fake' }), meta).state, 'INVALID');
});
test('CP70.07 server-confirmed valid document is available without changing observed grades', () => {
  const cycle = mk();
  const r = assessJourneySnapshot(uid, record(cycle), meta);
  assert.equal(r.state, 'VERIFIED');
  assert.equal(r.cycles[0].subjects[0].baseline, 6);
  assert.equal(r.cycles[0].status, 'ACTIVE');
});
test('CP70.08 initial loading does not falsely prompt sign-in or invent progress', () => {
  const r = handoff({ uid: '', status: 'loading', fromServer: false });
  assert.equal(r.phase, 'waiting'); assert.equal(r.primaryHref, null); assert.equal(r.checkIns, null);
});
test('CP70.09 waiting from cache and error never present previous student data', () => {
  for (const scenario of [{ status:'syncing',fromServer:false }, {status:'ready',fromServer:false}, {status:'error',fromServer:false}]) {
    const r = handoff({ ...scenario, latest: mk() });
    assert.equal(r.primaryHref, null);
    assert.equal(r.checkIns, null);
  }
});
test('CP70.10 verified but wrong UID is blocked in navigation handoff as defense-in-depth', () => {
  const r = handoff({ status:'ready', latest: { ...mk(), userId: 'other' } });
  assert.equal(r.phase, 'error'); assert.equal(r.currentModule, null);
});
test('CP70.11 no profile takes student to ORIGO after a server-confirmed read', () => {
  const r = handoff({ hasProfile: false });
  assert.equal(r.phase, 'profile'); assert.equal(r.primaryHref, '/origo/profile');
});
test('CP70.12 empty verified journey starts at Lumen without a fake achievement score', () => {
  const r = handoff();
  assert.equal(r.phase, 'new'); assert.equal(r.primaryHref, '/noesis/forecast');
  assert.equal(r.checkIns, null);
});
test('CP70.13 active plan links to PRAXIS with zero observed check-ins', () => {
  const r = handoff({ status: 'ready', latest: mk() });
  assert.equal(r.phase, 'check-in'); assert.equal(r.checkIns, 0); assert.equal(r.plannedWeeks, 8);
  assert.equal(r.primaryHref, '/praxis/checkin');
  assert.match(r.sourceNote, /tự báo cáo/);
});
test('CP70.14 check-in links to reassessment, without treating self-report as academic progress', () => {
  const cycle = appendJourneyCheckIn(mk(), { id:'check_cp70_01',week:1,actualHours:0,completedActions:0,plannedActions:3,note:'',recordedAt:NOW });
  const r = handoff({ status: 'ready', latest: cycle });
  assert.equal(r.phase, 'reassess'); assert.equal(r.checkIns, 1); assert.equal(r.primaryHref, '/praxis/checkin');
});
test('CP70.15 reviewed plan links to Lumen evidence, without making a probability claim', () => {
  const cycle = appendJourneyCheckIn(mk(), { id:'check_cp70_01',week:1,actualHours:2,completedActions:1,plannedActions:3,note:'',recordedAt:NOW });
  const reviewed = reassessJourneyCycle(cycle, { recordedAt: NOW, observations: [{ key: 'math', score: 7 }], note: '' });
  const r = handoff({ status:'ready', latest:reviewed });
  assert.equal(r.phase, 'reviewed'); assert.equal(r.primaryHref, '/noesis/evidence'); assert.equal(r.checkIns, 1);
  assert.doesNotMatch(JSON.stringify(r), /[Pp]robability|xác suất đậu/);
});
test('CP70.16 hook listens for metadata changes and clears stale cycles before server verification', () => {
  const hook=file('src/lib/useClosedLoopJourney.ts');
  assert.match(hook,/includeMetadataChanges: true/);
  assert.match(hook,/assessJourneySnapshot\(currentUid/);
  assert.match(hook,/decision\.state === "WAITING_FOR_SERVER"[\s\S]*setCycles\(\[\]\)[\s\S]*setStatus\("syncing"\)/);
  assert.match(hook,/auth\.currentUser\?\.uid !== uid \|\| !recentFromServer/);
  assert.match(hook,/previous\.data\(\)\?\.userId !== owner/);
  assert.match(hook,/current\.userId !== owner \|\| current\.id !== cycleId/);
});
test('CP70.17 Orion and Pulse write controls require server-confirmed cycles', () => {
  const panel=file('src/components/journey/ClosedLoopPanel.tsx');
  assert.match(panel,/const canWrite = !journey\.busy && journey\.recentFromServer/);
  assert.match(panel,/journey\.status === "syncing"/);
});
test('CP70.18 student dashboard presents a four-stage plain-language journey while retaining all six workspaces', () => {
  const map=file('src/page/seed/components/LearningCircuit.tsx');
  const student=file('src/page/seed/StudentPage.tsx');
  for (const label of ['Tạo hồ sơ học tập','Hiểu năng lực của bạn','Khám phá ngành và trường','Biến mục tiêu thành kế hoạch']) {
    assert.ok(map.includes(label), label);
  }
  for (const route of ['href:hasProfile&&shouldHoldAnalysis?reviewPath:profilePath','href:!hasProfile?profilePath:shouldHoldAnalysis?reviewPath:"/noesis"','href:"/atlas"','href:"/pronoia"','href="/praxis/checkin"','href="/praxis"','href="/atlas/scholarships"']) {
    assert.ok(map.includes(route), route);
  }
  assert.match(map,/const isChecking = gpaStatus==="loading" \|\| gpaStatus==="syncing"/);
  assert.match(map,/shouldHoldAnalysis/);
  assert.match(map,/reviewPath/);
  assert.match(map, /const activeId:Stage\["id"\]\s*=\s*!hasProfile\s*\|\|\s*shouldHoldAnalysis/);
  assert.match(map, /BẠN LÀM GÌ\?/);
  assert.match(map, /CLA XỬ LÝ GÌ\?/);
  assert.match(map, /CLA xử lý dữ liệu như thế nào/);
  assert.match(map, /Khi nào bạn nên quay lại/);
  assert.match(map, /KHI CẦN/);
  assert.doesNotMatch(map, /\b(?:SEED|LUMEN|ATLAS|ORION|PULSE|HAVEN)\b/);
  assert.match(student, /<LearningCircuit/);
  assert.match(student, /hasProfile=\{hasProfile\}/);
  assert.match(student, /gpaStatus=\{gpaIntegrity\.status\}/);
  assert.match(student, /isAdminPreview &&/);
  assert.match(student, /<ExamHorizon \/>/);
  assert.doesNotMatch(student, /StudentJourneyBridge/);
});

test('CP70.19 a new student can start an ORIGO profile even if journey read is offline', () => {
  const r = handoff({ hasProfile: false, status: 'error', fromServer: false });
  assert.equal(r.phase, 'profile');
  assert.equal(r.primaryHref, '/origo/profile');
  assert.equal(r.checkIns, null);
});


test('CP140-01 malformed metadata cannot verify a snapshot', () => {
  for (const invalid of [
    null,
    undefined,
    {},
    {fromCache: false},
    {fromCache: 0, hasPendingWrites: false},
    {fromCache: false, hasPendingWrites: 'false'}
  ]) {
    assert.deepEqual(
      assessJourneySnapshot(uid, record(mk()), invalid),
      {state:'INVALID', cycles:[]}
    );
  }
});

test('CP140-02 duplicate cycle IDs invalidate the entire batch', () => {
  const row = record(mk())[0];

  assert.deepEqual(
    assessJourneySnapshot(uid, [row,row], meta),
    {state:'INVALID', cycles:[]}
  );
});

test('CP140-03 malformed documents fail closed', () => {
  for (const invalid of [null,undefined,{},42,'bad']) {
    assert.deepEqual(
      assessJourneySnapshot(uid,[invalid],meta),
      {state:'INVALID',cycles:[]}
    );
  }
});

test('CP140-04 rejects unsupported snapshot window', () => {
  const rows = Array.from(
    {length:9}, () => record(mk())[0]
  );

  assert.deepEqual(
    assessJourneySnapshot(uid,rows,meta),
    {state:'INVALID',cycles:[]}
  );
});

test('CP140-05 malformed owners cannot verify data', () => {
  for (const owner of ['   ',42,'x'.repeat(129)]) {
    assert.deepEqual(
      assessJourneySnapshot(owner,record(mk()),meta),
      {state:'INVALID',cycles:[]}
    );
  }
});
