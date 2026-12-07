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

test('the React root applies the CLA-owned theme using Astryx package-root exports', () => {
  const main = read('src/main.tsx');
  const theme = read('src/theme/claAstryxTheme.ts');
  assert.ok(main.includes("import { Theme } from '@astryxdesign/core';"));
  assert.ok(theme.includes('import { defineTheme } from "@astryxdesign/core";'));
  assert.ok(!main.includes('@astryxdesign/core/theme'));
  assert.ok(!theme.includes('@astryxdesign/core/theme'));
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

test('Vercel skips main and the CP110 work branch until deployment is authorized', () => {
  const config = JSON.parse(read('vercel.json'));
  assert.equal(config.ignoreCommand, 'node tools/cla_vercel_ignore_deploy.mjs');
  const script = path.join(root, 'tools/cla_vercel_ignore_deploy.mjs');
  const env = branch => ({ ...process.env, VERCEL_GIT_COMMIT_REF: branch });
  const workSkipped = spawnSync(process.execPath, [script], { encoding: 'utf8', env: env('cp110-astryx-cla-design-foundation') });
  const mainSkipped = spawnSync(process.execPath, [script], { encoding: 'utf8', env: env('main') });
  const previewContinues = spawnSync(process.execPath, [script], { encoding: 'utf8', env: env('feature/qa-preview') });
  assert.equal(workSkipped.status, 0, workSkipped.stderr);
  assert.equal(mainSkipped.status, 0, mainSkipped.stderr);
  assert.equal(previewContinues.status, 1, previewContinues.stderr);
});


test('CP110 verification workflow is read-only and never pushes or rewrites the lockfile', () => {
  const workflow = read('.github/workflows/cla-cp110-astryx-integration.yml');
  assert.match(workflow, /permissions:\s*\n\s*contents:\s*read/);
  assert.ok(workflow.includes('npm ci --no-audit --no-fund'), 'CI must install the committed lockfile exactly');
  assert.doesNotMatch(workflow, /contents:\s*write|git\s+push|git\s+commit|package-lock-only/);
  assert.doesNotMatch(workflow, /npm install/);
});
