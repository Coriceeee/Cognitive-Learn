const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

test("UX-V7-02: Student dashboard gives a verified profile-aware next action and a plain-language four-stage journey", () => {
  const page = read("src/page/seed/StudentPage.tsx");
  const circuit = read("src/page/seed/components/LearningCircuit.tsx");
  assert.match(page, /import LearningCircuit from ".\/components\/LearningCircuit"/);
  assert.match(page, /<LearningCircuit/);
  assert.match(page, /hasProfile=\{hasProfile\}/);
  assert.match(page, /gpaStatus=\{gpaIntegrity\.status\}/);
  assert.match(page, /Hiểu học lực\.<br\/><span>Chọn ngành, trường có căn cứ\./);
  assert.match(page, /academicSummary/);
  assert.match(page, /gpaIntegrity\.status === "VERIFIED"/);
  assert.match(page, /nextActionHref/);
  assert.match(page, /nextActionLabel/);
  for (const label of ["Tạo hồ sơ học tập", "Hiểu năng lực của bạn", "Khám phá ngành và trường", "Biến mục tiêu thành kế hoạch"]) {
    assert.ok(circuit.includes(label), "missing learner stage: " + label);
  }
  for (const href of ['profilePath', 'reviewPath', 'href:!hasProfile?profilePath:shouldHoldAnalysis?reviewPath:"/noesis"', 'href:"/atlas"', 'href:"/pronoia"', 'href="/praxis/checkin"', 'href="/praxis"', 'href="/atlas/scholarships"']) {
    assert.ok(circuit.includes(href), "missing student destination: " + href);
  }
  assert.match(circuit, /const activeId:Stage\["id"\]\s*=\s*!hasProfile\s*\|\|\s*shouldHoldAnalysis/);
  assert.match(circuit, /const isChecking = gpaStatus==="loading" \|\| gpaStatus==="syncing"/);
  assert.match(circuit, /ĐANG ĐỐI SOÁT/);
  assert.match(page, /gpaCheckPending/);
  assert.match(page, /shouldHoldAnalysis/);
  assert.match(circuit, /BẠN LÀM GÌ\?/);
  assert.match(circuit, /CLA XỬ LÝ GÌ\?/);
  assert.match(circuit, /CLA xử lý dữ liệu như thế nào/);
  assert.match(circuit, /Khi nào bạn nên quay lại/);
  assert.match(circuit, /KHI CẦN/);
  assert.match(page, /isAdminPreview &&/);
  assert.doesNotMatch(page, /href:\s*["']\/admin/);
  assert.doesNotMatch(circuit, /<svg|cla-circuit-map|onMouseEnter|cla-journey-next/);
});

test("UX-V7-03: Student module navigator filters actions and uses real links only", () => {
  const grid = read("src/components/common/ModuleClusterGrid.tsx");
  const catalog = read("src/data/moduleSubmodules.ts");
  const finder = read("src/page/seed/StudentModulesPage.tsx");
  assert.match(grid, /Tìm chức năng trong phân hệ/);
  assert.match(grid, /filteredActions/);
  assert.match(grid, /module-path-action-open/);
  assert.match(grid, /status === "planned"/);
  assert.match(catalog, /studentSubmoduleDirectory/);
  assert.match(catalog, /id: "scholarships", title: "Học bổng có nguồn"/);
  const atlasJourney = read("src/page/atlas/components/AtlasEvidenceJourney.tsx");
  const studentCatalogStart = catalog.indexOf("export const studentSubmoduleDirectory:");
  const atlasStart = catalog.indexOf("  atlas: {", studentCatalogStart);
  const orionStart = catalog.indexOf("  orion: {", atlasStart);
  const studentAtlas = catalog.slice(atlasStart, orionStart);
  for (const href of ["/atlas/vietnam", "/atlas/recommendations", "/atlas/subjects"]) {
    assert.ok(studentAtlas.includes('href: "' + href + '"'), "missing primary ATLAS task: " + href);
  }
  for (const href of ["/atlas/compare", "/atlas/sources", "/atlas/scholarships", "/atlas/study-abroad", "/atlas/joint"]) {
    assert.ok(!studentAtlas.includes('href: "' + href + '"'), "secondary tool should not crowd student navigation: " + href);
    assert.ok(atlasJourney.includes('href="' + href + '"'), "secondary ATLAS tool is not reachable from the journey: " + href);
  }
  assert.match(finder, /item.status !== "planned"/);
});

test("UX-V7-04: Admin remains outside student navigation", () => {
  const admin = read("src/page/nexus/AdminPage.tsx");
  const student = read("src/page/seed/StudentPage.tsx");
  assert.match(admin, /NEXUS CONSOLE/);
  assert.match(admin, /CHỨC NĂNG QUẢN TRỊ/);
  assert.doesNotMatch(student, /\/admin\/diagnostics/);
  assert.doesNotMatch(student, /Nexus Console/);
});

test("UX-V7-05: V7 UI layer is imported and has responsive/accessibility treatments", () => {
  const styles = read("src/styles.css");
  const ux = read("src/styles/20-ux-v7.css");
  assert.match(styles, /20-ux-v7\.css/);
  assert.ok(styles.indexOf('20-ux-v7.css') < styles.indexOf('99-responsive.css'));
  assert.ok(styles.indexOf('99-responsive.css') < styles.indexOf('21-cla-design-system.css'));
  assert.match(ux, /max-width:900px/);
  assert.match(ux, /max-width:640px/);
  assert.match(ux, /focus-visible/);
  assert.match(ux, /prefers-reduced-motion/);
  assert.match(ux, /cla-chat-header-mascot/);
});


test("CP28-01: account roles remain Firestore-sourced without a login role selector", () => {
  const userMenu = read("src/components/common/UserMenu.tsx");
  const login = read("src/page/auth/LoginPage.tsx");
  const admin = read("src/page/nexus/AdminPage.tsx");
  for (const label of ["Học sinh", "Quản trị viên"]) {
    assert.ok(userMenu.includes(label), `missing account role label: ${label}`);
  }
  assert.match(userMenu, /profile\?\.role/);
  assert.match(userMenu, /Vai trò hiện tại/);
  assert.match(userMenu, /profile\?\.active === true/);
  assert.doesNotMatch(userMenu, /profile\?\.active !== false/);
  assert.match(login, /const role: UserRole = "student"/);
  assert.match(login, /await createUserProfile/);
  assert.match(login, /active: true/);
  assert.match(login, /checkAccountDocument/);
  assert.match(login, /getDocFromServer/);
  assert.match(login, /Tài khoản học sinh được tạo tự động/);
  assert.doesNotMatch(login, /const role: UserRole = "admin"/);
  assert.doesNotMatch(login, /role-tabs|role-selector|Chọn vai trò/);
  assert.doesNotMatch(userMenu, /Giáo viên|Phụ huynh/);
  assert.match(admin, /Không gian học sinh và quản trị/);
  assert.match(admin, /ROLE WORKSPACES · ADMIN PREVIEW/);
  assert.match(admin, /không đổi vai trò tài khoản/);
});

test("CP28-02: CLA design system is loaded last and chat is light", () => {
  const styles = read("src/styles.css");
  const theme = read("src/styles/21-cla-design-system.css");
  assert.match(styles, /21-cla-design-system\.css/);
  assert.ok(styles.indexOf("20-ux-v7.css") < styles.indexOf("21-cla-design-system.css"));
  assert.match(theme, /--cla-hero/);
  for (const file of ["11-cognitive-growth.css", "12-lumen.css", "16-shared-reports.css", "19-module-subnav.css"]) {
    assert.ok(styles.includes(file), `missing global style import: ${file}`);
  }
  assert.match(theme, /\.cla-chat-context-link/);
  assert.match(theme, /\.cla-chat-panel\s*\{[\s\S]*?background:\s*#fff\s*!important/);
  assert.match(theme, /\.nexus-rail\s*\{[\s\S]*?linear-gradient\(180deg, #f8fbff/);
  assert.match(theme, /\.cla-study-abroad-page\s*\{[\s\S]*?background:\s*var\(--cla-page\)/);
});
