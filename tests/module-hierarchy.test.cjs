/** CP118/CP128 contract: six student workspaces, admin-only NEXUS and HAVEN, separate Admin/Research links, canonical HAVEN retained outside student navigation. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const catalog = read('src/data/moduleSubmodules.ts');
const moduleCatalog = read('src/data/moduleClusters.ts');
const grid = read('src/components/common/ModuleClusterGrid.tsx');
const admin = read('src/page/nexus/AdminPage.tsx');
const nav = read('src/components/common/ModuleSectionNav.tsx');

const moduleNames = ['nexus','seed','lumen','atlas','orion','evidentia','pulse','haven'];
for (const name of moduleNames) {
  assert.ok(catalog.includes('  ' + name + ': {'), name + ' directory missing');
  assert.ok(moduleCatalog.includes('key: "' + name + '",'), name + ' module missing');
}
assert.equal((moduleCatalog.match(/key: "(nexus|seed|lumen|atlas|orion|evidentia|pulse|haven)",/g) || []).length, 8);
function moduleBlock(name) {
  const marker = 'key: "' + name + '",';
  const start = moduleCatalog.indexOf(marker);
  const next = moduleCatalog.indexOf('key: "', start + marker.length);
  return moduleCatalog.slice(start, next < 0 ? undefined : next);
}
assert.ok(moduleBlock('nexus').includes('visibleFor: ["admin"]'));
assert.ok(moduleBlock('haven').includes('visibleFor: ["admin"]'));
assert.ok(grid.includes('Sáu phân hệ dành cho học sinh'));
assert.ok(grid.includes('evidentia-passport'));
assert.ok(grid.includes('studentSubmoduleDirectory'));
assert.ok(admin.includes('adminConsoleDirectory'));
assert.ok(admin.includes('moduleSubmoduleDirectory'));
assert.ok(admin.includes('activeWorkspace.submodules.map'));
assert.ok(!admin.includes('studentSubmoduleDirectory'));
assert.ok(admin.includes('CHỨC NĂNG QUẢN TRỊ'));
assert.ok(nav.includes('cla-module-subnav-links'));
assert.ok(nav.includes('item.status === "partial"'));

const studentCatalog = catalog.slice(catalog.indexOf('export const studentSubmoduleDirectory:'));
const ownedAtlas = studentCatalog.slice(studentCatalog.indexOf('  atlas: {'), studentCatalog.indexOf('  orion: {'));
const ownedHaven = studentCatalog.slice(studentCatalog.indexOf('  haven: {'), studentCatalog.indexOf('\n};', studentCatalog.indexOf('  haven: {')));
assert.doesNotMatch(ownedAtlas, /href: \"\/atlas\/scholarships\"/);
const studentJourney = read('src/page/seed/components/LearningCircuit.tsx');
assert.match(studentJourney, /href=\"\/atlas\/scholarships\"/);
assert.doesNotMatch(ownedHaven, /href: \"\/haven\/scholarships\"/);
assert.doesNotMatch(ownedHaven, /href: \"\/atlas\/scholarships\"/);
assert.match(ownedHaven, /href: \"\/haven\/finance\"/);

const routes = {
  'src/page/origo/OrigoPage.tsx': ['cla-origo-page'],
  'src/page/lumen/LumenPage.tsx': ['lumen-indices','lumen-growth','lumen-insights','lumen-gemini'],
  'src/page/atlas/AtlasPage.tsx': ['atlas-joint-programs','atlas-gemini-reader','atlas-programs','atlas-engine'],
  'src/page/atlas/components/AtlasScholarshipWorkspace.tsx': ['HavenScholarshipExplorer'],
  'src/page/orion/OrionPage.tsx': ['orion-input','orion-scenarios','orion-roadmap'],
  'src/page/evidentia/EvidentiaPage.tsx': ['evidentia'],
  'src/page/pulse/PulsePage.tsx': ['pulse-pipeline','pulse-risk','pulse-report','pulse-actions'],
  'src/page/nexus/AdminPage.tsx': ['nexus-role-preview'],
};
for (const [page, markers] of Object.entries(routes)) {
  const source = read(page);
  for (const marker of markers) assert.ok(source.includes(marker), page + ': ' + marker + ' missing');
}
assert.ok(read('src/page/pronoia/PronoiaPage.tsx').includes('../orion/OrionPage'));
assert.ok(read('src/page/praxis/PraxisPage.tsx').includes('../pulse/PulsePage'));
assert.ok(read('src/lib/routeModules.ts').includes("evidentia: () => import('../page/evidentia/EvidentiaPage')"));
assert.ok(read('src/lib/routeModules.ts').includes("pronoia: () => import('../page/pronoia/PronoiaPage')"));
assert.ok(read('src/lib/routeModules.ts').includes("praxis: () => import('../page/praxis/PraxisPage')"));
console.log('MODULE HIERARCHY CONTRACT: seven student workspaces, admin-only NEXUS and student-facing HAVEN PASS');

const student = read('src/page/seed/StudentModulesPage.tsx');
const study = read('src/page/study-abroad/StudyAbroadPage.tsx');
assert.ok(student.includes('Bạn muốn làm việc gì'));
assert.ok(!student.includes('ModuleClusterGrid'));
assert.ok(grid.includes('chức năng'));
assert.ok(nav.includes('Chức năng'));
assert.ok(study.includes('ModuleSectionNav moduleKey="atlas"'));
console.log('STUDENT EXPERIENCE: six student workspaces and canonical ATLAS routes PASS');
