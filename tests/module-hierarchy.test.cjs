/** CP118/CP128 contract: six student workspaces, admin-only NEXUS, legacy Haven kept out of student navigation. */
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

for (const name of ['nexus','seed','lumen','atlas','orion','evidentia','pulse','haven']) {
  assert.match(catalog, new RegExp(`^  ${name}: \\{`, 'm'), `${name} directory missing`);
  assert.match(moduleCatalog, new RegExp(`key: \\\"${name}\\\"`), `${name} module missing`);
}
assert.equal((moduleCatalog.match(/    key: \\"(nexus|seed|lumen|atlas|orion|evidentia|pulse|haven)\\",/g) || []).length, 8);
assert.match(moduleCatalog, /key: "nexus",[\\s\\S]*?visibleFor: \\["admin"\\]/);
assert.match(moduleCatalog, /key: "haven",[\\s\\S]*?visibleFor: \\["admin"\\]/);
assert.match(grid, /Sáu phân hệ dành cho học sinh/);
assert.match(grid, /evidentia-passport/);
assert.match(grid, /studentSubmoduleDirectory/);
assert.match(admin, /adminConsoleDirectory/);
assert.doesNotMatch(admin, /moduleSubmoduleDirectory/);
assert.match(admin, /CHỨC NĂNG QUẢN TRỊ/);
assert.match(nav, /cla-module-subnav-links/);
assert.match(nav, /item\\.status === \\"partial\\"/);

const studentCatalog = catalog.slice(catalog.indexOf('export const studentSubmoduleDirectory:'));
const ownedAtlas = studentCatalog.slice(studentCatalog.indexOf('  atlas: {'), studentCatalog.indexOf('  orion: {'));
const ownedHaven = studentCatalog.slice(studentCatalog.indexOf('  haven: {'), studentCatalog.indexOf('\\n};', studentCatalog.indexOf('  haven: {')));

// The first-use student directory intentionally exposes only the three primary
// admission tasks. Secondary tools remain reachable from the ATLAS journey page.
for (const route of ['/atlas/vietnam','/atlas/recommendations','/atlas/subjects']) {
  assert.ok(ownedAtlas.includes(`href: "${route}"`), `Primary ATLAS route missing from student directory: ${route}`);
}
for (const route of ['/atlas/scholarships','/atlas/compare','/atlas/sources','/atlas/study-abroad','/atlas/joint']) {
  assert.ok(!ownedAtlas.includes(`href: "${route}"`), `Secondary ATLAS route should not compete with primary first-use tasks: ${route}`);
}
const atlasJourney = read('src/page/atlas/components/AtlasEvidenceJourney.tsx');
for (const route of ['/atlas/scholarships','/atlas/compare','/atlas/sources','/atlas/study-abroad','/atlas/joint']) {
  assert.ok(atlasJourney.includes(`href="${route}"`), `Secondary ATLAS route is not reachable from its journey: ${route}`);
}
assert.doesNotMatch(ownedHaven, /href: \\"\\/haven\\/scholarships\\"/);
assert.doesNotMatch(ownedHaven, /href: \\"\\/atlas\\/scholarships\\"/);
assert.match(ownedHaven, /href: \\"\\/haven\\/finance\\"/);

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
  for (const marker of markers) assert.ok(source.includes(marker), `${page}: ${marker} missing`);
}
assert.match(read('src/page/pronoia/PronoiaPage.tsx'), /\\.\\.\\/orion\\/OrionPage/);
assert.match(read('src/page/praxis/PraxisPage.tsx'), /\\.\\.\\/pulse\\/PulsePage/);
assert.match(read('src/lib/routeModules.ts'), /evidentia: \\(\\) => import\\('\\.\\.\\/page\\/evidentia\\/EvidentiaPage'\\)/);
assert.match(read('src/lib/routeModules.ts'), /pronoia: \\(\\) => import\\('\\.\\.\\/page\\/pronoia\\/PronoiaPage'\\)/);
assert.match(read('src/lib/routeModules.ts'), /praxis: \\(\\) => import\\('\\.\\.\\/page\\/praxis\\/PraxisPage'\\)/);
console.log('MODULE HIERARCHY CONTRACT: six student workspaces, admin-only NEXUS and legacy Haven separated PASS');

const student = read('src/page/seed/StudentModulesPage.tsx');
const study = read('src/page/study-abroad/StudyAbroadPage.tsx');
assert.match(student, /Bạn muốn làm việc gì/);
assert.doesNotMatch(student, /ModuleClusterGrid/);
assert.match(grid, /chức năng/);
assert.match(nav, /Chức năng/);
assert.match(study, /ModuleSectionNav moduleKey=\\"atlas\\"/);
console.log('STUDENT EXPERIENCE: six student workspaces and canonical ATLAS routes PASS');
