const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const stylesEntry = fs.readFileSync(path.join(root, 'src/styles.css'), 'utf8');
const foundation = fs.readFileSync(path.join(root, 'src/styles/61-cla-astryx-foundation.css'), 'utf8');

test('CP110 loads the additive CLA design foundation after legacy styles', () => {
  const importLine = '@import "./styles/61-cla-astryx-foundation.css";';
  assert.ok(stylesEntry.includes(importLine), 'foundation stylesheet must be imported');
  assert.ok(stylesEntry.lastIndexOf(importLine) > stylesEntry.lastIndexOf('@import "./styles/60-cla-login-first-journey.css";'),
    'foundation must load after the existing stylesheet stack');
});

test('CP110 tokens are CLA-owned and opt-in rather than a global component reset', () => {
  for (const token of ['--cla-ds-brand:', '--cla-ds-canvas:', '--cla-ds-surface:', '--cla-ds-radius-lg:', '--cla-ds-shadow-focus:']) {
    assert.ok(foundation.includes(token), 'missing token ' + token);
  }
  assert.ok(foundation.includes('.cla-ds-page'));
  assert.ok(foundation.includes('.cla-ds-surface'));
  assert.ok(!foundation.includes('*, *::before'));
  assert.ok(!foundation.includes('body {'));
});

test('CP110 preserves reduced-motion and high-contrast preferences', () => {
  assert.ok(foundation.includes('@media (prefers-reduced-motion: reduce)'));
  assert.ok(foundation.includes('@media (prefers-contrast: more)'));
});
