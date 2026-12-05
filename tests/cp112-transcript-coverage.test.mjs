import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const require=createRequire(import.meta.url);
const ts=require('typescript');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../src');
const cache=new Map();
function load(relativeFile){
 const filename=path.resolve(root,relativeFile);
 if(cache.has(filename))return cache.get(filename).exports;
 const mod={exports:{}};cache.set(filename,mod);
 const source=readFileSync(filename,'utf8');
 const compiled=ts.transpileModule(source,{fileName:filename,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 new Function('module','exports','require',compiled)(mod,mod.exports,request=>{
  if(!request.startsWith('.'))return require(request);
  const resolved=path.resolve(path.dirname(filename),request);
  const candidate=existsSync(resolved)?resolved:existsSync(`${resolved}.ts`)?`${resolved}.ts`:`${resolved}.tsx`;
  return load(path.relative(root,candidate));
 });
 return mod.exports;
}
const {buildTranscriptView,summarizeTranscriptCoverage}=load('page/seed/services/transcriptData.ts');
const {getNineGradedSubjects}=load('page/seed/services/academicCurriculum.ts');

const electives=['Vật lý','Hóa học','Sinh học','Tin học'];
const subjects=getNineGradedSubjects('Tiếng Anh',electives);
const completeRow={regular:['8','','','',''],midterm:'8',final:'8'};
const zeroRow={regular:['0','','','',''],midterm:'0',final:'0'};
const emptyRow={regular:['','','','',''],midterm:'',final:''};
function makeRaw({missingTerm=null,partialTerm=null,zeroTerm=null}={}){
 const transcript={};
 for(const grade of ['grade10','grade11','grade12']){
  transcript[grade]={};
  for(const semester of ['semester1','semester2']){
   const termKey=`${grade}/${semester}`;
   const row=missingTerm===termKey?emptyRow:zeroTerm===termKey?zeroRow:completeRow;
   transcript[grade][semester]=Object.fromEntries(subjects.map(subject=>[subject,{...row,regular:[...row.regular]}]));
   if(partialTerm===termKey)transcript[grade][semester][subjects[0]]={regular:['7','','','',''],midterm:'',final:''};
  }
 }
 return {curriculum:{foreignLanguage:'Tiếng Anh',selectedElectives:electives},transcript};
}

test('CP112: exactly five complete semesters remain readable; the sixth stays missing, not zero',()=>{
 const view=buildTranscriptView(makeRaw({missingTerm:'grade12/semester2'}));
 const coverage=summarizeTranscriptCoverage(view);
 assert.equal(view.terms.length,6);
 assert.deepEqual([coverage.semestersWithData,coverage.completeSemesters,coverage.partialSemesters,coverage.missingSemesters],[5,5,0,1]);
 assert.equal(coverage.observedSubjectCells,45);
 assert.equal(coverage.totalSubjectCells,54);
 assert.equal(view.terms.find(t=>t.grade==='grade12'&&t.semester==='semester2')?.summary.gpa,null);
 assert.equal(view.yearly.grade12,null);
 assert.equal(view.yearly.grade10,8);
 assert.equal(view.yearly.grade11,8);
});

test('CP112: a partially entered semester is not counted as complete',()=>{
 const view=buildTranscriptView(makeRaw({partialTerm:'grade12/semester2'}));
 const coverage=summarizeTranscriptCoverage(view);
 assert.deepEqual([coverage.semestersWithData,coverage.completeSemesters,coverage.partialSemesters,coverage.missingSemesters],[6,5,1,0]);
 assert.equal(coverage.observedSubjectCells,54);
 assert.equal(coverage.completeSubjectCells,53);
 assert.equal(view.terms.find(t=>t.grade==='grade12'&&t.semester==='semester2')?.summary.gpa,null);
 assert.equal(view.yearly.grade12,null);
});

test('CP112: real zero remains observed and complete, never confused with missing',()=>{
 const view=buildTranscriptView(makeRaw({zeroTerm:'grade12/semester2'}));
 const term=view.terms.find(t=>t.grade==='grade12'&&t.semester==='semester2');
 assert.equal(term?.summary.status,'COMPLETE');
 assert.equal(term?.summary.gpa,0);
 const coverage=summarizeTranscriptCoverage(view);
 assert.equal(coverage.semestersWithData,6);
 assert.equal(coverage.missingSemesters,0);
});

test('CP112: an entirely empty transcript reports zero coverage without manufacturing GPA',()=>{
 const raw=makeRaw();
 for(const grade of Object.keys(raw.transcript))for(const semester of Object.keys(raw.transcript[grade])){
  raw.transcript[grade][semester]=Object.fromEntries(subjects.map(subject=>[subject,{regular:[],midterm:'',final:''}]));
 }
 const view=buildTranscriptView(raw);
 const coverage=summarizeTranscriptCoverage(view);
 assert.deepEqual([coverage.semestersWithData,coverage.completeSemesters,coverage.partialSemesters,coverage.missingSemesters],[0,0,0,6]);
 assert.equal(coverage.observedSubjectCells,0);
 assert.ok(Object.values(view.yearly).every(value=>value===null));
});

test('CP112: transcript coverage UI explains partial records and two-semester year GPA rule',()=>{
 const ui=readFileSync(path.join(root,'page/seed/components/TranscriptResearchView.tsx'),'utf8');
 assert.match(ui,/summarizeTranscriptCoverage/);
 assert.match(ui,/học kỳ có dữ liệu/);
 assert.match(ui,/Học kỳ thiếu không được quy thành 0/);
 assert.match(ui,/cả hai học kỳ hoàn chỉnh/);
});
