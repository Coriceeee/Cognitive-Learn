const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");
const page = read("src/page/origo/OrigoPage.tsx");
const app = read("src/App.tsx");
const modules = read("src/lib/routeModules.ts");
const access = read("src/components/common/AccessGate.tsx");
const focused = read("src/lib/focusedModuleRoute.ts");
const nav = read("src/components/common/ModuleSectionNav.tsx");
const registry = read("src/data/moduleSubmodules.ts");
const home = read("src/page/seed/StudentPage.tsx");
const profile = read("src/page/seed/StudentProfilePage.tsx");
const transcript = read("src/page/seed/StudentTranscriptPage.tsx");
const css = read("src/styles/63-cla-origo-workspace.css");
const stylesEntry = read("src/styles.css");

test("ORIGO is a real student workspace backed by existing verified profile and transcript streams", () => {
  assert.ok(page.includes("useVerifiedStudentProfile"));
  assert.ok(page.includes("useAcademicGpaIntegrity"));
  assert.ok(page.includes("summarizeTranscriptCoverage"));
  assert.ok(page.includes("EXAM_ELECTIVES_2026"));
  assert.ok(page.includes("semestersWithData"));
  assert.ok(page.includes("MISMATCH"));
  assert.ok(page.includes("INCOMPLETE"));
  assert.ok(page.includes("LEGACY"));
  for (const forbidden of ["collection(", "addDoc(", "setDoc(", "updateDoc(", "runTransaction("]) assert.ok(!page.includes(forbidden), forbidden);
});

test("ORIGO routes are lazy-loaded, rendered and protected by the existing student access gate", () => {
  for (const route of ["/origo", "/origo/profile", "/origo/transcript", "/origo/data"]) assert.ok(access.includes(route), route);
  assert.ok(modules.includes("origo: () => import('../page/origo/OrigoPage')"));
  assert.ok(modules.includes("if (path === '/origo') return 'origo'"));
  assert.ok(app.includes('path === "/origo"'));
  assert.ok(app.includes('["/origo/profile", "/student/profile"]'));
  assert.ok(app.includes('["/origo/transcript", "/student/transcript"]'));
  assert.ok(app.includes('["/origo/data", "/student/storage"]'));
});

test("legacy SEED deep links resolve to canonical ORIGO paths without removing backward compatibility", () => {
  assert.ok(focused.includes("path === '/student/profile') return '/origo/profile'"));
  assert.ok(focused.includes("path === '/student/transcript') return '/origo/transcript'"));
  assert.ok(focused.includes("path === '/student/storage') return '/origo/data'"));
  assert.ok(access.includes('"/student/profile"'));
  assert.ok(access.includes('"/student/transcript"'));
});

test("the student first action and profile navigation now lead into the ORIGO workspace", () => {
  assert.ok(home.includes(': "/origo/profile";'));
  assert.ok(home.includes('"/origo/transcript"'));
  assert.ok(nav.includes('home: "/origo"'));
  assert.ok(registry.includes('href: "/origo", status: "available"'));
  assert.ok(registry.includes('href: "/origo/profile", status: "available"'));
  assert.ok(registry.includes('href: "/origo/transcript", status: "partial"'));
  assert.ok(profile.includes('href={isAdminPreview ? "/origo?from=admin" : "/origo"}'));
  assert.ok(transcript.includes('href="/origo/profile"'));
});

test("ORIGO explains partial six-semester data, stable curriculum and editable exam choices", () => {
  assert.ok(page.includes("Chưa đủ 6 học kỳ cũng không sao."));
  assert.ok(page.includes("không tự chuyển thành 0"));
  assert.ok(page.includes("Bạn có thể điều chỉnh trong hồ sơ ORIGO"));
  assert.ok(profile.includes("Có thể cập nhật phương án dự kiến"));
  assert.ok(profile.includes("đồng bộ lựa chọn mới sang ATLAS"));
  assert.ok(profile.includes("Tổ hợp 4 môn và Ngoại ngữ 1 đã được lưu cho ba năm THPT"));
  assert.ok(profile.includes("ORIGO → NOESIS → ATLAS → PRONOIA → EVIDENTIA → PRAXIS"));
  assert.ok(page.includes("0/6 học kỳ có dữ liệu"));
});

test("ORIGO workspace has responsive, dark-mode and accessible visual treatment", () => {
  assert.ok(stylesEntry.indexOf("63-cla-origo-workspace.css") > stylesEntry.indexOf("62-cla-guided-student-experience.css"));
  assert.ok(css.includes(".cla-origo-status-grid"));
  assert.ok(css.includes("@media (max-width: 680px)"));
  assert.ok(css.includes('data-theme="dark"'));
  assert.ok(css.includes(":focus-visible"));
  assert.ok(css.includes("prefers-reduced-motion: reduce"));
});
