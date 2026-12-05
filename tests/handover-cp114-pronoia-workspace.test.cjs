const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");

test("handover CP114 exposes PRONOIA as the canonical student decision workspace", () => {
  const app = read("src/App.tsx");
  const modules = read("src/lib/routeModules.ts");
  const page = read("src/page/orion/OrionPage.tsx");
  const wrapper = read("src/page/pronoia/PronoiaPage.tsx");
  const nav = read("src/components/common/ModuleSectionNav.tsx");
  assert.match(app, /path === "\/pronoia" \|\| path\.startsWith\("\/pronoia\/"\)/);
  assert.match(modules, /pronoia: \(\) => import\('\.\.\/page\/pronoia\/PronoiaPage'\)/);
  assert.match(wrapper, /\.\.\/orion\/OrionPage/);
  assert.match(page, /sourceView === "\/pronoia" \|\| sourceView\.startsWith\("\/pronoia\/"\)/);
  assert.match(page, /useModuleDraft<[^\n]+>\("orion"\)/);
  assert.match(page, /ClosedLoopPanel mode="orion"/);
  assert.match(page, /PRONOIA · PHÒNG THÍ NGHIỆM QUYẾT ĐỊNH/);
  assert.match(nav, /brandName: "PRONOIA", home: "\/pronoia"/);
});

test("PRONOIA routes are protected and support direct entry without breaking legacy Orion routes", () => {
  const access = read("src/components/common/AccessGate.tsx");
  const experience = read("src/lib/routeExperience.ts");
  const focused = read("src/lib/focusedModuleRoute.ts");
  const vercel = JSON.parse(read("vercel.json"));
  for (const route of ["/pronoia", "/pronoia/inputs", "/pronoia/scenarios", "/pronoia/roadmap", "/pronoia/finance"]) {
    assert.ok(access.includes(`"${route}"`), `AccessGate missing ${route}`);
    assert.ok(experience.includes(`'${route}'`), `route title missing ${route}`);
    assert.ok(vercel.rewrites.some(rule => rule.source === route && rule.destination === "/index.html"), `Vercel rewrite missing ${route}`);
  }
  assert.match(access, /"\/orion", "\/orion\/inputs", "\/orion\/scenarios", "\/orion\/roadmap"/);
  assert.match(focused, /'\/orion#orion-scenarios':'\/orion\/scenarios'/);
});

test("PRONOIA makes assumptions, sensitivity and financial scenarios explicit without inventing probability", () => {
  const page = read("src/page/orion/OrionPage.tsx");
  const workbench = read("src/page/orion/OrionDecisionWorkbench.tsx");
  const tradeoff = read("src/page/orion/OrionScenarioTradeoff.tsx");
  const finance = read("src/page/haven/HavenBudgetScenario.tsx");
  assert.match(page, /Điểm khả thi và mức tăng hiển thị là chỉ số heuristic cố định/);
  assert.match(page, /Mở phòng mô phỏng ngân sách và chi phí/);
  assert.match(page, /HavenBudgetScenario moduleLabel="PRONOIA"/);
  assert.match(workbench, /Giờ học tối đa mỗi tuần/);
  assert.match(tradeoff, /không phải xác suất đỗ, dự báo ML đã hiệu chuẩn/);
  assert.match(finance, /moduleLabel="HAVEN"/);
  assert.match(finance, /Không lưu hoặc gửi dữ liệu/);
  assert.doesNotMatch(finance, /useModuleDraft|setDoc\(|addDoc\(|fetch\(/);
});
