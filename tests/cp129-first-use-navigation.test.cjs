const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

test("CP129: the student dashboard keeps one clear first-use choice and defers the long explanation", () => {
  const page = read("src/page/seed/StudentPage.tsx");
  const intents = read("src/page/seed/components/StudentIntentGuide.tsx");
  assert.match(page, /<StudentIntentGuide \/>/);
  assert.match(page, /<details className="cla-student-home-method">[\s\S]*?<LearningCircuit/);
  assert.match(page, /Muốn hiểu cách CLA hoạt động/);
  assert.match(intents, /Bạn đang cần CLA giúp điều gì\?/);
  for (const route of ['href: "/atlas/recommendations"', 'href: "/atlas/vietnam"', 'href: "/pronoia"']) {
    assert.ok(intents.includes(route), route);
  }
});

test("CP129: Atlas presents the three decision steps first and defers secondary tools", () => {
  const page = read("src/page/atlas/AtlasPage.tsx");
  const journey = read("src/page/atlas/components/AtlasEvidenceJourney.tsx");
  const catalog = read("src/data/moduleSubmodules.ts");
  assert.match(page, /view !== "\/atlas" && <ModuleSectionNav moduleKey="atlas" \/>/);
  const studentAtlas = catalog.slice(catalog.indexOf('export const studentSubmoduleDirectory:'), catalog.indexOf('  orion: {', catalog.indexOf('export const studentSubmoduleDirectory:')));
  assert.match(studentAtlas, /href: "\/atlas\/subjects"/);
  assert.doesNotMatch(studentAtlas, /\/atlas\/joint|\/atlas\/study-abroad|\/atlas\/compare/);
  assert.match(page, /href="\/atlas\/recommendations">Bắt đầu khám phá ngành/);
  assert.match(page, /Không suy đoán xác suất trúng tuyển/);
  assert.match(journey, /Ba bước để chọn ngành và trường/);
  assert.match(journey, /<details className="cla-atlas-secondary-tools">[\s\S]*?<nav aria-label="Công cụ bổ trợ ATLAS">/);
  for (const route of ['/atlas/compare', '/atlas/sources', '/atlas/scholarships', '/atlas/study-abroad', '/atlas/joint', '/student/exams#cla-exam-reminders']) {
    assert.ok(journey.includes('href="' + route + '"'), route);
  }
});

test("CP129: PRONOIA explains exactly how to use it before exposing technical input details", () => {
  const page = read("src/page/orion/OrionPage.tsx");
  const guide = read("src/page/orion/PronoiaStartGuide.tsx");
  assert.match(page, /view !== "\/orion" && <ModuleSectionNav moduleKey="orion" \/>/);
  assert.match(page, /PRONOIA · LẬP KẾ HOẠCH HỌC TẬP/);
  assert.match(page, /TRẠNG THÁI ĐẦU VÀO/);
  assert.doesNotMatch(page, /strategy\.readinessScore/);
  assert.match(page, /<PronoiaStartGuide[\s\S]*?inputHref=\{routePath\("\/orion\/inputs"\)\}/);
  assert.match(page, /<details className="cla-pronoia-data-preview">[\s\S]*?<ModuleInputObservatory/);
  for (const label of ["Đặt mục tiêu", "So sánh ba cách học", "Chọn kế hoạch và theo dõi"]) assert.ok(guide.includes(label), label);
  assert.ok(guide.includes("/praxis/checkin"));
  assert.match(guide, /không phải cam kết, xác suất trúng tuyển hay dự báo ML đã hiệu chuẩn/);
});

test("CP129: the new workflow layer is responsive, dark-theme aware and reduced-motion safe", () => {
  const entry = read("src/styles.css");
  const css = read("src/styles/70-cla-first-use-workflows.css");
  assert.match(entry, /70-cla-first-use-workflows\.css/);
  for (const token of ["cla-pronoia-start__steps", "cla-atlas-secondary-tools", "cla-student-home-method", "@media (max-width: 860px)", "@media (max-width: 640px)", 'data-theme="dark"', "prefers-reduced-motion"]) {
    assert.ok(css.includes(token), token);
  }
});
