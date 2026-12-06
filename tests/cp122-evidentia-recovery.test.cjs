'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const hook = read('src/lib/useClosedLoopJourney.ts');
const page = read('src/page/evidentia/EvidentiaPage.tsx');
const css = read('src/styles/66-evidentia-passport.css');
const app = read('src/App.tsx');
const access = read('src/components/common/AccessGate.tsx');
const closedLoop = read('src/components/journey/ClosedLoopPanel.tsx');

test('CP122 retries a terminal EVIDENTIA listener error by recreating the owner-scoped server subscription', () => {
  assert.match(hook, /const \[retryVersion, setRetryVersion\] = useState\(0\)/);
  assert.match(hook, /function retry\(\) \{[\s\S]*?archiveGenerationRef\.current\+\+;[\s\S]*?setCycles\(\[\]\);[\s\S]*?setRecentFromServer\(false\);[\s\S]*?setStatus\("loading"\);[\s\S]*?setRetryVersion\(value => value \+ 1\);[\s\S]*?\}/);
  assert.match(hook, /\}, \[retryVersion\]\);/);
  assert.match(hook, /return \{ uid, cycles, olderCycles,[\s\S]*?loadOlder, retry,/);
  assert.match(hook, /auth\.currentUser\?\.uid !== currentUid/);
  assert.match(page, /journey\.status === "error"[\s\S]*?onClick={journey\.retry}/);
  assert.match(page, /journey\.status === "syncing"[\s\S]*?onClick={journey\.retry}/);
  assert.match(page, /Tải lại lịch sử từ máy chủ/);
  assert.match(page, /Thử kết nối lại/);
});

test('EVIDENTIA routes each saved cycle to the next action instead of forcing students to infer the destination', () => {
  assert.ok(page.includes('href={cycle.status === "ACTIVE" ? "/praxis/checkin#cla-closed-loop" : "/pronoia#cla-closed-loop"}'));
  assert.ok(page.includes('Tiếp tục ghi nhận tại PRAXIS'));
  assert.ok(page.includes('Lập chu kỳ tiếp theo tại PRONOIA'));
  assert.match(css, /\.cla-evidentia-record__actions/);
  assert.match(css, /\.cla-evidentia-recovery/);
});

test('PRAXIS uses the same retry path for syncing and terminal read errors', () => {
  assert.match(closedLoop, /journey\.status === "syncing"[\s\S]*?onClick={journey\.retry}/);
  assert.match(closedLoop, /journey\.status === "error"[\s\S]*?onClick={journey\.retry}/);
  assert.match(closedLoop, /Tải lại chu kỳ từ máy chủ/);
  assert.match(closedLoop, /Thử kết nối lại/);
});

test('CP122 keeps EVIDENTIA read-only and protected by the existing student route', () => {
  assert.match(app, /path === "\/evidentia"/);
  assert.match(access, /"\/evidentia"/);
  assert.doesNotMatch(page, /addDoc\(|setDoc\(|updateDoc\(|deleteDoc\(|runTransaction\(/);
  assert.match(hook, /const root = "learning_journeys"/);
});
