import test from 'node:test';
import assert from 'node:assert/strict';
import {buildReviewWorksheet,worksheetCsv,csvCell} from '../research/national-catalogue/review-worksheet.mjs';
import {sourceIndex,recordHash} from '../research/national-catalogue/release.mjs';
test('worksheet preserves all 2684 raw identities and fingerprints, with no approvals',()=>{
 const source=sourceIndex(),w=buildReviewWorksheet(source),map=new Map(source.map(r=>[r.id,recordHash(r)]));
 assert.equal(w.rows.length,2684);assert.equal(w.summary.nameCandidateGroups,413);assert.equal(w.summary.ambiguousGroups,27);
 assert.equal(w.summary.publishedRecords,0);assert.equal(w.summary.nationalDenominator,null);
 assert.equal(w.summary.priorityCounts.P4_SINGLETON,1706);
 assert.ok(w.rows.every(r=>r.sha256===map.get(r.id)&&r.reviewStatus==='PENDING_REVIEW'&&r.officialEvidenceUrl===''));
 assert.deepEqual(w,buildReviewWorksheet([...source].reverse()));
});
test('ambiguity prioritized and never auto merged',()=>{
 const a=buildReviewWorksheet([{id:'a',source:'MOET',name:'Trường A'},{id:'b',source:'MOET',name:'Truong A'},{id:'c',source:'PUBLIC',name:'Trường A'},{id:'d',source:'MOET',name:'Trường B'}]);
 assert.deepEqual(a.rows.map(r=>r.priority),['P1_AMBIGUOUS','P1_AMBIGUOUS','P1_AMBIGUOUS','P4_SINGLETON']);
 assert.equal(a.rows[0].groupSize,3);
});
test('CSV formula injection, quotes, commas and Vietnamese are preserved safely',()=>{
 for(const s of ['=2+2',' +2','-1','@SUM(A1)','\t=1'])assert.ok(csvCell(s).startsWith('"\''));
 assert.equal(csvCell('Trường "A", B'),'"Trường ""A"", B"');
 assert.ok(worksheetCsv([]).startsWith('\uFEFF"priority"'));
});
