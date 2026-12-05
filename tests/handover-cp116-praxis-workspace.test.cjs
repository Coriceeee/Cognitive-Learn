const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");

test("handover CP116 exposes PRAXIS as the canonical action and adaptation workspace", () => {
  const app = read("src/App.tsx");
  const routes = read("src/lib/routeModules.ts");
  const wrapper = read("src/page/praxis/PraxisPage.tsx");
  const page = read("src/page/pulse/PulsePage.tsx");
  assert.match(app, /path === "\/praxis" \|\| path\.startsWith\("\/praxis\/"\)/);
  assert.match(routes, /praxis: \(\) => import\('\.\.\/page\/praxis\/PraxisPage'\)/);
  assert.match(wrapper, /\.\.\/pulse\/PulsePage/);
  assert.match(page, /sourceView === "\/praxis" \|\| sourceView\.startsWith\("\/praxis\/"\)/);
  assert.match(page, /useModuleDraft<[^\n]+>\("pulse"\)/);
  assert.match(page, /ClosedLoopPanel mode="pulse"/);
  assert.match(page, /PRAXIS · HÀNH ĐỘNG VÀ THÍCH ỨNG/);
  assert.match(page, /Mở chu kỳ &amp; check-in/);
});

test("the student-facing architecture contains six named workspaces and keeps Haven out of the student module grid", () => {
  const clusters = read("src/data/moduleClusters.ts");
  const grid = read("src/components/common/ModuleClusterGrid.tsx");
  const about = read("src/page/main/AboutPage.tsx");
  const nav = read("src/components/common/ModuleSectionNav.tsx");
  for (const name of ["ORIGO", "NOESIS", "ATLAS", "PRONOIA", "EVIDENTIA", "PRAXIS"]) {
    assert.ok(clusters.includes(`name: "${name}"`), `module cluster missing ${name}`);
    assert.ok(about.includes(`name: "${name}"`), `About page missing ${name}`);
  }
  assert.match(clusters, /key: "haven"[\s\S]*?visibleFor: \["admin"\]/);
  assert.match(grid, /"evidentia-passport"/);
  assert.doesNotMatch(grid.match(/const moduleOrder[\s\S]*?\];/)?.[0] ?? "", /haven-support/);
  assert.match(nav, /brandName: "PRAXIS", home: "\/praxis"/);
  assert.match(nav, /brandName: "EVIDENTIA", home: "\/evidentia"/);
});

test("PRAXIS routes are protected and support direct entry while legacy Pulse routes remain compatible", () => {
  const access = read("src/components/common/AccessGate.tsx");
  const experience = read("src/lib/routeExperience.ts");
  const focused = read("src/lib/focusedModuleRoute.ts");
  const vercel = JSON.parse(read("vercel.json"));
  for (const route of ["/praxis", "/praxis/progress", "/praxis/reports", "/praxis/actions", "/praxis/inputs", "/praxis/checkin", "/praxis/audit"]) {
    assert.ok(access.includes(`"${route}"`), `AccessGate missing ${route}`);
    assert.ok(experience.includes(`'${route}'`), `route title missing ${route}`);
    assert.ok(vercel.rewrites.some(rule => rule.source === route && rule.destination === "/index.html"), `Vercel rewrite missing ${route}`);
  }
  assert.match(access, /"\/pulse", "\/pulse\/progress", "\/pulse\/reports", "\/pulse\/actions"/);
  assert.match(focused, /'\/praxis#cla-closed-loop':'\/praxis\/checkin'/);
});

test("PRAXIS retains existing cycle persistence and links decisions to EVIDENTIA", () => {
  const page = read("src/page/pulse/PulsePage.tsx");
  const closedLoop = read("src/components/journey/ClosedLoopPanel.tsx");
  const evidence = read("src/page/evidentia/EvidentiaPage.tsx");
  const journeyHook = read("src/lib/useClosedLoopJourney.ts");
  assert.match(page, /ClosedLoopPanel mode="pulse"/);
  assert.match(closedLoop, /useClosedLoopJourney\(\)/);
  assert.match(journeyHook, /learning_journeys/);
  assert.match(closedLoop, /href="\/pronoia#cla-closed-loop"/);
  assert.match(closedLoop, /href="\/praxis\/checkin#cla-closed-loop"/);
  assert.match(evidence, /useClosedLoopJourney\(\)/);
  assert.doesNotMatch(page, /collection\(db, "praxis"/);
});
