const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const circuit = fs.readFileSync(path.join(root, "src/page/seed/components/LearningCircuit.tsx"), "utf8");
const page = fs.readFileSync(path.join(root, "src/page/seed/StudentPage.tsx"), "utf8");
const guide = fs.readFileSync(path.join(root, "src/page/seed/StudentGuidePage.tsx"), "utf8");
const app = fs.readFileSync(path.join(root, "src/App.tsx"), "utf8");

const coreSteps = [
  "SEED · Bản sắc học tập",
  "LUMEN · Dấu vân tay trí tuệ",
  "ATLAS · Bản đồ tương lai",
  "ORION + PULSE · Kế hoạch & theo dõi",
];
const coreTaskLabels = [
  "Bước 1 · Hồ sơ học tập",
  "Bước 2 · Phân tích năng lực",
  "Bước 3 · Khám phá ngành, trường và tuyển sinh",
  "Bước 4 · Chọn chiến lược, ghi nhận thực hiện và đánh giá lại",
];

test("dashboard explains the student outcome before naming the modules", () => {
  assert.match(page, /Từ học bạ đến lựa chọn đại học có căn cứ/);
  assert.match(page, /cla-student-welcome__flow/);
  assert.match(circuit, /BỐN CHẶNG SỬ DỤNG CLA/);
  assert.match(circuit, /Từ học bạ đến nguyện vọng, từng bước một/);
  assert.match(circuit, /Bạn không cần nhớ tên các phân hệ/);
  assert.match(circuit, /Bốn chặng sử dụng Cognitive Learn AI/);
  assert.match(circuit, /Từ học bạ đến nguyện vọng, từng bước một/);
  assert.match(circuit, /VIỆC NÊN LÀM TIẾP THEO|BẮT ĐẦU TẠI ĐÂY/);
  assert.match(guide, /chatbot nổi có thể hỗ trợ ở mọi bước/);
  assert.doesNotMatch(circuit, /Learning Network|onMouseEnter|<svg/);
});

test("dashboard groups internal modules into four user-facing stages and keeps Haven optional", () => {
  const start = circuit.indexOf("const stages: JourneyStage[] = [");
  const end = circuit.indexOf("const dataFlow = [", start);
  assert.ok(start >= 0 && end > start);
  const core = circuit.slice(start, end);
  const codes = [...core.matchAll(/code:\s*"(SEED|LUMEN|ATLAS|ORION)"/g)].map(match => match[1]);
  assert.deepEqual(codes, ["SEED", "LUMEN", "ATLAS", "ORION"]);
  assert.match(core, /href:\s*profilePath/);
  for (const route of ["/lumen", "/atlas", "/orion", "/pulse/checkin"]) assert.ok(core.includes(route), route);
  const supportStart = circuit.indexOf("const supportStep = {");
  const supportEnd = circuit.indexOf("export default function LearningCircuit", supportStart);
  const support = circuit.slice(supportStart, supportEnd);
  assert.match(support, /code: "HAVEN"/);
  assert.match(support, /Học bổng & tài chính/);
  assert.match(support, /href: "\/haven\/scholarships"/);
  assert.match(circuit, /KHÔNG BẮT BUỘC · KHI CẦN/);
  assert.match(circuit, /ORION \+ PULSE · HÀNH ĐỘNG/);
  assert.match(circuit, /Kế hoạch → thực hiện → check-in → đánh giá lại/);
  assert.match(circuit, /cla-student-route-grid/);
  assert.match(circuit, /cla-student-return-loop/);
  assert.match(circuit, /cla-student-dataflow-details/);
});

test("student guide lists exactly four user-facing stages in the same order", () => {
  const start = guide.indexOf("const steps: GuideStep[] = [");
  const end = guide.indexOf("const supportStep: GuideStep", start);
  assert.ok(start >= 0 && end > start, "core steps and optional support step must be separate");
  const core = guide.slice(start, end);
  let previous = -1;
  for (const name of coreSteps) {
    const position = core.indexOf(name);
    assert.ok(position > previous, "Expected " + name + " after the previous step");
    previous = position;
  }
  for (const label of coreTaskLabels) assert.ok(core.includes(label), label);
  assert.equal((core.match(/number: "0[1-4]"/g) || []).length, 4);
  assert.doesNotMatch(core, /HAVEN/);
});

test("Haven is documented separately as optional support, not a required journey step", () => {
  const start = guide.indexOf("const supportStep: GuideStep");
  const end = guide.indexOf("function StatusLabel", start);
  assert.ok(start >= 0 && end > start);
  const support = guide.slice(start, end);
  assert.match(support, /HAVEN · Hành trang thế giới/);
  assert.match(support, /Học bổng & tài chính/);
  assert.match(support, /Không bắt buộc/);
  assert.match(guide, /KHÔNG GIAN BỔ TRỢ · TÙY CHỌN/);
});

test("guide is user-facing and states the current Pulse limitation", () => {
  assert.match(guide, /Cách sử dụng CLA/);
  assert.match(guide, /Đi theo 4 chặng/);
  assert.match(guide, /ORION \+ PULSE/);
  assert.match(guide, /Pulse chưa tự tổng hợp đầy đủ mọi kết quả liên phân hệ/);
  assert.match(guide, /chatbot nổi có thể hỗ trợ ở mọi bước/);
  assert.doesNotMatch(guide, /Hướng dẫn vận hành/);
});

test("the existing floating advisor remains globally mounted", () => {
  assert.match(app, /<FloatingAdvisorChat \/>/);
});
