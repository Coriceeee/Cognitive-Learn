const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const circuit = fs.readFileSync(path.join(root, "src/page/seed/components/LearningCircuit.tsx"), "utf8");
const guide = fs.readFileSync(path.join(root, "src/page/seed/StudentGuidePage.tsx"), "utf8");
const app = fs.readFileSync(path.join(root, "src/App.tsx"), "utf8");

const coreSteps = [
  "SEED · Hồ sơ học tập",
  "LUMEN · Phân tích năng lực",
  "ATLAS · Ngành, trường & tuyển sinh",
  "ORION · Lập kế hoạch đạt mục tiêu",
  "PULSE · Theo dõi tiến độ",
];

test("dashboard explains the five core steps and one optional support space", () => {
  assert.match(circuit, /5 bước chính\. 1 không gian bổ trợ\./);
  assert.match(circuit, /SEED → LUMEN → ATLAS → ORION → PULSE/);
  assert.match(circuit, /phase:"BỔ TRỢ · KHI CẦN"/);
  assert.match(circuit, /TÙY CHỌN/);
  assert.match(circuit, /Trợ lý chat nổi có thể hỗ trợ ở mọi bước/);
});

test("dashboard keeps all six student spaces but marks Haven as optional", () => {
  const codes = [...circuit.matchAll(/\{ code:"(SEED|LUMEN|ATLAS|ORION|PULSE|HAVEN)"/g)].map(match => match[1]);
  assert.deepEqual(codes, ["SEED", "LUMEN", "ATLAS", "ORION", "PULSE", "HAVEN"]);
  assert.match(circuit, /title:"Học bổng & tài chính"/);
  assert.match(circuit, /Không bắt buộc trong hành trình chính/);
});

test("student guide lists exactly five core steps in the same order", () => {
  const start = guide.indexOf("const steps: GuideStep[] = [");
  const end = guide.indexOf("const supportStep: GuideStep", start);
  assert.ok(start >= 0 && end > start, "core steps and optional support step must be separate");
  const core = guide.slice(start, end);
  let previous = -1;
  for (const name of coreSteps) {
    const position = core.indexOf(name);
    assert.ok(position > previous, `Expected ${name} after the previous core step`);
    previous = position;
  }
  assert.equal((core.match(/number: "0[1-5]"/g) || []).length, 5);
  assert.doesNotMatch(core, /HAVEN/);
});

test("Haven is documented separately as optional support, not a required journey step", () => {
  const start = guide.indexOf("const supportStep: GuideStep");
  const end = guide.indexOf("function StatusLabel", start);
  assert.ok(start >= 0 && end > start);
  const support = guide.slice(start, end);
  assert.match(support, /HAVEN · Học bổng & tài chính/);
  assert.match(support, /Không bắt buộc/);
  assert.match(guide, /KHÔNG GIAN BỔ TRỢ · TÙY CHỌN/);
});

test("guide is user-facing and states the current Pulse limitation", () => {
  assert.match(guide, /Cách sử dụng CLA/);
  assert.match(guide, /Pulse chưa tự tổng hợp đầy đủ mọi kết quả liên phân hệ/);
  assert.match(guide, /chatbot nổi có thể hỗ trợ ở mọi bước/);
  assert.doesNotMatch(guide, /Hướng dẫn vận hành/);
});

test("the existing floating advisor remains globally mounted", () => {
  assert.match(app, /<FloatingAdvisorChat \/>/);
});
