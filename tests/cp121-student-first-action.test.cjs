'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const page = read('src/page/seed/StudentPage.tsx');
const circuit = read('src/page/seed/components/LearningCircuit.tsx');
const profile = read('src/page/seed/StudentProfilePage.tsx');
const transcript = read('src/page/seed/StudentTranscriptPage.tsx');
const app = read('src/App.tsx');
const noesis = read('src/page/lumen/LumenPage.tsx');

test('a first-time student is sent directly to the editable ORIGO profile form', () => {
  assert.match(page, /const profilePath = isAdminPreview\s*\? "\/student\/profile\?from=admin"\s*:\s*"\/origo\/profile";/);
  assert.match(page, /const nextActionHref = !hasProfile \? profilePath : shouldHoldAnalysis \? reviewHref : "\/noesis";/);
  assert.match(page, /href={nextActionHref}/);
  assert.match(app, /\["\/origo\/profile", "\/student\/profile"\]\.includes\(path\)/);
  assert.match(profile, /id="cla-seed-section-transcript"/);
});

test('GPA review routes to editable transcript fields while loading or connection errors retain retry access', () => {
  assert.match(page, /const reviewHref = isAdminPreview\s*\? profilePath\s*:\s*gpaCheckUnavailable \|\| gpaCheckPending\s*\? "\/origo\/transcript"\s*:\s*"\/origo\/profile#cla-seed-section-transcript";/);
  assert.match(transcript, /onClick={retry}/);
  assert.match(profile, /id="cla-seed-section-transcript"/);
});

test('the four-step journey and admin preview keep using their existing route contracts', () => {
  assert.match(circuit, /href:hasProfile&&shouldHoldAnalysis\?reviewPath:profilePath/);
  assert.match(circuit, /href={profilePath}/);
  assert.match(page, /"\/student\/profile\?from=admin"/);
  assert.match(app, /\["\/origo\/profile", "\/student\/profile"\]\.includes\(path\)/);
});

test('NOESIS hands off to the canonical ATLAS and PRONOIA workspaces using current student-facing names', () => {
  assert.ok(noesis.includes('href="/atlas/recommendations#atlas-personalized-discovery">Khám phá ngành và trường tại ATLAS ↗</a>'));
  assert.ok(noesis.includes('href="/pronoia/scenarios">Lập chiến lược học tập tại PRONOIA ↗</a>'));
  assert.ok(!noesis.includes('href="/orion/scenarios">'));
});
