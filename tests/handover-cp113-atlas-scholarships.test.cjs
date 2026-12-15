const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");

test("handover CP113 exposes sourced scholarships inside the canonical ATLAS workspace", () => {
  const page = read("src/page/atlas/AtlasPage.tsx");
  const workspace = read("src/page/atlas/components/AtlasScholarshipWorkspace.tsx");
  const explorer = read("src/page/haven/HavenScholarshipExplorer.tsx");
  assert.match(page, /view === "\/atlas\/scholarships" && <AtlasScholarshipWorkspace \/>/);
  assert.match(workspace, /HavenScholarshipExplorer[\\s\\S]*moduleLabel="ATLAS"/);
  assert.match(explorer, /moduleLabel = "HAVEN"/);
  assert.match(explorer, /không phải kết quả xét đủ điều kiện hoặc xác suất nhận học bổng/);
  assert.match(explorer, /Ngày rà soát nguồn:/);
});

test("ATLAS scholarship route is lazy-routed, authorized and rewritten for direct entry", () => {
  const app = read("src/App.tsx");
  const access = read("src/components/common/AccessGate.tsx");
  const focused = read("src/lib/focusedModuleRoute.ts");
  const vercel = JSON.parse(read("vercel.json"));
  assert.match(app, /"\/atlas\/scholarships"/);
  assert.match(access, /"\/atlas\/scholarships"/);
  assert.match(focused, /path === '\/haven\/scholarships'\) return '\/atlas\/scholarships'/);
  assert.match(focused, /'\/haven#haven-scholarships':'\/atlas\/scholarships'/);
  assert.ok(vercel.rewrites.some(rule => rule.source === "/atlas/scholarships" && rule.destination === "/index.html"));
});

test("student navigation and guide present scholarships as an ATLAS opportunity, not a separate Haven destination", () => {
  const registry = read("src/data/moduleSubmodules.ts");
  const nav = read("src/components/common/ModuleSectionNav.tsx");
  const guide = read("src/page/seed/StudentGuidePage.tsx");
  assert.match(registry, /id: "scholarships", title: "Học bổng có nguồn"[\s\S]*?href: "\/atlas\/scholarships"/);
  assert.match(nav, /"\/atlas\/scholarships": "Học bổng có nguồn"/);
  assert.match(guide, /href: "\/atlas\/scholarships"/);
  assert.match(guide, /Học bổng có nguồn — phần bổ trợ/);
});
