const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");
const page = read("src/page/seed/StudentPage.tsx");
const circuit = read("src/page/seed/components/LearningCircuit.tsx");
const styles = read("src/styles/62-cla-guided-student-experience.css");
const entry = read("src/styles.css");

test("a first-time learner sees a plain-language starting point and one state-aware next action", () => {
  assert.ok(page.includes("BẮT ĐẦU TỪ ĐÂY"));
  assert.ok(page.includes("Bạn chỉ cần bắt đầu bằng hồ sơ và điểm số đang có."));
  assert.ok(page.includes("nextActionHref"));
  assert.ok(page.includes("nextActionLabel"));
  assert.ok(circuit.includes("BẮT ĐẦU TẠI ĐÂY"));
});

test("the four visible stages describe student tasks rather than internal module names", () => {
  for (const label of [
    "Tạo hồ sơ học tập",
    "Hiểu năng lực của bạn",
    "Khám phá ngành và trường",
    "Biến mục tiêu thành kế hoạch",
  ]) assert.ok(circuit.includes(label), label);
  for (const internalName of ["ORIGO", "NOESIS", "PRONOIA", "EVIDENTIA", "PRAXIS"]) {
    assert.ok(!circuit.includes(internalName), internalName);
  }
  assert.ok(circuit.includes("Bốn bước sử dụng Cognitive Learn AI"));
});

test("evidence and source inspection are available in context without becoming separate jargon-heavy destinations", () => {
  assert.ok(circuit.includes('href="/lumen/evidence"'));
  assert.ok(circuit.includes('href="/atlas/sources"'));
  assert.ok(circuit.includes('href="/pulse/checkin"'));
  assert.ok(circuit.includes('href="/student/guide"'));
});

test("secondary explanations are progressively disclosed and do not crowd the default view", () => {
  assert.ok(circuit.includes('<details className="cla-student-journey-card__details">'));
  assert.ok(circuit.includes("<summary><span>CLA XỬ LÝ GÌ?</span>"));
  assert.ok(circuit.includes("BẠN LÀM GÌ?"));
  assert.ok(circuit.includes("BẠN NHẬN ĐƯỢC"));
});

test("the new layout removes decorative orbit, prioritizes the real student snapshot and supports mobile/dark/accessibility", () => {
  assert.ok(entry.indexOf('62-cla-guided-student-experience.css') > entry.indexOf('61-cla-astryx-foundation.css'));
  assert.match(styles, /.cla-student-home-orbits*{s*display:s*none;/);
  assert.match(styles, /grid-template-columns:s*repeat(2,s*minmax(0,s*1fr))/);
  assert.match(styles, /@medias*(max-width:s*720px)/);
  assert.match(styles, /data-theme="dark"/);
  assert.match(styles, /:focus-visible/);
  assert.match(styles, /prefers-reduced-motion/);
});
