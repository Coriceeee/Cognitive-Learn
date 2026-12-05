const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");

test("handover CP115 exposes a student-owned EVIDENTIA Decision Passport from persistent learning cycles", () => {
  const page = read("src/page/evidentia/EvidentiaPage.tsx");
  const hook = read("src/lib/useClosedLoopJourney.ts");
  const schema = read("src/lib/closedLoopJourney.ts");
  assert.match(page, /useClosedLoopJourney\(\)/);
  assert.match(page, /auditJourneyEvidence\(cycle\)/);
  assert.match(page, /auditJourneyT0Snapshot\(cycle\)/);
  assert.match(page, /record\.sourceVersions/);
  assert.match(page, /record\.limitations/);
  assert.match(page, /record\.modelVersion/);
  assert.match(page, /học sinh tự báo cáo/);
  assert.match(hook, /onSnapshot\(query\(cyclesPath\(currentUid\), orderBy\("startedAt", "desc"\), limit\(8\)\)/);
  assert.match(hook, /auth\.currentUser\?\.uid !== currentUid/);
  assert.match(schema, /export type JourneyEvidenceRecord/);
  assert.match(schema, /codeCommitHash: "not_recorded"/);
  assert.match(schema, /No control group; observed before-after difference is not a causal effect/);
});

test("EVIDENTIA is lazy-routed, protected, direct-entry compatible and reachable from PRONOIA", () => {
  const app = read("src/App.tsx");
  const routes = read("src/lib/routeModules.ts");
  const access = read("src/components/common/AccessGate.tsx");
  const vercel = JSON.parse(read("vercel.json"));
  const pronoia = read("src/page/orion/OrionPage.tsx");
  assert.match(app, /path === "\/evidentia"/);
  assert.match(routes, /evidentia: \(\) => import\('\.\.\/page\/evidentia\/EvidentiaPage'\)/);
  assert.match(access, /"\/evidentia"/);
  assert.ok(vercel.rewrites.some(rule => rule.source === "/evidentia" && rule.destination === "/index.html"));
  assert.match(pronoia, /href="\/evidentia">Xem hộ chiếu quyết định/);
});

test("EVIDENTIA is read-only and does not add a new collection, schema or Firestore Rules change", () => {
  const page = read("src/page/evidentia/EvidentiaPage.tsx");
  const hook = read("src/lib/useClosedLoopJourney.ts");
  const rules = read("firestore.rules.CANDIDATE");
  assert.doesNotMatch(page, /addDoc\(|setDoc\(|updateDoc\(|deleteDoc\(|runTransaction\(/);
  assert.match(hook, /const root = "learning_journeys"/);
  assert.match(hook, /getDocsFromServer/);
  assert.match(rules, /match \/learning_journeys\/\{uid\}\/cycles\/\{cycleId\}/);
  assert.doesNotMatch(page, /pipeline_evidence|evidentia_passports/);
});
