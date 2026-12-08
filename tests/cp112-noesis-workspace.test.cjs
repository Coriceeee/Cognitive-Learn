const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const root = path.resolve(__dirname, "..");
const cache = new Map();
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");

function loadTs(relative) {
  const filename = path.resolve(root, relative);
  if (cache.has(filename)) return cache.get(filename).exports;
  const source = fs.readFileSync(filename, "utf8");
  const compiled = ts.transpileModule(source, { fileName: filename, compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }, reportDiagnostics: true });
  const errors = (compiled.diagnostics || []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.deepEqual(errors.map(item => ts.flattenDiagnosticMessageText(item.messageText, "\n")), []);
  const mod = { exports: {} };
  cache.set(filename, mod);
  const localRequire = spec => {
    if (!spec.startsWith(".")) return require(spec);
    const resolved = path.resolve(path.dirname(filename), spec + (path.extname(spec) ? "" : ".ts"));
    return loadTs(path.relative(root, resolved));
  };
  new Function("module", "exports", "require", compiled.outputText)(mod, mod.exports, localRequire);
  return mod.exports;
}

const { createCognitiveVector } = loadTs("src/lib/cognitiveAdapter.ts");
const { calculateCognitive } = loadTs("src/engines/cognitive/cognitiveEngine.ts");
const { computeCognitiveComposite, COGNITIVE_COMPOSITE_WEIGHTS } = loadTs("src/lib/cognitiveCompositeFormula.ts");
const { predictLearningOutcome } = loadTs("src/engines/prediction/predictionEngine.ts");
const { resolveFocusedPath } = loadTs("src/lib/focusedModuleRoute.ts");
const measuredProfile = { SCI:80, MAS:70, CSL:60, goalSwitchFrequency:2, planCompletionRate:90, previousPlanCompletionRate:75, taskAbandonmentRate:40, contextSwitchRate:50 };
const predictionInput = { currentScore:6.5, targetScore:9, cognitiveVector:{SCI:80,MAS:70,CSL:60,GVI:40,BDI:15,FRI:44,CRI:73}, studyHoursPerWeek:12, completionRate:90 };

test("NOESIS preserves the seven proxy formulas and approved composite weights", () => {
  const vector = createCognitiveVector(measuredProfile);
  assert.deepEqual([vector.SCI,vector.MAS,vector.CSL,vector.GVI,vector.BDI,vector.FRI,vector.CRI],[80,70,60,40,15,44,73]);
  assert.deepEqual(COGNITIVE_COMPOSITE_WEIGHTS,{SCI:0.3,MAS:0.25,CSL:0.2,CRI:0.25});
  assert.equal(computeCognitiveComposite({SCI:80,MAS:70,CSL:60,CRI:73}),72);
  const result = calculateCognitive(measuredProfile);
  assert.equal(result.scoreAvailable,true); assert.equal(result.overallScore,72);
  assert.equal(result.mappingVersion,"cla-cognitive-proxy-v2");
});

test("NOESIS exposes field-level source values and exact proxy derivations", () => {
  const vector = createCognitiveVector({
    planCompletionRate:72,
    motivationLevel:75,
    learningStrategy:68,
    goalSwitchFrequency:2,
    previousPlanCompletionRate:60,
    taskAbandonmentRate:18,
    contextSwitchRate:32,
  });
  assert.equal(vector.SCI,72);
  assert.equal(vector.MAS,75);
  assert.equal(vector.CSL,68);
  assert.equal(vector.GVI,40);
  assert.equal(vector.BDI,12);
  assert.equal(vector.FRI,24);
  assert.equal(vector.CRI,72);
  assert.deepEqual(vector.sourceDetails.SCI.fields.map(x=>[x.key,x.value]),[["planCompletionRate",72]]);
  assert.deepEqual(vector.sourceDetails.MAS.fields.map(x=>[x.key,x.value]),[["motivationLevel",75]]);
  assert.deepEqual(vector.sourceDetails.CSL.fields.map(x=>[x.key,x.value]),[["learningStrategy",68]]);
  assert.match(vector.sourceDetails.GVI.formula,/số lần đổi mục tiêu trong tháng × 20/);
  assert.match(vector.sourceDetails.BDI.formula,/hiện tại.*lần ghi nhận trước/);
  assert.match(vector.sourceDetails.FRI.formula,/0,6.*0,4/);
  assert.match(vector.sourceDetails.CRI.formula,/0,5.*0,3.*0,2/);
  assert.equal(vector.mappingVersion,"cla-cognitive-proxy-v2");
});

test("NOESIS preserves missingness instead of treating placeholder zeroes as observations", () => {
  const partial = createCognitiveVector({SCI:80,MAS:70,CSL:60,planCompletionRate:90});
  for (const code of ["GVI","BDI","FRI"]) { assert.ok(partial.missingDimensions.includes(code),code); assert.ok(!partial.availableDimensions.includes(code),code); }
  assert.equal(partial.BDI,0,"legacy numeric slot is only a placeholder");
  const result = calculateCognitive({SCI:80,MAS:70,CSL:60,planCompletionRate:90});
  assert.equal(result.scoreAvailable,true); assert.ok(result.missingDimensions.includes("BDI"));
  assert.match(result.warnings.join(" "),/số 0 kỹ thuật không phải điểm đã đo/);
});

test("NOESIS prediction is a heuristic scenario, not a calibrated probability", () => {
  const result = predictLearningOutcome(predictionInput);
  assert.equal(result.resultKind,"RULE_BASED_SCENARIO"); assert.equal(result.calibrationStatus,"NOT_CALIBRATED");
  assert.match(result.modelVersion,/v2\.1\.0-heuristic/);
  for (const key of ["probability","achievementProbability","confidence","predictionInterval","confidenceInterval"]) assert.ok(!Object.hasOwn(result,key),key);
  assert.match(result.limitations.join(" "),/Không có mô hình xác suất/);
  assert.match(result.limitations.join(" "),/không phải dự báo ML/);
});

test("NOESIS source bars separate foundational indicators from composite CRI", () => {
  const chart = read("src/page/lumen/components/LumenSignalAtlas.tsx");
  assert.ok(chart.includes("const CORE_CODES = [\"SCI\", \"MAS\", \"CSL\"] as const;"));
  assert.ok(chart.includes("noesis-composite-metric")); assert.ok(chart.includes("/3 chỉ báo"));
});

test("NOESIS shows provenance, mapping version and prediction limitations", () => {
  const legend = read("src/page/noesis/components/NoesisEvidenceLegend.tsx");
  const indexGuide = read("src/page/lumen/components/LumenIndexGuide.tsx");
  const predictionUi = read("src/page/seed/components/LearningIntelligencePanel.tsx");
  for (const term of ["ĐẦU VÀO","PHÉP TÍNH","DIỄN GIẢI","KỊCH BẢN","NOT_CALIBRATED","khoảng tin cậy","prediction.limitations"]) assert.ok(legend.includes(term),term);
  for (const code of ["SCI","MAS","CSL","CRI","GVI","BDI","FRI"]) assert.ok(indexGuide.includes("code: \"" + code + "\""),code);
  assert.ok(indexGuide.includes("0,5 × SCI + 0,3 × MAS + 0,2 × CSL"));
  assert.ok(indexGuide.includes("0,30 × SCI + 0,25 × MAS + 0,20 × CSL + 0,25 × CRI"));
  assert.ok(indexGuide.includes("Những con số này đến từ đâu?"));
  assert.ok(indexGuide.includes("Gemini chỉ hỗ trợ diễn giải"));
  const noesisPage = read("src/page/lumen/LumenPage.tsx");
  assert.ok(noesisPage.includes("profile={profile}"));
  assert.ok(indexGuide.includes("Con số lấy từ đâu?"));
  assert.match(predictionUi,/prediction\.calibrationStatus/); assert.match(predictionUi,/prediction\.limitations\.map/);
});

test("NOESIS is canonical and every former Lumen route remains compatible", () => {
  const aliases = { "/lumen":"/noesis", "/lumen/indices":"/noesis/indices", "/lumen/state":"/noesis/state", "/lumen/history":"/noesis/history", "/lumen/insights":"/noesis/insights", "/lumen/assistant":"/noesis/assistant", "/lumen/advanced":"/noesis/forecast", "/lumen/roadmap":"/noesis/roadmap", "/lumen/evidence":"/noesis/evidence" };
  for (const [legacy,canonical] of Object.entries(aliases)) assert.equal(resolveFocusedPath(legacy),canonical,legacy);
  assert.equal(resolveFocusedPath("/lumen","#lumen-indices"),"/noesis/indices");
  assert.equal(resolveFocusedPath("/lumen","#lumen-gemini"),"/noesis/assistant");
  const app=read("src/App.tsx"), routes=read("src/lib/routeModules.ts"), access=read("src/components/common/AccessGate.tsx"), vercel=JSON.parse(read("vercel.json"));
  for (const canonical of Object.values(aliases)) {
    assert.ok(app.includes('path === "/noesis" || path.startsWith("/noesis/")'));
    assert.ok(routes.includes("../page/noesis/NoesisPage"));
    assert.ok(access.includes("\"" + canonical + "\""),canonical);
    assert.ok(vercel.rewrites.some(rule => rule.source === canonical && rule.destination === "/index.html"),canonical);
  }
  const guard=read("tools/cla_vercel_ignore_deploy.mjs"); assert.match(guard,/"main"/); assert.match(guard,/deployment is not authorized/);
});

test("ORIGO, student home and public directory hand off to NOESIS", () => {
  assert.match(read("src/page/origo/OrigoPage.tsx"),/integrity\.status === "VERIFIED" && transcript\.status === "ready"[\s\S]*?href: "\/noesis"/);
  assert.match(read("src/page/seed/StudentPage.tsx"),/nextActionHref = !hasProfile \? profilePath : shouldHoldAnalysis \? reviewHref : "\/noesis"/);
  assert.match(read("src/page/seed/components/LearningCircuit.tsx"),/href:!hasProfile\?profilePath:shouldHoldAnalysis\?reviewPath:"\/noesis"/);
  assert.match(read("src/page/seed/components/LearningCircuit.tsx"),/href="\/noesis\/evidence"/);
  assert.match(read("src/page/seed/StudentGuidePage.tsx"),/href: "\/noesis"/);
  assert.match(read("src/lib/studentJourneyBridge.ts"),/primaryHref: "\/noesis\/forecast"/);
  assert.match(read("src/components/common/ModuleSectionNav.tsx"),/home: "\/noesis"/);
  assert.match(read("src/page/main/AboutPage.tsx"),/name: "NOESIS".*path: "\/noesis"/);
});

test("NOESIS advanced forecast route is available to students and supports production refresh", () => {
  const access = read("src/components/common/AccessGate.tsx");
  const experience = read("src/lib/routeExperience.ts");
  const vercel = JSON.parse(read("vercel.json"));
  assert.ok(access.includes('"/noesis/advanced"'));
  assert.ok(experience.includes("'/noesis/advanced': 'Dự báo học tập · NOESIS'"));
  assert.ok(vercel.rewrites.some(rule => rule.source === "/noesis/advanced" && rule.destination === "/index.html"));
});

test("OULAD evidence layout stays full-width and preserves the research cohort limitation", () => {
  const evidence = read("src/page/lumen/components/LumenResearchEvidence.tsx");
  const styles = read("src/styles/12-lumen.css");
  const release = JSON.parse(read("public/research/oulad-evidence.json"));
  assert.match(evidence, /className="lumen-evidence-card lumen-research-evidence"/);
  assert.match(styles, /\.lumen-research-evidence\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.match(styles, /\.lumen-research-evidence\s+\.lumen-evidence-list\s*\{[\s\S]*?repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(styles, /@media\s*\(max-width:\s*760px\)[\s\S]*?\.lumen-research-evidence\s+\.lumen-evidence-list[\s\S]*?grid-template-columns:\s*1fr/);
  assert.match(release.cohort, /UK online university courses/);
  assert.match(release.cohort, /not Vietnamese high-school students/);
});

test("CP112 NOESIS contract is included in normal tests and CI", () => {
  assert.match(read("package.json"),/"test:cp112:noesis-workspace": "node --test tests\/cp112-noesis-workspace\.test\.cjs"/);
  assert.match(read(".github/workflows/cla-decision-roadmap.yml"),/CP112 — NOESIS analysis, formulas and uncertainty contract/);
});
