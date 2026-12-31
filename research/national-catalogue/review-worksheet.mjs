// Local review worksheet, not a release or an approval. No network or database writes.
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sourceIndex,recordHash} from './release.mjs';
import {auditReview,reviewSources} from '../../src/lib/nationalIdentityReview.ts';
export function buildReviewWorksheet(records=sourceIndex()){
 const audit=auditReview(records);
 const rows=[];
 function add(priority,key,rs){
  for(const r of [...rs].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)){
   rows.push({priority,groupKey:key,groupSize:rs.length,source:r.source,id:r.id,sha256:recordHash(r),name:r.name,code:r.code??'',addressAsListed:r.addressAsListed??'',sourceUrl:r.sourceUrl??'',sourceRow:r.sourceRow??'',sourcePage:r.sourcePage??'',typeHint:r.typeHint??'',unitKind:r.unitKind??'',territoryStatus:r.territoryStatus??'UNVERIFIED',reviewStatus:'PENDING_REVIEW',officialEvidenceUrl:'',officialEvidenceDate:'',reviewNote:''});
  }
 }
 for(const g of audit.groups){
  add(g.ambiguousWithinSource?'P1_AMBIGUOUS':g.sourceCount>1?'P2_CROSS_SOURCE':'P3_WITHIN_SOURCE',g.groupId,g.records);
 }
 for(const r of audit.singletons)add('P4_SINGLETON',r.id,[r]);
 const cmp=(a,b)=>a<b?-1:a>b?1:0;
 rows.sort((a,b)=>cmp(a.priority,b.priority)||cmp(a.groupKey,b.groupKey)||cmp(a.id,b.id));
 if(rows.length!==records.length||new Set(rows.map(r=>r.id)).size!==records.length)throw Error('Review partition mismatch');
 const fieldPresent=(r,key)=>typeof r[key]==='string'&&r[key].trim().length>0;
 const sources=Object.fromEntries(reviewSources.map(source=>{
  const rs=rows.filter(r=>r.source===source);
  return [source,{records:rs.length,withCode:rs.filter(r=>fieldPresent(r,'code')).length,withAddress:rs.filter(r=>fieldPresent(r,'addressAsListed')).length,withSourceUrl:rs.filter(r=>fieldPresent(r,'sourceUrl')).length}];
 }));
 const priorityCounts=Object.fromEntries(['P1_AMBIGUOUS','P2_CROSS_SOURCE','P3_WITHIN_SOURCE','P4_SINGLETON'].map(p=>[p,rows.filter(r=>r.priority===p).length]));
 return {rows,summary:{...audit.summary,sources,priorityCounts,note:'All rows require human review. Field presence is not accuracy; missing fields may be absent from the source itself.'}};
}
// Protect spreadsheet users from formula interpretation; source hashes refer to original fields.
export function csvCell(value){
 let s=String(value??'');
 if(/^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(s))s="'"+s;
 return '"'+s.replaceAll('"','""')+'"';
}
export function worksheetCsv(rows){
 const keys=['priority','groupKey','groupSize','source','id','sha256','name','code','addressAsListed','sourceUrl','sourceRow','sourcePage','typeHint','unitKind','territoryStatus','reviewStatus','officialEvidenceUrl','officialEvidenceDate','reviewNote'];
 return '\uFEFF'+keys.map(csvCell).join(',')+'\r\n'+rows.map(r=>keys.map(k=>csvCell(r[k])).join(',')).join('\r\n')+'\r\n';
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const output=process.argv[2];
 if(!output||process.argv.length!==3)throw Error('Usage: node --experimental-strip-types research/national-catalogue/review-worksheet.mjs OUTPUT.csv');
 const {rows,summary}=buildReviewWorksheet();
 writeFileSync(output,worksheetCsv(rows),{flag:'wx',encoding:'utf8'});
 console.log(JSON.stringify({...summary,output:resolve(output)},null,2));
}
