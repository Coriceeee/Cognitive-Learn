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
  assert.ok(page.includes("Chưa cần chọn ngành hoặc trường ngay. Hãy bắt đầu với thông tin và điểm số bạn đang có."));
  assert.ok(page.includes("nextActionHref"));
  assert.ok(page.includes("nextActionLabel"));
  assert.ok(circuit.includes("BẮT ĐẦU TẠI ĐÂY"));
  assert.ok(circuit.includes('const isChecking = gpaStatus==="loading" || gpaStatus==="syncing";'));
  assert.ok(circuit.includes('const activeId:Stage["id"] = !hasProfile || shouldHoldAnalysis'));
  assert.ok(circuit.includes("href:hasProfile&&shouldHoldAnalysis?reviewPath:profilePath"));
  assert.ok(circuit.includes('aria-current={current?"step":undefined}'));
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
  assert.ok(circuit.includes("Cách CLA đưa bạn từ dữ liệu đến quyết định"));
  assert.ok(circuit.includes("Mỗi bước cho biết bạn cần làm gì, CLA xử lý dữ liệu nào và bạn nhận được gì."));
});

test("evidence and source inspection are available in context without becoming separate jargon-heavy destinations", () => {
  assert.ok(circuit.includes('href="/noesis/evidence"'));
  assert.ok(circuit.includes('href="/atlas/sources"'));
  assert.ok(circuit.includes('href="/praxis/checkin"'));
  assert.ok(circuit.includes('href="/student/guide"'));
});

test("all four journey stages show CLA processing and learner outcomes without an extra click", () => {
  assert.ok(circuit.includes('<div className="cla-student-journey-card__details">'));
  assert.ok(circuit.includes('className="cla-student-journey-card__details-heading"'));
  assert.ok(!circuit.includes('<details className="cla-student-journey-card__details">'));
  assert.ok(circuit.includes("CLA XỬ LÝ GÌ?"));
  assert.ok(circuit.includes("BẠN LÀM GÌ?"));
  assert.ok(circuit.includes("BẠN NHẬN ĐƯỢC"));
  assert.ok(styles.includes(".cla-student-journey-card__details-heading"));
});

test("the new layout removes decorative orbit, prioritizes the real student snapshot and supports mobile/dark/accessibility", () => {
  assert.ok(entry.indexOf('62-cla-guided-student-experience.css') > entry.indexOf('61-cla-astryx-foundation.css'));
  assert.ok(styles.includes(".cla-student-home-orbit { display: none; }"));
  assert.ok(styles.includes("grid-template-columns: repeat(2, minmax(0, 1fr));"));
  assert.ok(styles.includes("@media (max-width: 720px)"));
  assert.ok(styles.includes('data-theme="dark"'));
  assert.ok(styles.includes(":focus-visible"));
  assert.ok(styles.includes("prefers-reduced-motion: reduce"));
});
