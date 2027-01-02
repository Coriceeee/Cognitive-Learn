import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { studentSubmoduleDirectory } from '../src/data/moduleSubmodules.ts';
import { planGuidedNavigation } from '../src/lib/moduleWayfinding.ts';
const read=(path)=>readFileSync(new URL(`../${path}`,import.meta.url),'utf8');
const modules={
  seed:{directoryTitle:'Hồ sơ học tập',navLabel:'Hồ sơ học tập',brand:'ORIGO',aboutTitle:'Hồ sơ học tập',home:'/origo'},
  lumen:{directoryTitle:'Phân tích năng lực',navLabel:'Phân tích năng lực',brand:'NOESIS',aboutTitle:'Phân tích năng lực',home:'/noesis'},
  atlas:{directoryTitle:'ATLAS · Khám phá ngành và chọn trường',navLabel:'Ngành và trường',brand:'ATLAS',aboutTitle:'Đại học và cơ hội',home:'/atlas'},
  orion:{directoryTitle:'PRONOIA · Mục tiêu, phương án và hành động',navLabel:'Lựa chọn tương lai',brand:'PRONOIA',aboutTitle:'Phòng thí nghiệm quyết định',home:'/pronoia'},
  evidentia:{directoryTitle:'EVIDENTIA · Hộ chiếu quyết định',navLabel:'Bằng chứng và lịch sử',brand:'EVIDENTIA',aboutTitle:'Hộ chiếu quyết định',home:'/evidentia'},
  pulse:{directoryTitle:'PRAXIS · Hành động và thích ứng',navLabel:'Hành động và thích ứng',brand:'PRAXIS',aboutTitle:'Hành động và thích ứng',home:'/praxis'},
};
const paletteKeys=[...Object.keys(modules),'haven'];
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);}
function lum(hex){const a=rgb(hex);return .2126*a[0]+.7152*a[1]+.0722*a[2];}
function contrast(a,b){const l=[lum(a),lum(b)].sort((x,y)=>y-x);return(l[0]+.05)/(l[1]+.05);}
test('CP78.01 six core workspaces keep clear names while the student guide explains the four-step journey',()=>{
  const nav=read('src/components/common/ModuleSectionNav.tsx');
  const about=read('src/page/main/AboutPage.tsx');
  for(const [key,expected] of Object.entries(modules)){
    assert.equal(studentSubmoduleDirectory[key].title,expected.directoryTitle, `${key}: directory title`);
    assert.ok(nav.includes(`name: "${expected.navLabel}"`), `${key}: student navigation label`);
    assert.match(about,new RegExp(`name: "${expected.brand}", title: "${expected.aboutTitle}"`), `${key}: public About card`);
    const navigation=planGuidedNavigation(studentSubmoduleDirectory[key].submodules,expected.home,expected.home);
    assert.equal(new Set(navigation.available.map(s=>s.href)).size,navigation.available.length,`${key}: duplicate destinations`);
    assert.ok(navigation.available.every(s=>s.href!==expected.home),`${key}: home repeated as a submodule`);
  }
  const guide=read('src/page/seed/StudentGuidePage.tsx');
  for(const label of ['Hồ sơ học tập','Phân tích năng lực','Ngành và trường','Mô phỏng và chiến lược đạt nguyện vọng','Học bổng có nguồn']) {
    assert.ok(guide.includes(label),`student guide: ${label}`);
  }
  for(const route of ['/origo/profile','/noesis','/atlas','/pronoia','/praxis','/atlas/scholarships']) {
    assert.ok(guide.includes(route),`student guide route: ${route}`);
  }
  assert.match(guide,/HÀNH TRÌNH CHÍNH · 4 CHẶNG/);
  assert.match(guide,/KHÔNG GIAN BỔ TRỢ · TÙY CHỌN/);
  const map=read('src/page/seed/components/LearningCircuit.tsx');
  for(const stage of ['Tạo hồ sơ học tập','Hiểu năng lực của bạn','Khám phá ngành và trường','Biến mục tiêu thành kế hoạch']) assert.ok(map.includes(stage),stage);
  assert.match(map,/Cách CLA đưa bạn từ dữ liệu đến quyết định/);
  assert.match(map,/Mỗi bước cho biết bạn cần làm gì, CLA xử lý dữ liệu nào và bạn nhận được gì/);
  assert.ok(map.includes('href="/praxis/checkin">Ghi nhận tiến độ trong tuần'));
  assert.ok(map.includes('href="/praxis/checkin">Ghi nhận tiến độ trong tuần'));
  assert.ok(map.includes('href="/atlas/scholarships">Học bổng có nguồn'));
  assert.equal(map.includes('href="/pulse'),false,'student journey must use the PRAXIS route');
  assert.equal(map.includes('href="/haven/scholarships'),false,'scholarships are routed through ATLAS');
  assert.doesNotMatch(map,/cla-student-route-code|cla-student-route-card|stage\.code/);

  const orbit=read('src/components/common/OrbitHero.tsx');
  assert.match(orbit,/const ORDER: ModuleKey\[\] = \["seed", "lumen", "atlas", "orion", "evidentia", "pulse"\]/);
  assert.match(orbit,/evidentia: "M7 3h7/);
  assert.doesNotMatch(orbit,/const ORDER: ModuleKey\[\].*haven/);

  const admin=read('src/page/nexus/AdminPage.tsx');
  const adminDirectory=read('src/data/adminConsoleDirectory.ts');
  assert.match(admin,/"evidentia-passport": "evidentia"/);
  assert.match(admin,/evidentia: "evidentia-passport"/);
  assert.match(admin,/Chưa có công cụ kiểm toán Admin riêng cho EVIDENTIA/);
  assert.match(adminDirectory,/evidentia:\s*\{[\s\S]*?tasks:\s*\[\s*\]/);
});
test('CP78.02 no second six-destination strip appears on Seed dashboard',()=>{
  const bridge=read('src/page/seed/components/StudentJourneyBridge.tsx');
  const dash=read('src/page/seed/StudentPage.tsx');
  assert.doesNotMatch(bridge,/nodes\.map|cla-journey-handoff__route/);
  assert.match(bridge,/handoff\.primaryHref/);
  assert.equal((dash.match(/<LearningCircuit\b/g)||[]).length,1);
  assert.doesNotMatch(dash,/Bảng điểm THPT <span aria-hidden/);
});
test('CP78.03 no quick action duplicates the same two Atlas subnav destinations',()=>{
  const atlas=read('src/page/atlas/AtlasPage.tsx');
  assert.doesNotMatch(atlas,/<a className="cla-study-jump" href="\/atlas\/(vietnam|subjects)"/);
  assert.match(atlas,/<ModuleSectionNav moduleKey="atlas"/);
  assert.match(atlas,/<AtlasEvidenceJourney \/>/);
});
test('CP78.04 canonical Atlas scholarship workspace uses curated sources first and external search only on demand',()=>{
  const workspace=read('src/page/atlas/components/AtlasScholarshipWorkspace.tsx');
  const explorer=read('src/page/haven/HavenScholarshipExplorer.tsx');
  const routes=read('src/lib/focusedModuleRoute.ts');
  assert.match(routes,/if \(path === '\/haven\/scholarships'\) return '\/atlas\/scholarships'/);
  assert.match(workspace,/<HavenScholarshipExplorer[\s\S]*moduleLabel="ATLAS"/);
  assert.match(workspace,/useModuleDraft<ScholarshipDraft>\("haven"\)/);
  assert.match(workspace,/await save\(\{/);
  assert.match(workspace,/<details className="cla-focus-disclosure">[\s\S]*?<summary>Tìm thêm học bổng ngoài thư viện \(nâng cao\)<\/summary>[\s\S]*?<PublicSourceSearchPanel topic="scholarship" \/>/);
  const registryImport = explorer.match(/import\s*\{([^}]+)\}\s*from\s*["']\.\.\/\.\.\/data\/officialScholarships["']/);
  assert.ok(registryImport, 'official scholarship registry import');
  const imported = registryImport[1].split(',').map(value => value.trim());
  for (const name of ['officialScholarships', 'scholarshipCountryOptions', 'searchScholarships']) {
    assert.ok(imported.includes(name), `missing scholarship import: ${name}`);
  }
  assert.match(explorer, /searchScholarships\(\s*query\s*,\s*countryCode\s*\)/);
  assert.match(explorer, /officialScholarships\.length/);
  assert.match(explorer, /scholarshipCountryOptions\.map\(/);
  assert.match(explorer, /matches\.map\(/);
});

test('CP78.05 Lumen error and empty notice do not repeat identical headings',()=>{
  const lumen=read('src/page/lumen/LumenPage.tsx');
  assert.match(lumen,/<h1>Không thể tải dữ liệu<\/h1>[\s\S]*?label="Cần kiểm tra kết nối"/);
  assert.match(lumen,/<h1>Chưa có hồ sơ học sinh<\/h1>[\s\S]*?label="Bắt đầu từ hồ sơ học tập"/);
});
test('CP78.06 all six core workspaces and the retained Haven workspace have accessible navigation palettes',()=>{
  const imports=read('src/styles.css');
  assert.doesNotMatch(imports,/50-cla-|cp78.*css|<<<<<<<|=======|>>>>>>>/);
  assert.match(imports,/@import "\.\/styles\/65-cla-origo-profile-refresh\.css";/);
  assert.match(imports,/@import "\.\/styles\/66-evidentia-passport\.css";/);
  const nav=read('src/components/common/ModuleSectionNav.tsx');
  assert.match(nav,/data-module=\{moduleKey\}/);
  const css=read('src/styles/48-cla-unified-navigation.css');
  for(const key of paletteKeys){
    const found=css.match(new RegExp('\\.cla-unified-bar\\[data-module="' + key + '"\\]\\s*\\{([^}]+)\\}'));
    assert.ok(found,`missing ${key} palette`);
    const sel=(found[1].match(/--unav-selected-ink:\s*(#[0-9a-f]{6})/i)||[])[1];
    const bg=(found[1].match(/--unav-hover:\s*(#[0-9a-f]{6})/i)||[])[1];
    assert.ok(sel && bg,`${key}: missing accessible foreground/background pair`);
    assert.ok(contrast(sel,bg)>=4.5,`${key}: selected text contrast ${contrast(sel,bg).toFixed(2)}`);
  }
  assert.match(read('src/styles/37-cla-orbital-theme.css'),/--m-pulse: #b13d60/);
  assert.match(read('src/styles/37-cla-orbital-theme.css'),/--m-evidentia: #0f6f8a/);
  assert.match(css,/data-module="evidentia"[^}]*--unav-accent: var\(--m-evidentia\)/);
  assert.match(read('src/styles/38-cla-daylight-studio.css'),/--cla-bg-page: #f5f8ff/);
});
test('CP78.07 interaction contracts remain and true duplicate finder does not remove needed work',()=>{
  const orion=read('src/page/orion/OrionPage.tsx');
  const pulse=read('src/page/pulse/PulsePage.tsx');
  const atlas=read('src/page/atlas/AtlasPage.tsx');
  const haven=read('src/page/haven/HavenPage.tsx');
  assert.match(orion,/scenarioStep === "optimize"/);
  assert.match(pulse,/view === "\/pulse\/checkin"/);
  assert.match(atlas,/view === "\/atlas\/sources"/);
  assert.match(haven,/view === "\/haven\/finance"/);
  assert.match(haven,/view === "\/haven\/scholarships"/);
});
