/** Prediction/Orion semantics regression: every reported quantity is a heuristic index, not calibrated odds. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const cache = new Map();
function loadTs(rel) {
  const sourcePath = path.resolve(root, rel);
  if (cache.has(sourcePath)) return cache.get(sourcePath).exports;
  const contents = fs.readFileSync(sourcePath, 'utf8');
  const compiled = ts.transpileModule(contents, {
    fileName: sourcePath,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
    reportDiagnostics: true,
  });
  const errors = (compiled.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
  assert.deepEqual(errors.map(d => ts.flattenDiagnosticMessageText(d.messageText,'\n')), []);
  const mod = { exports: {} };
  cache.set(sourcePath, mod);
  const localRequire = spec => {
    if (!spec.startsWith('.')) throw Error(`Unexpected runtime dependency: ${spec}`);
    const resolved = path.resolve(path.dirname(sourcePath), spec + (path.extname(spec) ? '' : '.ts'));
    return loadTs(path.relative(root, resolved));
  };
  new Function('module', 'exports', 'require', compiled.outputText)(mod, mod.exports, localRequire);
  return mod.exports;
}
const predict = loadTs('src/engines/prediction/predictionEngine.ts').predictLearningOutcome;
const validatePredictionInput = loadTs('src/engines/prediction/predictionValidation.ts').validatePredictionInput;
const simulate = loadTs('src/engines/simulation/orion/simulationEngine.ts');
const input = {
  currentScore: 6.5, targetScore: 9,
  cognitiveVector: { SCI:80, MAS:60, CSL:70, GVI:10, BDI:15, FRI:10, CRI:75 },
  studyHoursPerWeek:12, completionRate:60,
};
const baseline = { id:'baseline', type:'BASELINE', name:'Giữ nguyên', description:'Đối chiếu', changes:{} };

test('PRED-01 three heuristic indices have distinct, explicit semantics', () => {
  const result = predict(input);
  assert.equal(result.resultKind, 'RULE_BASED_SCENARIO');
  assert.equal(result.calibrationStatus, 'NOT_CALIBRATED');
  assert.equal(result.cognitiveStrengthIndex,72);
  assert.ok(Number.isInteger(result.goalGapReadinessIndex));
  assert.ok(Number.isInteger(result.stabilityCompletionIndex));
  assert.ok(result.limitations.length >= 3);
});
test('PRED-02 no probability or statistically calibrated confidence in engine output', () => {
  const result = predict(input);
  for (const badField of ['probability','achievementProbability','confidence']) {
    assert.ok(!Object.hasOwn(result,badField), badField);
  }
  assert.match(result.limitations.join(' '), /Không có mô hình xác suất/);
});
test('PRED-03 distance index is a bounded transformation of score gap, not an event probability', () => {
  const result = predict(input);
  const expected = Math.max(0,Math.min(100,Math.round(100-Math.max(0,input.targetScore-result.predictedScore)*20)));
  assert.equal(result.goalGapReadinessIndex,expected);
});
test('PRED-04 a higher target cannot improve the gap index with unchanged prediction inputs', () => {
  const lower = predict({...input,targetScore:7});
  const higher = predict({...input,targetScore:10});
  assert.equal(lower.predictedScore,higher.predictedScore);
  assert.ok(lower.goalGapReadinessIndex>=higher.goalGapReadinessIndex);
});
test('PRED-05 already reached target yields 100 index but NEVER 100% success claim', () => {
  const result = predict({...input,currentScore:9,targetScore:7});
  assert.equal(result.goalGapReadinessIndex,100);
  assert.equal(result.calibrationStatus,'NOT_CALIBRATED');
  assert.equal(result.resultKind,'RULE_BASED_SCENARIO');
});
test('PRED-06 distance index lower bound remains 0', () => {
  const result = predict({...input,currentScore:0,targetScore:10,cognitiveVector:{SCI:0,MAS:0,CSL:0,GVI:90,BDI:90,FRI:90,CRI:0},completionRate:0});
  assert.equal(result.goalGapReadinessIndex,0);
});
test('PRED-07 stability/completion weighted index is not an uncertainty interval', () => {
  const result = predict(input);
  assert.equal(result.stabilityCompletionIndex,Math.round((result.stability+input.completionRate)/2));
  assert.match(result.limitations.join(' '), /không phải dự báo ML/);
});
test('PRED-08 collected study hours are explicitly excluded from the current formula', () => {
  const lowHours = predict({...input,studyHoursPerWeek:1});
  const highHours = predict({...input,studyHoursPerWeek:40});
  assert.equal(lowHours.predictedScore,highHours.predictedScore);
  assert.equal(lowHours.improvement,highHours.improvement);
  assert.match(lowHours.limitations.join(' '), /studyHoursPerWeek.*chưa tham gia công thức/i);
});
test('SIM-01 Orion scenario propagates named heuristic gap index only', () => {
  const result = simulate.simulateScenario(input,baseline);
  const prediction = predict(input);
  assert.equal(result.goalGapReadinessIndex,prediction.goalGapReadinessIndex);
  assert.equal(result.resultKind,'HEURISTIC_SCENARIO');
  assert.ok(!Object.hasOwn(result,'probability'));
  assert.ok(result.limitations.length>0);
});
test('SIM-02 utility uses descriptive cognitive index, not a probability field', () => {
  const result = simulate.simulateScenario(input,baseline);
  const prediction = predict(input);
  const riskPenalty = prediction.risk==='HIGH' ?20 :prediction.risk==='MEDIUM'?10:0;
  const expected = Math.round((prediction.predictedScore-input.currentScore)*20+prediction.cognitiveStrengthIndex*.4+prediction.stability*.3-riskPenalty);
  assert.equal(result.utilityScore,expected);
});
test('SIM-03 scenario lists maintain comparative sorting under renamed semantics', () => {
  const items = simulate.runSimulation(input,[baseline,{id:'completion',type:'CONSISTENCY_BOOST',name:'Luyện tập',description:'Mô phỏng',changes:{completionDelta:20}}]);
  assert.equal(items.results.length,2);
  assert.equal(items.bestScenario,items.results[0]);
  assert.ok(items.results[0].utilityScore>=items.results[1].utilityScore);
  assert.ok(items.results.every(x=>x.resultKind==='HEURISTIC_SCENARIO'));
});
test('CONTRACT-01 TypeScript strict compiles prediction + simulation contract together', () => {
  const files = ['src/engines/prediction/predictionEngine.ts','src/engines/simulation/orion/simulationEngine.ts','src/engines/simulation/chronos/chronosEngine.ts'].map(f=>path.join(root,f));
  const program = ts.createProgram(files,{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,strict:true,noEmit:true,skipLibCheck:true,lib:['lib.es2022.d.ts','lib.dom.d.ts']});
  assert.deepEqual(ts.getPreEmitDiagnostics(program).filter(d=>d.category===ts.DiagnosticCategory.Error).map(d=>`${d.file?.fileName||''}: ${ts.flattenDiagnosticMessageText(d.messageText,' ')}`), []);
});
test('CONTRACT-02 UI exposes heuristic semantics and calibrated absence', () => {
  const ui=fs.readFileSync(path.join(root,'src/page/seed/components/LearningIntelligencePanel.tsx'),'utf8');
  assert.match(ui,/Chỉ số khoảng cách mục tiêu/);
  assert.match(ui,/Độ tin cậy thống kê: chưa được đánh giá/);
  assert.match(ui,/prediction\.goalGapReadinessIndex/);
});
test('CONTRACT-03 result types cannot silently reintroduce probability/confidence fields', () => {
  const names=['src/engines/prediction/predictionTypes.ts','src/engines/simulation/simulationTypes.ts','src/engines/simulation/chronos/chronosTypes.ts'];
  for (const name of names) {
    const code=fs.readFileSync(path.join(root,name),'utf8');
    assert.doesNotMatch(code,/\b(?:achievementProbability|probability|confidence)\s*:/);
  }
});
test('CONTRACT-04 model version is bumped and terms say scenario, not validated ML', () => {
  const result=predict(input);
  assert.match(result.modelVersion,/v2\.1\.0-heuristic/);
  assert.match(result.explanation.join(' '),/giả định|thử nghiệm/);
});
test('CP113: NOESIS handoff to ATLAS is explicit and does not claim cognitive scores are admission evidence', () => {
  const noesis=fs.readFileSync(path.join(root,'src/page/lumen/LumenPage.tsx'),'utf8');
  const atlas=fs.readFileSync(path.join(root,'src/page/atlas/components/AtlasProgramDiscoveryPanel.tsx'),'utf8');
  const career=fs.readFileSync(path.join(root,'src/page/atlas/components/AtlasCareerExploration.tsx'),'utf8');
  const bridge=fs.readFileSync(path.join(root,'src/lib/studentJourneyBridge.ts'),'utf8');
  assert.match(noesis,/Khám phá ngành và trường tại ATLAS/);
  assert.match(noesis,/Chỉ số NOESIS không tự động trở thành điểm phù hợp ngành hoặc xác suất trúng tuyển/);
  assert.match(noesis,/href="\/atlas\/recommendations#atlas-personalized-discovery"/);
  assert.match(atlas,/Đối chiếu kết quả học tập/);
  assert.match(atlas,/Chỉ số phân tích năng lực không được chuyển thành điểm xét tuyển/);
  assert.match(atlas,/href="\/origo\/transcript"/);
  assert.match(career,/bảng điểm học tập/);assert.doesNotMatch(career,/ORIGO/);
  assert.match(bridge,/primaryHref: "\/origo\/profile"/);
  assert.doesNotMatch(atlas,/xác suất trúng tuyển.*NOESIS/);
});
test('CONTRACT-05 Lumen exposes model version, calibration, prototype target and limitations', () => {
  const ui=fs.readFileSync(path.join(root,'src/page/seed/components/LearningIntelligencePanel.tsx'),'utf8');
  assert.match(ui,/prediction\.modelVersion/);
  assert.match(ui,/prediction\.calibrationStatus/);
  assert.match(ui,/prediction\.targetScore/);
  assert.match(ui,/prediction\.limitations\.map/);
  assert.match(ui,/không phải mục tiêu cá nhân/);
  assert.match(ui,/không phải mô hình ML đã kiểm định/);
});

test('SIM-04 explanations do not equate an assumed cognitive adjustment with observed benefit', () => {
  const scenario = {id:'hypothetical',type:'STRATEGY_IMPROVEMENT',name:'Mô phỏng',description:'Thay đổi chỉ số',changes:{cognitive:{SCI:10,CRI:10,BDI:-5,FRI:10}}};
  const result=simulate.simulateScenario(input,scenario);
  assert.match(result.tradeoffs.join(' '), /giả định|kịch bản/);
  assert.match(result.tradeoffs.join(' '), /không phải độ tin cậy thống kê/);
  assert.ok(!result.explanation.some(x=>x.startsWith('Intervention:')));
});


test('CP114-01 explicit zero is valid data, never confused with missing', () => {
  const zero = { currentScore:0, targetScore:0,
    cognitiveVector:{SCI:0,MAS:0,CSL:0,CRI:0,GVI:0,BDI:0,FRI:0},
    studyHoursPerWeek:0, completionRate:0 };
  const audit = validatePredictionInput(zero, {cognitiveAvailable:true,availableDimensions:['SCI','MAS','CSL','CRI','GVI','BDI','FRI']});
  assert.equal(audit.status,'READY'); assert.deepEqual(audit.errors,[]);
  assert.equal(predict(zero).predictedScore,0);
});

test('CP114-02 missing cognitive measurements block the Lumen scenario', () => {
  const audit = validatePredictionInput(input,{cognitiveAvailable:true,availableDimensions:['SCI','MAS','CSL','CRI','GVI','BDI']});
  assert.equal(audit.status,'BLOCKED'); assert.match(audit.errors.join(' '),/Thiếu phép đo FRI/);
});

test('CP114-03 out-of-range and non-finite inputs are rejected before formula execution', () => {
  const invalid={...input,currentScore:10.1,targetScore:-0.1,completionRate:101,cognitiveVector:{...input.cognitiveVector,SCI:101}};
  const audit=validatePredictionInput(invalid);
  assert.equal(audit.status,'BLOCKED');
  for(const term of ['Điểm hiện tại','Mốc tham chiếu','Tỷ lệ hoàn thành','Chỉ báo SCI']) assert.match(audit.errors.join(' '),new RegExp(term));
  assert.throws(()=>predict(invalid),/Prediction input rejected/);
  for(const bad of [{...input,currentScore:NaN},{...input,targetScore:Infinity},{...input,completionRate:undefined}]) {
    assert.equal(validatePredictionInput(bad).status,'BLOCKED');
    assert.throws(()=>predict(bad),/Prediction input rejected/);
  }
});

test('CP114-04 placeholder zeroes do not satisfy source availability', () => {
  const audit=validatePredictionInput(input,{cognitiveAvailable:false,availableDimensions:[]});
  assert.equal(audit.status,'BLOCKED');
  assert.match(audit.errors.join(' '),/NOESIS chưa xác nhận/);
  assert.match(audit.errors.join(' '),/Thiếu phép đo SCI/);
});

test('CP114-05 collected study hours remain explicitly excluded from the formula', () => {
  const audit=validatePredictionInput(input);
  assert.equal(audit.status,'READY');
  assert.match(audit.warnings.join(' '),/không tham gia công thức/);
  assert.equal(predict({...input,studyHoursPerWeek:1}).predictedScore,predict({...input,studyHoursPerWeek:40}).predictedScore);
});

test('CP114-06 Lumen abstains from prediction, simulation and optimization when inputs are blocked', () => {
  const lumen=fs.readFileSync(path.join(root,'src/engines/lumen/lumenEngine.ts'),'utf8');
  assert.match(lumen,/predictionInputAudit\.status === "READY"[\s\S]*?predictLearningOutcome/);
  assert.match(lumen,/const simulation = prediction[\s\S]*?: null/);
  assert.match(lumen,/const optimization = prediction[\s\S]*?: null/);
  const page=fs.readFileSync(path.join(root,'src/page/lumen/LumenPage.tsx'),'utf8');
  assert.match(page,/advanced\.predictionInputAudit\.status === "READY"/);
  assert.match(page,/advanced\.prediction !== null/);
  const legend=fs.readFileSync(path.join(root,'src/page/noesis/components/NoesisEvidenceLegend.tsx'),'utf8');
  assert.match(legend,/predictionAudit\.errors/); assert.match(legend,/Chưa tạo kịch bản/);
});

test('CP114-07 prediction validation contract is part of CI', () => {
  const workflow=fs.readFileSync(path.join(root,'.github/workflows/cla-decision-roadmap.yml'),'utf8');
  assert.match(workflow,/CP114 — Prediction input validation and abstention gate/);
});


test('CP137-01 capped improvement matches returned score', () => {
  const result = predict({...input,currentScore:9.8});
  assert.equal(result.predictedScore,10);
  assert.equal(result.improvement,0.2);
});

test('CP137-02 no improvement beyond maximum score', () => {
  const result = predict({...input,currentScore:10});
  assert.equal(result.predictedScore,10);
  assert.equal(result.improvement,0);
});

test('CP137-03 uncapped improvement remains consistent', () => {
  const result = predict(input);
  const delta = Number(
    (result.predictedScore-input.currentScore).toFixed(2)
  );
  assert.equal(result.improvement,delta);
  assert.equal(result.resultKind,'RULE_BASED_SCENARIO');
  assert.equal(result.calibrationStatus,'NOT_CALIBRATED');
});


test('core intelligence: direct prediction rejects explicit missing-vector metadata', () => {
  const all = ['SCI','MAS','CSL','CRI','GVI','BDI','FRI'];
  const complete = {...input,cognitiveVector:{...input.cognitiveVector,
    availableDimensions:all,missingDimensions:[]}};
  assert.equal(validatePredictionInput(complete).status,'READY');
  assert.deepEqual(predict(complete),predict(input));
  for (const metadata of [
    {availableDimensions:all.filter(code=>code!=='FRI'),missingDimensions:['FRI']},
    {availableDimensions:all,missingDimensions:['FRI']},
    {availableDimensions:[...all,'SCI'],missingDimensions:[]},
    {availableDimensions:null},
    {missingDimensions:'FRI'},
  ]) {
    const incomplete={...input,cognitiveVector:{...input.cognitiveVector,FRI:0,...metadata}};
    assert.equal(validatePredictionInput(incomplete).status,'BLOCKED');
    assert.throws(()=>predict(incomplete),/Prediction input rejected/);
  }
  const observedZero={...complete,cognitiveVector:{...complete.cognitiveVector,FRI:0}};
  assert.equal(validatePredictionInput(observedZero).status,'READY');
  assert.equal(predict(observedZero).calibrationStatus,'NOT_CALIBRATED');
});
