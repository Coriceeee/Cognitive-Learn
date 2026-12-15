const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

test("CP128: the student home explains the product in plain language", () => {
  const page = read("src/page/seed/StudentPage.tsx");
  const guide = read("src/page/seed/components/StudentIntentGuide.tsx");
  assert.match(page, /Hiểu năng lực\.<br\/><span>Chọn ngành, trường có căn cứ\./);
  assert.match(page, /Cognitive Learn AI giúp bạn phân tích học bạ, khám phá ngành và trường/);
  assert.match(page, /<StudentIntentGuide \/>/);
  assert.match(guide, /Bạn đang cần CLA giúp điều gì\?/);
  for (const label of ["Bạn chưa biết chọn ngành", "Bạn đã có ngành hoặc trường mục tiêu", "Bạn muốn biến mục tiêu thành kế hoạch"]) assert.ok(guide.includes(label), label);
  assert.match(guide, /môn học bạn quan tâm/);
  assert.doesNotMatch(guide, /\\bEm\\b|\\bem\\b/);
  for (const route of ['href: "/atlas/recommendations"', 'href: "/atlas/vietnam"', 'href: "/pronoia"']) assert.ok(guide.includes(route), route);
  assert.doesNotMatch(guide, /\b(?:SEED|LUMEN|ATLAS|ORION|PULSE|HAVEN)\b/);
});

test("CP128: abstract orbit is replaced by concrete outcomes without changing the verified next action", () => {
  const page = read("src/page/seed/StudentPage.tsx");
  assert.match(page, /cla-student-home-outcomes/);
  for (const label of ["Hiểu năng lực học tập", "Khám phá ngành và trường", "Lập kế hoạch và theo dõi"]) assert.ok(page.includes(label), label);
  assert.doesNotMatch(page, /cla-student-home-orbit/);
  assert.match(page, /const nextActionHref = !hasProfile \? profilePath : shouldHoldAnalysis \? reviewHref : "\/noesis";/);
  assert.match(page, /gpaIntegrity\.status === "VERIFIED"/);
  assert.match(page, /href={nextActionHref}/);
});

test("CP128: first-use routes are accessible without pretending every task needs a transcript", () => {
  const guide = read("src/page/seed/components/StudentIntentGuide.tsx");
  assert.match(guide, /Chưa có học bạ\? Bạn vẫn có thể khám phá ngành và tra cứu tuyển sinh/);
  assert.match(guide, /Phân tích năng lực chỉ mở khi dữ liệu học tập đáp ứng điều kiện/);
  assert.doesNotMatch(guide, /xác suất đỗ|chắc chắn phù hợp/i);
});

test("CP128: the intent surface is responsive, keyboard accessible and theme-aware", () => {
  const css = read("src/styles/69-cla-student-intent-start.css");
  const entry = read("src/styles.css");
  assert.match(entry, /69-cla-student-intent-start\.css/);
  for (const token of ["cla-student-intent__grid", "@media (max-width: 900px)", "@media (max-width: 640px)", ":focus-visible", 'data-theme="dark"', "prefers-reduced-motion"]) assert.ok(css.includes(token), token);
});
