const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const circuit = read("src/page/seed/components/LearningCircuit.tsx");
const page = read("src/page/seed/StudentPage.tsx");
const header = read("src/page/seed/components/StudentHeader.tsx");
const guide = read("src/page/seed/StudentGuidePage.tsx");
const app = read("src/App.tsx");
const css = read("src/styles/58-cla-student-home-redesign.css");

test("homepage speaks in student outcomes and presents one state-aware next action", () => {
  assert.match(page, /Chọn ngành, chọn trường bằng hiểu biết về chính mình/);
  assert.match(page, /nextActionHref/);
  assert.match(page, /nextActionLabel/);
  assert.match(page, /Nhập học bạ để bắt đầu/);
  assert.match(page, /Kiểm tra bảng điểm/);
  assert.match(page, /Xem phân tích năng lực/);
  assert.match(page, /Xem 4 bước sử dụng/);
  assert.doesNotMatch(page, /cla-student-welcome__flow/);
});

test("the four main journey steps are understandable without module jargon", () => {
  const start = circuit.indexOf("const stages: Stage[] = [");
  const end = circuit.indexOf("const activeStage", start);
  assert.ok(start >= 0 && end > start);
  const stages = circuit.slice(start, end);
  assert.deepEqual([...stages.matchAll(/code:\s*"(SEED|LUMEN|ATLAS|ORION)"/g)].map(x => x[1]), ["SEED", "LUMEN", "ATLAS", "ORION"]);
  for (const phrase of ["Nhập học bạ", "Hiểu năng lực", "Chọn ngành và trường", "Lập kế hoạch và theo dõi"]) assert.ok(stages.includes(phrase), phrase);
  for (const href of ["profilePath", '"/lumen"', '"/atlas"', '"/orion"', '"/pulse/checkin"']) assert.ok(stages.includes(href), href);
  assert.match(circuit, /BẠN NHẬN ĐƯỢC/);
  assert.match(circuit, /BƯỚC TIẾP THEO/);
  assert.match(circuit, /aria-current=\{current \? "step" : undefined\}/);
});

test("homepage removes duplicate journey panels and keeps return-use guidance concise", () => {
  assert.match(circuit, /cla-student-return-hint/);
  assert.match(circuit, /Khi có điểm mới/);
  assert.match(circuit, /Không cần đăng nhập mỗi ngày cho đủ lượt/);
  assert.doesNotMatch(circuit, /cla-journey-next|cla-student-return-loop|cla-student-support-strip/);
  assert.match(circuit, /cla-student-dataflow-details/);
  assert.match(circuit, /CLA xử lý dữ liệu như thế nào/);
  assert.match(circuit, /Gemini hỗ trợ giải thích và hỏi đáp/);
});

test("HAVEN and companion remain optional tools outside the four-step core journey", () => {
  const coreStart = circuit.indexOf("const stages: Stage[] = [");
  const coreEnd = circuit.indexOf("const dataFlow=[", coreStart);
  const core = circuit.slice(coreStart, coreEnd);
  assert.doesNotMatch(core, /HAVEN|PULSE/);
  assert.match(circuit, /const supportStep =/);
  assert.match(circuit, /href=\{supportStep.href\}/);
  assert.match(circuit, /href="\/student\/companion"/);
  assert.match(circuit, /href="\/student\/modules"/);
});

test("student navigation contains only three primary destinations and compact account controls", () => {
  assert.match(header, /Hành trình/);
  assert.match(header, /Cách sử dụng/);
  assert.match(header, /Hồ sơ của tôi/);
  assert.match(header, /<UserMenu compact\/>/);
  assert.doesNotMatch(header, /Quyền dữ liệu|Đồng hành mỗi ngày|Giới thiệu|Liên hệ/);
  const menu = read("src/components/common/UserMenu.tsx");
  assert.match(menu, /compact\?: boolean/);
  assert.match(menu, /!compact/);
});

test("guide and chatbot remain accessible without competing with first-use flow", () => {
  assert.match(guide, /Đi theo 4 chặng/);
  assert.match(guide, /chatbot nổi có thể hỗ trợ ở mọi bước/);
  assert.match(app, /<FloatingAdvisorChat \/>/);
  assert.match(circuit, /href="\/student\/guide"/);
  assert.match(circuit, /href="\/student\/consent"/);
});

test("redesigned homepage is responsive, keyboard accessible and supports dark theme", () => {
  assert.match(css, /\.cla-student-steps/);
  assert.match(css, /@media \(max-width: 1040px\)/);
  assert.match(css, /@media \(max-width: 560px\)/);
  assert.match(css, /:root\[data-theme="dark"\]/);
  assert.match(css, /:focus-visible/);
});
