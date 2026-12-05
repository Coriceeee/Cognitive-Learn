import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
 buildNationalPathwayCatalogue,
 matchNationalPathways2026,
 summarizePathwayEvidence,
} from '../src/lib/nationalAdmissionPathways2026.ts';

const catalogue=buildNationalPathwayCatalogue();
const match=(pair,scores={})=>matchNationalPathways2026(catalogue,pair,scores,'').matches.flatMap(entry=>entry.matches);

test('CP111: complete observed subject scores produce an explainable component trace and exact total',()=>{
 const row=match(['physics','english'],{math:8,physics:7,english:9}).find(item=>item.code==='A01');
 assert.ok(row);
 assert.deepEqual(row.scoreDetails.map(x=>[x.subject,x.score,x.status]),[
  ['math',8,'OBSERVED'],['physics',7,'OBSERVED'],['english',9,'OBSERVED'],
 ]);
 assert.equal(row.observedScore,24);
});

test('CP111: explicit zero is observed, while a missing subject prevents total calculation',()=>{
 const zero=match(['physics','english'],{math:0,physics:0,english:0}).find(item=>item.code==='A01');
 assert.equal(zero?.observedScore,0);
 assert.ok(zero?.scoreDetails.every(x=>x.status==='OBSERVED'&&x.score===0));
 const partial=match(['physics','english'],{math:8,physics:7}).find(item=>item.code==='A01');
 assert.equal(partial?.observedScore,null);
 assert.deepEqual(partial?.scoreDetails.map(x=>x.status),['OBSERVED','OBSERVED','MISSING']);
 assert.equal(partial?.scoreDetails[2].score,null);
});

test('CP111: generic Technology marks never substitute for a separate Technology specialization score',()=>{
 const row=match(['technologyIndustry','english'],{math:8,english:7,technology:10}).find(item=>item.code==='X27');
 assert.ok(row);
 assert.equal(row.observedScore,null);
 const technology=row.scoreDetails.find(x=>x.subject==='technologyIndustry');
 assert.deepEqual(technology,{subject:'technologyIndustry',score:null,status:'NOT_SEPARATELY_SCORED'});
});

test('CP111: every programme exposes bounded source-year, source-kind and review-date summary',()=>{
 const program=catalogue.find(item=>item.evidence.length>0);
 assert.ok(program);
 const summary=summarizePathwayEvidence(program);
 const dates=program.evidence.map(x=>x.reviewedAt).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)).sort();
 assert.equal(summary.year,2026);
 assert.equal(summary.sourceKind,program.sourceKind);
 assert.equal(summary.evidenceCount,program.evidence.length);
 assert.equal(summary.mappedCombinationCount,program.evidence.filter(x=>x.subjects!==null).length);
 assert.equal(summary.unmappedCombinationCount,program.evidence.filter(x=>x.subjects===null).length);
 assert.equal(summary.latestReviewedAt,dates.at(-1)??null);
});

test('CP111: Atlas UI presents provenance and subject-level explanation without admission-probability claims',()=>{
 const ui=readFileSync(new URL('../src/page/atlas/components/AtlasNationalPathways.tsx',import.meta.url),'utf8');
 assert.match(ui,/Ngày rà soát/);
 assert.match(ui,/Năm áp dụng/);
 assert.match(ui,/pathwaySubjectLabel\(detail.subject\)/);
 assert.match(ui,/m\.scoreDetails\.map/);
 assert.match(ui,/Không phải điểm chuẩn hoặc xác suất trúng tuyển/);
 assert.doesNotMatch(ui,/probability/);
 assert.match(ui,/Không so tổng môn với điểm chuẩn đã quy đổi hoặc suy ra xác suất đỗ/);
});
