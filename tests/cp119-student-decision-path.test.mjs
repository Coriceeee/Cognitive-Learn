import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const cache=new Map();
function loadTs(relative){
 const filename=path.resolve(root,relative);
 if(cache.has(filename))return cache.get(filename).exports;
 const source=readFileSync(filename,'utf8');
 const compiled=ts.transpileModule(source,{
  fileName:filename,
  compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS},
  reportDiagnostics:true,
 });
 const errors=(compiled.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error);
 assert.deepEqual(errors.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\\n')),[]);
 const mod={exports:{}};
 cache.set(filename,mod);
 const localRequire=spec=>{
  if(!spec.startsWith('.'))return require(spec);
  const candidate=path.resolve(path.dirname(filename),spec);
  if(path.extname(candidate)&&candidate!==filename)return loadTs(path.relative(root,candidate));
  for(const ext of ['.ts','.tsx','.js']){
   const resolved=candidate+ext;
   try{return loadTs(path.relative(root,resolved));}catch(error){
    if(error?.code!=='ENOENT'&&!String(error).includes('ENOENT'))throw error;
   }
  }
  throw new Error('Cannot resolve '+spec+' from '+relative);
 };
 new Function('module','exports','require',compiled.outputText)(mod,mod.exports,localRequire);
 return mod.exports;
}

const transcript=loadTs('src/page/seed/services/transcriptData.ts');
const curriculum=loadTs('src/page/seed/services/academicCurriculum.ts');
const seedBridge=loadTs('src/lib/seedAtlasScoreAdapter.ts');
const atlasMatching=loadTs('src/lib/atlasPersonalMatching.ts');
const journey=loadTs('src/lib/closedLoopJourney.ts');
const handoff=loadTs('src/lib/studentJourneyBridge.ts');

const electives=['Vật lý','Hóa học','Sinh học','Tin học'];
const empty=()=>({regular:[],midterm:'',final:''});
const completed=score=>({regular:[String(score)],midterm:String(score),final:String(score)});
function makeTranscript(){
 const subjects=curriculum.getNineGradedSubjects('Tiếng Anh',electives);
 const grades={};
 for(const grade of transcript.GRADES){
  grades[grade.key]={};
  for(const term of transcript.SEMESTERS){
   grades[grade.key][term.key]=Object.fromEntries(subjects.map(subject=>[subject,empty()]));
  }
 }
 grades.grade12.semester2.Toán=completed(8);
 grades.grade12.semester2['Ngữ văn']=completed(7);
 grades.grade12.semester2['Tiếng Anh']=completed(9);
 return {curriculum:{selectedElectives:electives,foreignLanguage:'Tiếng Anh'},transcript:grades};
}

test('CP119-01 ORIGO transcript produces a same-semester D01 observation, not a fabricated cross-term score',()=>{
 const view=transcript.buildTranscriptView(makeTranscript());
 const snapshot=seedBridge.chooseSeedAtlasScoreSnapshot(view);
 assert.ok(snapshot);
 assert.equal(snapshot.termId,'grade12:semester2');
 assert.equal(snapshot.source,'seed_school_transcript');
 assert.deepEqual(snapshot.availableCombinations.includes('D01'),true);
 assert.deepEqual([snapshot.scores.math,snapshot.scores.literature,snapshot.scores.english],[8,7,9]);
 assert.equal(snapshot.scores.math+snapshot.scores.literature+snapshot.scores.english,24);
});

test('CP119-02 ATLAS discovers a 2026 PTIT business pathway using explicit D01 school evidence only',()=>{
 const view=transcript.buildTranscriptView(makeTranscript());
 const snapshot=seedBridge.chooseSeedAtlasScoreSnapshot(view);
 const evidence={termId:snapshot.termId,termLabel:snapshot.termLabel,scores:snapshot.scores,source:'student_transcripts'};
 const query={year:2026,interest:'',region:'Bắc',combination:'D01',universityId:'ptit'};
 const matches=atlasMatching.matchNationalPrograms(query,['business'],evidence,true);
 const program=matches.find(item=>item.code==='7340101');
 assert.ok(program,'expected PTIT Quản trị kinh doanh 2026 pathway');
 assert.equal(program.academicStatus,'LISTED_WITH_OBSERVED_SUBJECTS');
 const d01=program.academicEvidence.find(item=>item.combination==='D01');
 assert.ok(d01);
 assert.equal(d01.schoolTotal,24);
 assert.equal(program.eligibility,'NOT_EVALUATED');
 assert.equal(program.probability,null);
 assert.equal(program.careerFitScore,null);
});

test('CP119-03 PRONOIA freezes a descriptive T0 plan without inventing predicted outcomes',()=>{
 const cycle=journey.createJourneyCycle({
  id:'cycle-0000001',scenarioId:'balanced',scenarioTitle:'Kế hoạch cân bằng',
  targetMajor:'Quản trị kinh doanh',
  subjects:[{key:'math',label:'Toán',baseline:8,target:9}],
  plannedWeeklyHours:12,weeksLeft:12,startedAt:'2026-12-05T09:00:00.000Z',
 });
 assert.equal(cycle.t0Snapshot.forecastStatus,'NOT_ESTIMATED');
 assert.equal(cycle.t0Snapshot.predictedOutcome,null);
 assert.equal(cycle.t0Snapshot.calibratedProbability,null);
 assert.equal(journey.auditJourneyT0Snapshot(cycle),'FROZEN_CONSISTENT');
});

test('CP119-04 student handoff starts with NOESIS, then explicitly points to ATLAS and PRONOIA without admission claims',()=>{
 const state=handoff.buildStudentJourneyHandoff({
  uid:'student-123',signedOut:false,status:'ready',fromServer:true,hasProfile:true,latest:null,
 });
 assert.equal(state.phase,'new');
 assert.equal(state.primaryHref,'/noesis/forecast');
 assert.match(state.description,/Atlas.*PRONOIA/);
 const lumen=readFileSync(path.join(root,'src/page/lumen/LumenPage.tsx'),'utf8');
 assert.ok(lumen.includes('href="/atlas/recommendations#atlas-personalized-discovery"'));
 assert.ok(lumen.includes('href="/pronoia/scenarios"'));
 assert.ok(!lumen.includes('href="/orion/scenarios"'));
 const atlas=readFileSync(path.join(root,'src/page/atlas/components/AtlasProgramDiscoveryPanel.tsx'),'utf8');
 assert.match(atlas,/Chỉ số phân tích năng lực không được chuyển thành điểm xét tuyển/);
 assert.ok(atlas.includes('href="/origo/transcript"'));
});

test('CP119-05 official exam cutoffs remain separate from school transcript marks',()=>{
 const atlas=readFileSync(path.join(root,'src/page/atlas/components/AtlasProgramDiscoveryPanel.tsx'),'utf8');
 assert.match(atlas,/Tổng điểm học tập không phải điểm thi hoặc điểm xét tuyển/);
 const admission=readFileSync(path.join(root,'src/page/atlas/components/AtlasAdmissionEnginePanel.tsx'),'utf8');
 assert.match(admission,/không phải điểm xét tuyển chính thức/);
 assert.match(admission,/điểm chuẩn có thể đã bao gồm điểm cộng/);
 assert.ok(admission.includes('setScoreBasis("school")'));
 assert.ok(admission.includes("setSubjectScores({ ...defaultSubjectScores })"));
});
