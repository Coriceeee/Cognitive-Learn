// Shared pure review logic for Admin and offline audit. Never verifies identity or publishes.
export const reviewSources = ['MOET','PUBLIC','QCVN2025','HCM_GDNN'] as const;
export type ReviewSource = typeof reviewSources[number];
type Seed = {name:string;code?:string|null;sourceRow?:number|null;sourcePage?:number|null;addressAsListed?:string|null;educationLevel?:string|null;unitKind?:string|null;parentCode?:string|null;typeHint?:string|null;territoryStatus?:string|null};
export type ReviewRecord = Seed & {id:string;source:ReviewSource;sourceUrl?:string;reviewStatus?:'PENDING_REVIEW';admissionEligibility?:null};
export type ReviewGroup = {groupId:string;normalizedName:string;sourceCount:number;sources:ReviewSource[];reviewReason:'CROSS_SOURCE_NAME_MATCH'|'WITHIN_SOURCE_NAME_MATCH';ambiguousWithinSource:boolean;reviewStatus:'PENDING_REVIEW';records:ReviewRecord[]};
type Moet = {nationalAdmissionUnits2026:readonly (Seed & {sourceRow:number})[];nationalAdmissionUnitSource:{snapshotEntries:number;url:string}};
type Public = {publicDirectoryRows:readonly (Seed & {sourceRow:number})[];publicDirectorySource:{sourceUrl:string}};
type Vocational = {vocationalRows:readonly (Seed & {id:string;source:string;sourceUrl:string;reviewStatus:string;admissionEligibility:unknown})[];vocationalMeta:{sourceRecords:number;qcvnRows:number;hcmRows:number;hcmReported:number|null;hcmCountMatches:boolean}};
export const foldName = (s:string) => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/đ/g,'d').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function auditReview(rows:readonly ReviewRecord[], keyForName:(name:string)=>string = name=>'name:'+name) {
  const ids=new Set<string>(), byName=new Map<string,ReviewRecord[]>(), byCode=new Map<string,string[]>();
  const counts:Record<ReviewSource,number>={MOET:0,PUBLIC:0,QCVN2025:0,HCM_GDNN:0};
  for(const r of rows){
    if(!reviewSources.includes(r.source)||typeof r.id!=='string'||!r.id||ids.has(r.id)||typeof r.name!=='string'||!foldName(r.name))throw Error('Invalid or duplicate source record: '+r.id);
    if(r.code!=null&&typeof r.code!=='string')throw Error('Invalid source code: '+r.id);
    ids.add(r.id);counts[r.source]++;
    const name=foldName(r.name);const group=byName.get(name)??[];group.push(r);byName.set(name,group);
    if(r.code){const k=JSON.stringify([r.source,r.code]);const codes=byCode.get(k)??[];codes.push(r.id);byCode.set(k,codes);}
  }
  const groups:ReviewGroup[]=[],singletons:ReviewRecord[]=[];
  for(const [name,rs] of [...byName.entries()].sort(([a],[b])=>a.localeCompare(b))){
    if(rs.length===1){singletons.push(rs[0]);continue;}
    const src=[...new Set(rs.map(r=>r.source))].sort();
    groups.push({groupId:keyForName(name),normalizedName:name,sourceCount:src.length,sources:src,reviewReason:src.length>1?'CROSS_SOURCE_NAME_MATCH':'WITHIN_SOURCE_NAME_MATCH',ambiguousWithinSource:src.length!==rs.length,reviewStatus:'PENDING_REVIEW',records:rs});
  }
  groups.sort((a,b)=>b.sourceCount-a.sourceCount||Number(b.ambiguousWithinSource)-Number(a.ambiguousWithinSource)||a.groupId.localeCompare(b.groupId));
  const repeatedCodes=[...byCode.entries()].filter(([,v])=>v.length>1).map(([k,recordIds])=>{const [source,code]=JSON.parse(k) as [ReviewSource,string];return {source,code,recordIds};});
  const groupedRecords=groups.reduce((n,g)=>n+g.records.length,0);
  if(groupedRecords+singletons.length!==rows.length)throw Error('Partition mismatch');
  return {summary:{sourceRecords:rows.length,counts,nameCandidateGroups:groups.length,crossSourceGroups:groups.filter(g=>g.sourceCount>1).length,withinSourceOnlyGroups:groups.filter(g=>g.sourceCount===1).length,ambiguousGroups:groups.filter(g=>g.ambiguousWithinSource).length,groupedRecords,singletonRecords:singletons.length,repeatedCodeGroups:repeatedCodes.length,verifiedLinks:0,publishedRecords:0,nationalDenominator:null,distinctActiveInstitutions:null,note:'Name matches only; no automatic identity, legal status, territory or admission determination.'},groups,singletons,repeatedCodes};
}
export function adaptReview(m:Moet,p:Public,v:Vocational,keyForName?:(name:string)=>string){
  const rows:ReviewRecord[]=[];
  const add=(source:ReviewSource,id:string,r:Seed,sourceUrl:string)=>rows.push({id,source,code:r.code??null,name:r.name,sourceRow:r.sourceRow??null,sourcePage:r.sourcePage??null,sourceUrl,addressAsListed:r.addressAsListed??null,educationLevel:r.educationLevel??null,unitKind:r.unitKind??null,parentCode:r.parentCode??null,typeHint:r.typeHint??null,territoryStatus:r.territoryStatus??'UNVERIFIED',reviewStatus:'PENDING_REVIEW',admissionEligibility:null});
  if(m.nationalAdmissionUnits2026.length!==m.nationalAdmissionUnitSource.snapshotEntries)throw Error('MOET count mismatch');
  for(const r of m.nationalAdmissionUnits2026)add('MOET','MOET:'+r.sourceRow,r,m.nationalAdmissionUnitSource.url);
  for(const r of p.publicDirectoryRows)add('PUBLIC','PUBLIC:'+r.sourceRow,r,p.publicDirectorySource.sourceUrl);
  if(v.vocationalRows.length!==v.vocationalMeta.sourceRecords)throw Error('CP153 count mismatch');
  for(const r of v.vocationalRows){
    if((r.source!=='QCVN2025'&&r.source!=='HCM_GDNN')||r.reviewStatus!=='PENDING_REVIEW'||r.admissionEligibility!==null)throw Error('Unexpected vocational row status');
    add(r.source,r.source+':'+r.id,r,r.sourceUrl);
  }
  const out=auditReview(rows,keyForName);
  if(out.summary.counts.QCVN2025!==v.vocationalMeta.qcvnRows||out.summary.counts.HCM_GDNN!==v.vocationalMeta.hcmRows)throw Error('CP153 source counts mismatch');
  return {...out,summary:{...out.summary,hcmReported:v.vocationalMeta.hcmReported,hcmCountMatches:v.vocationalMeta.hcmCountMatches}};
}
export type ReviewFilter='ALL_GROUPS'|'AMBIGUOUS'|'CROSS_SOURCE'|'WITHIN_SOURCE'|'SINGLETONS';
export type ReviewEntry={key:string;name:string;sourceCount:number;ambiguous:boolean;records:ReviewRecord[]};
export function selectReviewEntries(result:ReturnType<typeof adaptReview>,filter:ReviewFilter,source:ReviewSource|'ALL',query:string):ReviewEntry[]{
  const tokens=foldName(query).split(' ').filter(Boolean);
  const entries:ReviewEntry[]=filter==='SINGLETONS'
    ?result.singletons.map(r=>({key:r.id,name:r.name,sourceCount:1,ambiguous:false,records:[r]}))
    :result.groups.filter(g=>filter==='ALL_GROUPS'||(filter==='AMBIGUOUS'&&g.ambiguousWithinSource)||(filter==='CROSS_SOURCE'&&g.sourceCount>1)||(filter==='WITHIN_SOURCE'&&g.sourceCount===1)).map(g=>({key:g.groupId,name:g.records[0].name,sourceCount:g.sourceCount,ambiguous:g.ambiguousWithinSource,records:g.records}));
  return entries.filter(e=>e.records.some(r=>(source==='ALL'||source===r.source)&&tokens.every(t=>foldName([r.name,r.code??'',r.addressAsListed??''].join(' ')).includes(t))))
    .sort((a,b)=>Number(b.ambiguous)-Number(a.ambiguous)||b.sourceCount-a.sourceCount||a.name.localeCompare(b.name,'vi')||a.key.localeCompare(b.key));
}
