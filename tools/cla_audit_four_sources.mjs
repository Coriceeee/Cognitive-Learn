// Read-only cross-source identity review. No automatic merges or publication.
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const hash = s => createHash('sha256').update(s).digest('hex');
export const foldName = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/đ/g,'d').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const sources = ['MOET','PUBLIC','QCVN2025','HCM_GDNN'];
export function audit(rows) {
  const ids = new Set(), byName = new Map(), byCode = new Map();
  const counts = Object.fromEntries(sources.map(s=>[s,0]));
  for (const r of rows) {
    if (!sources.includes(r.source) || typeof r.id !== 'string' || !r.id || ids.has(r.id) || typeof r.name !== 'string' || !foldName(r.name)) throw Error('Invalid or duplicate source record: '+r.id);
    if (r.code != null && typeof r.code !== 'string') throw Error('Invalid source code: '+r.id);
    ids.add(r.id); counts[r.source]++;
    const n=foldName(r.name); if(!byName.has(n)) byName.set(n,[]); byName.get(n).push(r);
    if(r.code){const k=JSON.stringify([r.source,r.code]);if(!byCode.has(k))byCode.set(k,[]);byCode.get(k).push(r.id);}
  }
  const groups=[], singletons=[];
  for(const [name, rs] of [...byName.entries()].sort(([a],[b])=>a.localeCompare(b))){
    if(rs.length===1){singletons.push(rs[0]);continue;}
    const src=[...new Set(rs.map(r=>r.source))].sort();
    groups.push({groupId:'name-'+hash(name).slice(0,24),normalizedName:name,sourceCount:src.length,sources:src,reviewReason:src.length>1?'CROSS_SOURCE_NAME_MATCH':'WITHIN_SOURCE_NAME_MATCH',ambiguousWithinSource:src.length!==rs.length,reviewStatus:'PENDING_REVIEW',records:rs});
  }
  const repeatedCodes=[...byCode.entries()].filter(([,v])=>v.length>1).map(([k,recordIds])=>{const [source,code]=JSON.parse(k);return {source,code,recordIds};});
  groups.sort((a,b)=>b.sourceCount-a.sourceCount||Number(b.ambiguousWithinSource)-Number(a.ambiguousWithinSource)||a.groupId.localeCompare(b.groupId));
  const groupedRecords=groups.reduce((n,g)=>n+g.records.length,0);
  if(groupedRecords+singletons.length!==rows.length)throw Error('Partition mismatch');
  return {summary:{sourceRecords:rows.length,counts,nameCandidateGroups:groups.length,crossSourceGroups:groups.filter(g=>g.sourceCount>1).length,withinSourceOnlyGroups:groups.filter(g=>g.sourceCount===1).length,ambiguousGroups:groups.filter(g=>g.ambiguousWithinSource).length,groupedRecords,singletonRecords:singletons.length,repeatedCodeGroups:repeatedCodes.length,verifiedLinks:0,publishedRecords:0,nationalDenominator:null,distinctActiveInstitutions:null,note:'Name matches only; no automatic identity, legal status, territory or admission determination.'},groups,singletons,repeatedCodes};
}
export function adapt(m,p,v){
  const rows=[];
  const add=(source,id,r,sourceUrl)=>rows.push({id,source,code:r.code??null,name:r.name,sourceRow:r.sourceRow??null,sourcePage:r.sourcePage??null,sourceUrl,addressAsListed:r.addressAsListed??null,educationLevel:r.educationLevel??null,unitKind:r.unitKind??null,parentCode:r.parentCode??null,typeHint:r.typeHint??null,territoryStatus:r.territoryStatus??'UNVERIFIED',reviewStatus:'PENDING_REVIEW',admissionEligibility:null});
  if(m.nationalAdmissionUnits2026.length!==m.nationalAdmissionUnitSource.snapshotEntries)throw Error('MOET count mismatch');
  for(const r of m.nationalAdmissionUnits2026)add('MOET','MOET:'+r.sourceRow,r,m.nationalAdmissionUnitSource.url);
  for(const r of p.publicDirectoryRows)add('PUBLIC','PUBLIC:'+r.sourceRow,r,p.publicDirectorySource.sourceUrl);
  if(v.vocationalRows.length!==v.vocationalMeta.sourceRecords)throw Error('CP153 count mismatch');
  for(const r of v.vocationalRows){if(!['QCVN2025','HCM_GDNN'].includes(r.source)||r.reviewStatus!=='PENDING_REVIEW'||r.admissionEligibility!==null)throw Error('Unexpected vocational row status');add(r.source,r.source+':'+r.id,r,r.sourceUrl);}
  const out=audit(rows);if(out.summary.counts.QCVN2025!==v.vocationalMeta.qcvnRows||out.summary.counts.HCM_GDNN!==v.vocationalMeta.hcmRows)throw Error('CP153 source counts mismatch');
  out.summary.hcmReported=v.vocationalMeta.hcmReported;out.summary.hcmCountMatches=v.vocationalMeta.hcmCountMatches;return out;
}
async function main(){
 const root=process.cwd(); const files=['nationalAdmissionUnits2026.ts','nationalPublicDirectoryCP152.ts','vocationalDirectoryCP153.ts'].map(f=>path.join(root,'src','data',f));
 const before=await Promise.all(files.map(async f=>hash(await readFile(f))));
 const modules=await Promise.all(files.map(f=>import(pathToFileURL(f).href)));
 const result=adapt(...modules);
 const after=await Promise.all(files.map(async f=>hash(await readFile(f))));if(before.some((h,i)=>h!==after[i]))throw Error('Source changed during read');
 const folder=path.join(root,'reports','admission','four-source-audit-'+new Date().toISOString().replace(/[:.]/g,'-'));
 await mkdir(path.dirname(folder),{recursive:true});await mkdir(folder);
 const write=(f,x)=>writeFile(path.join(folder,f),JSON.stringify(x,null,2)+'\n',{flag:'wx'});
 await write('review-queue.json',{groups:result.groups,singletons:result.singletons,repeatedCodes:result.repeatedCodes});
 await write('summary.json',{...result.summary,inputs:files.map((f,i)=>({file:path.relative(root,f),sha256:before[i]}))});
 console.log(JSON.stringify({...result.summary,output:folder},null,2));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)await main();
