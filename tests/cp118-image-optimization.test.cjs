const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');
const assets = [
  ['src/assets/logo cla.png', 'src/assets/logo cla.webp'],
  ['src/assets/modules/atlas-admission.png', 'src/assets/modules/atlas-admission.webp'],
  ['src/assets/modules/seed-profile.png', 'src/assets/modules/seed-profile.webp'],
  ['src/assets/modules/pulse-monitor.png', 'src/assets/modules/pulse-monitor.webp'],
  ['src/assets/modules/nexus-core.png', 'src/assets/modules/nexus-core.webp'],
  ['src/assets/modules/lumen-intelligence.png', 'src/assets/modules/lumen-intelligence.webp'],
  ['src/assets/modules/orion-strategy.png', 'src/assets/modules/orion-strategy.webp'],
  ['src/assets/modules/haven-support.png', 'src/assets/modules/haven-support.webp'],
];
function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(absolute) : [absolute];
  });
}
test('CP118: eight WebP assets are valid, smaller and retain PNG originals', () => {
  for (const [original, optimized] of assets) {
    const originalPath = path.join(root, original);
    const optimizedPath = path.join(root, optimized);
    assert.ok(fs.existsSync(originalPath), `PNG original missing: ${original}`);
    assert.ok(fs.existsSync(optimizedPath), `WebP missing: ${optimized}`);
    const bytes = fs.readFileSync(optimizedPath);
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    assert.ok(bytes.length < fs.statSync(originalPath).size * 0.5, `${optimized} must save at least 50%`);
  }
});
test('CP118: optimized PNG names are no longer referenced from application source', () => {
  const sourceFiles = walk(path.join(root, 'src')).filter((file) => /\.(ts|tsx|js|jsx|css|html)$/i.test(file));
  for (const [original] of assets) {
    const oldName = path.basename(original);
    for (const file of sourceFiles) {
      assert.ok(!fs.readFileSync(file, 'utf8').includes(oldName), `${path.relative(root, file)} still references ${oldName}`);
    }
  }
});
test('CP118: public favicon remains the original PNG', () => {
  assert.match(read('index.html'), /href="\/logo cla\.png"/);
  assert.ok(fs.existsSync(path.join(root, 'public/logo cla.png')));
});
test('CP118: module illustrations use lazy loading and asynchronous decoding', () => {
  const about = read('src/page/main/AboutPage.tsx');
  assert.match(about, /<img src=\{module\.icon\} alt="" aria-hidden="true" loading="lazy" decoding="async" \/>/);
  assert.match(about, /<img src=\{appLogo\} alt="Cognitive Learn AI" decoding="async" \/>/);
  const grid = read('src/components/common/ModuleClusterGrid.tsx');
  assert.match(grid, /<img src=\{module\.icon\} alt="" aria-hidden="true" decoding="async" \/>/);
  assert.match(grid, /<img src=\{activeModule\.icon\} alt="" aria-hidden="true" decoding="async" \/>/);
});
test('CP118: route-level lazy loading and vendor code splitting remain enabled', () => {
  const routes = read('src/lib/routeModules.ts');
  const app = read('src/App.tsx');
  const vite = read('vite.config.ts');
  assert.ok((routes.match(/\(\) => import\(/g) || []).length >= 20);
  assert.match(app, /lazy\(routeModules\.login\)/);
  assert.match(app, /lazy\(routeModules\.student\)/);
  assert.match(vite, /codeSplitting/);
  assert.match(vite, /name: 'firebase'/);
  assert.match(vite, /name: 'charts'/);
  assert.match(vite, /name: 'icons'/);
});
