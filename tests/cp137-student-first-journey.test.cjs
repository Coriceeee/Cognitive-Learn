'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const page = read('src/page/seed/StudentPage.tsx');
const intent = read('src/page/seed/components/StudentIntentGuide.tsx');
const circuit = read('src/page/seed/components/LearningCircuit.tsx');
const journeyCss = read('src/styles/62-cla-guided-student-experience.css');
const tour = read('src/components/common/StudentGuidedTour.tsx');
const nav = read('src/components/common/ModuleSectionNav.tsx');
const guide = read('src/page/seed/StudentGuidePage.tsx');
const css = read('src/styles/72-cla-student-intent-start.css');
const styleEntry = read('src/styles.css');
const registry = read('src/page/atlas/components/AtlasOfficialSourceRegistry.tsx');

test('CP137 gives first-time students three need-led entry paths without module jargon', () => {
  assert.match(page, /<StudentIntentGuide\s*\/>/);
  assert.ok(page.includes('href="#cla-student-intents"'));
  assert.match(intent, /Bạn đang cần CLA giúp điều gì\?/);
  assert.ok(intent.includes('href: "/atlas/recommendations"'));
  assert.ok(intent.includes('href: "/atlas/vietnam"'));
  assert.ok(intent.includes('href: "/pronoia"'));
  assert.ok(intent.includes('href={intent.href}'));
  assert.doesNotMatch(intent, /\b(ORIGO|NOESIS|PRONOIA|EVIDENTIA|PRAXIS|HAVEN)\b/);
});

test('CP137 keeps the existing GPA verification gate for the learning-analysis shortcut', () => {
  assert.ok(page.includes('const nextActionHref = !hasProfile ? profilePath : shouldHoldAnalysis ? reviewHref : "/noesis";'));
  assert.ok(page.includes('href={nextActionHref}'));
  assert.ok(page.includes('shouldHoldAnalysis'));
  assert.ok(page.includes('const nextActionLabel ='));
});

test('CP137 exposes domestic admissions and global study routes from the student journey', () => {
  assert.match(intent, /Tra cứu tuyển sinh/);
  assert.match(guide, /du học quốc tế/i);
  assert.ok(guide.includes('secondaryHref: "/atlas/study-abroad"'));
  assert.ok(guide.includes('secondaryLabel: "Khám phá du học quốc tế"'));
  assert.ok(guide.includes('href="/atlas/study-abroad"') || guide.includes('secondaryHref: "/atlas/study-abroad"'));
});

test('CP137 routes Haven guidance to Haven rather than reusing the Atlas guide', () => {
  assert.match(tour, /brand: "HAVEN"/);
  assert.ok(tour.includes('href: "/haven"'));
  assert.ok(tour.includes('if (/^\\/haven(\\/|$)/.test(path)) return "haven";'));
  const preferences = read('src/lib/studentPreferencesRepository.ts');
  assert.ok(preferences.includes('const allDone=GUIDE_MODULES.every'));
  assert.ok(preferences.includes('autoCompleted:raw.autoCompleted===true&&allDone'));
  assert.ok(nav.includes('haven: "haven"'));
});

test('CP137 only auto-opens the welcome guide in student workspaces', () => {
  assert.match(tour, /function isStudentJourneyPath\(path: string\)/);
  assert.ok(tour.includes('if (!isStudentJourneyPath(path))'));
  assert.ok(tour.includes('guide|modules|consent'));
});

test('CP137 keeps the onboarding dialog keyboard-accessible and restores focus', () => {
  assert.match(tour, /aria-modal="true"/);
  assert.match(tour, /dialogRef/);
  assert.ok(tour.includes('event.key !== "Tab"'));
  assert.match(tour, /event\.key === "Escape"/);
  assert.ok(tour.includes("if (previouslyFocused?.isConnected) previouslyFocused.focus();"));
});

test('CP137 source registry only renders links for records that actually provide a URL', () => {
  assert.ok(registry.includes('"url" in source && source.url'));
});

test('CP137 intent cards preserve focus, mobile stacking, dark theme and reduced motion', () => {
  assert.ok(styleEntry.includes('72-cla-student-intent-start.css'));
  assert.match(css, /:focus-visible/);
  assert.match(css, /@media\(max-width:900px\)/);
  assert.match(css, /data-theme="dark"/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});



test('student dashboard keeps intent copy full-width and all four journey explanations visible', () => {
  const cardRule = css.match(/\.cla-student-intent-card\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';
  assert.match(cardRule, /display:\s*flex/);
  assert.match(cardRule, /flex-direction:\s*column/);
  assert.doesNotMatch(cardRule, /display:\s*grid/);
  assert.match(css, /\.cla-student-intent-card h3,[\s\S]*?width:\s*100%/);
  assert.match(circuit, /className="cla-student-journey-card__details-heading"/);
  assert.doesNotMatch(circuit, /<details className="cla-student-journey-card__details"/);
  assert.match(journeyCss, /\.cla-student-journey-card__details-heading/);
});

test('CP137 renders the four-stage journey directly without a collapsible dashboard wrapper', () => {
  assert.match(page, /<StudentIntentGuide \/>[\s\S]*?<LearningCircuit/);
  assert.doesNotMatch(page, /<details className="cla-student-home-method">/);
  assert.doesNotMatch(page, /Muốn hiểu cách CLA hoạt động\?/);
  assert.match(page, /<LearningCircuit[\s\S]*?gpaStatus=\{gpaIntegrity\.status\}/);
});

test('CP137 addresses students consistently as ban in the need-led entry cards', () => {
  assert.match(intent, /title: "Bạn chưa biết chọn ngành"/);
  assert.match(intent, /môn học bạn quan tâm/);
  assert.match(intent, /title: "Bạn đã có ngành hoặc trường mục tiêu"/);
  assert.match(intent, /title: "Bạn muốn biến mục tiêu thành kế hoạch"/);
  assert.doesNotMatch(intent, /\\bEm\\b|\\bem\\b/);
});
