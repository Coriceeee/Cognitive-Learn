'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const page = read('src/page/seed/StudentPage.tsx');
const entry = read('src/page/seed/components/StudentIntentStart.tsx');
const css = read('src/styles/69-cla-student-intent-entry.css');
const styleEntry = read('src/styles.css');
const packageJson = read('package.json');
const workflow = read('.github/workflows/cla-cp108-ux-check.yml');

test('the homepage explains the actual product outcome in plain Vietnamese', () => {
  assert.match(page, /phân tích học lực, khám phá ngành và trường, kiểm tra thông tin tuyển sinh rồi lập kế hoạch học tập/);
  assert.match(page, /Bạn cũng có thể chọn thẳng điều mình đang cần bên dưới/);
  assert.match(entry, /Bạn đang cần CLA giúp điều gì/);
  assert.match(entry, /không cần biết tên các phân hệ để bắt đầu/);
});

test('three real student needs link to the existing Atlas and Noesis destinations', () => {
  assert.match(entry, /href="\/atlas\/recommendations#atlas-personalized-discovery"/);
  assert.match(entry, /href="\/atlas\/vietnam#atlas-official-admissions"/);
  assert.match(entry, /href={analysisHref}/);
  for (const label of [
    'Em chưa biết mình hợp ngành nào',
    'Em muốn kiểm tra lựa chọn tuyển sinh',
    'Em muốn biết điểm mạnh và điều cần cải thiện',
  ]) assert.ok(entry.includes(label), label);
  assert.doesNotMatch(entry, /\b(SEED|LUMEN|ORION|PULSE|HAVEN|NEXUS)\b/);
});

test('the learning-analysis option follows the real profile and GPA verification state', () => {
  assert.match(page, /analysisIntentAction/);
  assert.match(page, /analysisIntentDescription/);
  assert.match(page, /analysisHref={nextActionHref}/);
  assert.match(page, /analysisAction={analysisIntentAction}/);
  assert.match(page, /analysisDescription={analysisIntentDescription}/);
  assert.ok(page.indexOf('<StudentIntentStart') < page.indexOf('<LearningCircuit'));
  assert.match(page, /!hasProfile/);
  assert.match(page, /needsTranscriptReview/);
  assert.match(page, /gpaCheckUnavailable/);
});

test('the new entry cards are responsive, keyboard-visible, dark-mode safe and motion-aware', () => {
  assert.ok(styleEntry.includes('69-cla-student-intent-entry.css'));
  assert.match(css, /grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(css, /@media \(max-width: 980px\)/);
  assert.match(css, /@media \(max-width: 640px\)/);
  assert.match(css, /data-theme="dark"/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test('the focused UX workflow runs this contract test before the production build', () => {
  assert.match(packageJson, /"test:cp128:student-intent": "node --test tests\/cp128-student-intent-entry\.test\.cjs"/);
  assert.match(workflow, /npm run test:cp128:student-intent/);
  assert.match(workflow, /tests\/cp128-student-intent-entry\.test\.cjs/);
});
