const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

test('Astryx packages are pinned to compatible reproducible versions', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.dependencies['@astryxdesign/core'], '0.7.19');
  assert.equal(pkg.dependencies['@stylexjs/stylex'], '0.19.1');
  assert.equal(pkg.scripts['test:cp110:astryx'], 'node --test tests/cp110-astryx-integration.test.cjs');
});

test('Astryx prebuilt CSS loads before the existing CLA style stack', () => {
  const css = read('src/styles.css');
  const reset = css.indexOf('@import "@astryxdesign/core/reset.css";');
  const core = css.indexOf('@import "@astryxdesign/core/astryx.css";');
  const claTokens = css.indexOf('@import "./styles/00a-theme-tokens.css";');
  assert.ok(reset >= 0 && core > reset && claTokens > core);
});

test('the React root applies the CLA-owned theme in the verified light mode', () => {
  const main = read('src/main.tsx');
  const theme = read('src/theme/claAstryxTheme.ts');
  assert.match(main, /<Theme theme=\{cognitiveLearnTheme\} mode="light">/);
  assert.match(theme, /defineTheme\(/);
  assert.match(theme, /name: "cognitive-learn"/);
  for (const token of ['--color-accent', '--color-background-body', '--color-text-primary', '--color-success', '--color-warning', '--color-error']) {
    assert.ok(theme.includes(token), 'missing CLA theme token ' + token);
  }
  assert.doesNotMatch(main, /theme-neutral/);
});

test('the four-stage student journey uses Astryx Card, Badge and Link without changing its GPA gate', () => {
  const circuit = read('src/page/seed/components/LearningCircuit.tsx');
  assert.ok(circuit.includes('from "@astryxdesign/core/Card"'));
  assert.ok(circuit.includes('from "@astryxdesign/core/Badge"'));
  assert.ok(circuit.includes('from "@astryxdesign/core/Link"'));
  assert.ok(circuit.includes('<Card className={`cla-student-journey-card'));
  assert.ok(circuit.includes('<Badge className="cla-student-journey-card__state"'));
  assert.ok(circuit.includes('<Link className={`cla-student-journey-card__link'));
  assert.ok(!circuit.includes('from "@astryxdesign/core/Button"'));
  assert.ok(circuit.includes('const shouldHoldAnalysis = !hasProfile || isChecking || needsReview;'));
});

test('Vercel skips the CP110 work branch and allows normal branches to continue', () => {
  const config = JSON.parse(read('vercel.json'));
  assert.equal(config.ignoreCommand, 'node tools/cla_vercel_ignore_deploy.mjs');
  const script = path.join(root, 'tools/cla_vercel_ignore_deploy.mjs');
  const skipped = spawnSync(process.execPath, [script], { encoding: 'utf8', env: { ...process.env, VERCEL_GIT_COMMIT_REF: 'cp110-astryx-cla-design-foundation' } });
  const continued = spawnSync(process.execPath, [script], { encoding: 'utf8', env: { ...process.env, VERCEL_GIT_COMMIT_REF: 'main' } });
  assert.equal(skipped.status, 0, skipped.stderr);
  assert.equal(continued.status, 1, continued.stderr);
});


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
  assert.ok(circuit.includes('href:!hasProfile?profilePath:shouldHoldAnalysis?reviewPath:"/lumen"'));
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(styles, /cla-module-state-badge/);
  assert.match(styles, /module-path-detail-eyebrow/);
  assert.match(styles, /cla-student-journey-card__link\.is-current/);
  for (const path of ['src/page/lumen/LumenPage.tsx', 'src/page/atlas/AtlasPage.tsx', 'src/page/orion/OrionPage.tsx', 'src/page/pulse/PulsePage.tsx', 'src/page/haven/HavenPage.tsx']) {
    assert.match(read(path), /<ModuleSectionNav moduleKey=/, path);
  }
});
