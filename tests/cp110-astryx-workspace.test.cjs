const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

test('shared workspace navigation applies six CLA-owned Astryx category accents', () => {
  const nav = read('src/components/common/ModuleSectionNav.tsx');
  const grid = read('src/components/common/ModuleClusterGrid.tsx');
  const expected = { seed: 'green', lumen: 'yellow', atlas: 'blue', orion: 'purple', pulse: 'pink', haven: 'cyan' };
  assert.ok(nav.includes('from "@astryxdesign/core/Badge"'));
  assert.ok(nav.includes('variant={moduleBrandVariant[moduleKey]}'));
  assert.ok(grid.includes('variant={moduleBadgeVariants[activeModule.key] ?? "neutral"}'));
  for (const [module, variant] of Object.entries(expected)) {
    assert.match(nav, new RegExp(module + ': "' + variant + '"'));
    assert.match(nav, new RegExp(module + ': \\{ name:'));
  }
});

test('shared module status, action cards and controls use the matching Astryx primitives', () => {
  const notice = read('src/components/common/ModuleStateNotice.tsx');
  const grid = read('src/components/common/ModuleClusterGrid.tsx');
  assert.ok(notice.includes('from "@astryxdesign/core/Badge"'));
  assert.ok(notice.includes('className="cla-module-state-badge"'));
  assert.match(notice, /role=\{tone === 'error' \? 'alert' : 'status'\}/);
  assert.match(notice, /aria-live=/);
  for (const component of ['Badge', 'Button', 'Card', 'Link']) assert.ok(grid.includes('from "@astryxdesign/core/' + component + '"'));
  assert.ok(grid.includes('role="article"'));
  assert.ok(grid.includes('variant="transparent"'));
  assert.ok(grid.includes('href={action.href}'));
  assert.ok(grid.includes('onClick={() => setSearchTerm("")}'));
  assert.ok(grid.includes('aria-expanded={showAllSubmodules}'));
  assert.ok(grid.includes('label="Đang hoàn thiện"'));
  assert.ok(grid.includes('label="Sắp triển khai"'));
  assert.ok(!grid.includes('<Button className="module-path-action-open"'));
});

test("Astryx adoption remains presentation-only and retains CLA's GPA safety gate", () => {
  const circuit = read('src/page/seed/components/LearningCircuit.tsx');
  const styles = read('src/styles/61-cla-astryx-foundation.css');
  assert.ok(circuit.includes('const shouldHoldAnalysis = !hasProfile || isChecking || needsReview;'));
  assert.ok(circuit.includes('href:!hasProfile?profilePath:shouldHoldAnalysis?reviewPath:"/noesis"'));
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(styles, /cla-module-state-badge/);
  assert.match(styles, /module-path-detail-eyebrow/);
  assert.match(styles, /cla-student-journey-card__link\.is-current/);
  for (const path of ['src/page/lumen/LumenPage.tsx', 'src/page/atlas/AtlasPage.tsx', 'src/page/orion/OrionPage.tsx', 'src/page/pulse/PulsePage.tsx', 'src/page/haven/HavenPage.tsx']) {
    assert.match(read(path), /<ModuleSectionNav moduleKey=/, path);
  }
});
