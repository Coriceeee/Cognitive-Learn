'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

function loadTs(relative) {
  const filename = path.resolve(root, relative);
  const source = fs.readFileSync(filename, 'utf8');
  const compiled = ts.transpileModule(source, {
    fileName: filename,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
    reportDiagnostics: true,
  });
  const errors = (compiled.diagnostics || []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.deepEqual(errors.map(item => ts.flattenDiagnosticMessageText(item.messageText, '\\n')), []);
  const mod = { exports: {} };
  new Function('module', 'exports', compiled.outputText)(mod, mod.exports);
  return mod.exports;
}

const adapter = loadTs('src/lib/cognitiveAdapter.ts');
const composite = loadTs('src/lib/cognitiveCompositeFormula.ts');
const spec = read('src/lib/noesisIndexSpecification.ts');
const guide = read('src/page/lumen/components/LumenIndexGuide.tsx');
const engine = read('src/engines/cognitive/cognitiveEngine.ts');

test('CP138 restores the canonical MAS name and separates design intent from production proxy', () => {
  assert.match(spec, /canonicalName: "Meaning Alignment Score"/);
  assert.match(spec, /động lực học tập, khả năng kiên trì và xu hướng bỏ dở mục tiêu/);
  assert.match(spec, /productionInputs: \["MAS", "mas", "motivationLevel", "motivation"\]/);
  assert.match(spec, /Bản production hiện chủ yếu dùng một tín hiệu động lực tự báo cáo/);
  assert.match(engine, /Meaning Alignment Score \(proxy thử nghiệm\)/);
  assert.ok(guide.includes("specification.canonicalName"));
  assert.doesNotMatch(spec + guide + engine, /fullName: "Motivation & Action Stability"|name: "Motivation & Action Stability"/);
});

test('CP138 preserves original SCI and CSL design definitions while disclosing current proxies', () => {
  assert.match(spec, /Self Coherence Index/);
  assert.match(spec, /mục tiêu học tập, kế hoạch đã lập và hành động thực tế/);
  assert.match(spec, /productionInputs: \["SCI", "sci", "actionConsistency", "studyConsistency", "planCompletionRate"\]/);
  assert.match(spec, /Cognitive Stability Level/);
  assert.match(spec, /độ ổn định hành vi, mức độ tập trung và độ dao động trong quyết định/);
  assert.match(spec, /productionInputs: \["CSL", "csl", "learningStrategy"\]/);
  assert.match(guide, /Proxy đang chạy trên website/);
});

test('CP138 runtime mappings match the documented production input precedence and formulas', () => {
  const vector = adapter.createCognitiveVector({
    planCompletionRate: 80,
    motivationLevel: 70,
    learningStrategy: 60,
    goalSwitchFrequency: 2,
    previousPlanCompletionRate: 65,
    taskAbandonmentRate: 20,
    contextSwitchRate: 30,
  });
  assert.deepEqual(
    [vector.SCI, vector.MAS, vector.CSL, vector.GVI, vector.BDI, vector.FRI, vector.CRI],
    [80, 70, 60, 40, 15, 24, 73],
  );
  assert.equal(vector.mappingVersion, 'cla-cognitive-proxy-v2');
  assert.equal(vector.sourceDetails.MAS.fields[0].key, 'motivationLevel');
  assert.equal(vector.sourceDetails.CSL.fields[0].key, 'learningStrategy');
  assert.match(vector.sourceDetails.FRI.formula, /0,6.*0,4/);
  assert.match(vector.sourceDetails.CRI.formula, /0,5.*0,3.*0,2/);
});

test('CP138 keeps research-only instrument fields separate from production adapter fields', () => {
  for (const field of [
    'goal_action_alignment', 'motivation_self_report', 'task_persistence_rate',
    'behavior_consistency', 'goal_switch_rate', 'context_switch_rate',
  ]) assert.ok(spec.includes(field), field);
  for (const field of [
    'goal_action_alignment', 'motivation_self_report', 'task_persistence_rate',
    'behavior_consistency', 'goal_switch_rate',
  ]) assert.ok(!read('src/lib/cognitiveAdapter.ts').includes(field), field);
  assert.match(read('research/cognitive_validation/README.md'), /These are \*\*future research instrument fields\*\*/);
});

test('CP138 centralizes formula constants without changing the existing composite weights', () => {
  assert.deepEqual(adapter.COGNITIVE_CRI_WEIGHTS, { SCI: 0.5, MAS: 0.3, CSL: 0.2 });
  assert.equal(adapter.COGNITIVE_GVI_MULTIPLIER, 20);
  assert.deepEqual(adapter.COGNITIVE_FRI_WEIGHTS, { taskAbandonmentRate: 0.6, contextSwitchRate: 0.4 });
  assert.deepEqual(composite.COGNITIVE_COMPOSITE_WEIGHTS, { SCI: 0.3, MAS: 0.25, CSL: 0.2, CRI: 0.25 });
  assert.match(spec, /effectiveWeightsWhenCriIsDerived/);
  assert.match(guide, /trọng số hiệu dụng trước bước làm tròn CRI/);
});

test('CP138 exposes missingness, threshold and uncertainty rules without claiming validation', () => {
  const zero = adapter.createCognitiveVector({ SCI: 0, MAS: 0, CSL: 0 });
  assert.ok(zero.availableDimensions.includes('SCI'));
  assert.equal(zero.SCI, 0);
  const missing = adapter.createCognitiveVector({});
  assert.ok(missing.missingDimensions.includes('SCI'));
  assert.ok(!missing.availableDimensions.includes('SCI'));
  assert.equal(missing.SCI, 0, 'legacy numeric placeholder must remain unavailable');
  assert.match(guide, /Số 0 chỉ là điểm quan sát khi trường đó được đánh dấu available/);
  assert.match(guide, /GOOD từ/);
  assert.match(guide, /chưa được hiệu chuẩn hay xác nhận là ngưỡng quyết định/);
  assert.ok(engine.includes("NOESIS_PRODUCTION_THRESHOLDS"), "threshold rules must be consumed from the governed specification");
  assert.match(spec, /EXPERIMENTAL_PROXY_NOT_VALIDATED/);
});

test('CP138 spec and tests are wired into the full regression and CI workflow', () => {
  const pkg = read('package.json');
  const workflow = read('.github/workflows/cla-decision-roadmap.yml');
  assert.ok(pkg.includes('"test:cp138:noesis-transparency": "node --test tests/cp138-noesis-transparency.test.cjs"'));
  assert.match(pkg, /npm run test:cp137:student-first-journey && npm run test:cp138:noesis-transparency/);
  assert.match(workflow, /cp138-noesis-transparency/);
  assert.match(workflow, /CP138 — NOESIS index provenance, proxy mapping and scientific claim boundaries/);
});
