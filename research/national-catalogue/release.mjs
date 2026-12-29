// Offline approval-manifest compiler. No automatic approval from name matches.
import {createHash} from 'node:crypto';
import {adaptReview,foldName} from '../../src/lib/nationalIdentityReview.ts';
import * as m from '../../src/data/nationalAdmissionUnits2026.ts';
import * as p from '../../src/data/nationalPublicDirectoryCP152.ts';
import * as v from '../../src/data/vocationalDirectoryCP153.ts';
export const SCHEMA='cla-national-release-v1';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const require=(v,m)=>{if(!v)throw Error(m);};
const text=(x,min,max)=>typeof x==='string'&&x===x.trim()&&x.length>=min&&x.length<=max;
const keys=(x,expected)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===[...expected].sort().join('|');
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const validUrl=x=>{try{const u=new URL(x);return text(x,10,1000)&&u.protocol==='https:'&&!u.username&&!u.password&&!u.hash&&!u.search&&u.hostname.includes('.');}catch{return false;}};
export function recordHash(r){return hash([r.id,r.source,r.code??null,r.name,r.sourceUrl??null,r.sourceRow??null,r.sourcePage??null,r.addressAsListed??null,r.educationLevel??null,r.unitKind??null,r.parentCode??null,r.typeHint??null,r.territoryStatus??null]);}
export function sourceIndex(){
 const a=adaptReview(m,p,v);
 return [...a.groups.flatMap(g=>g.records),...a.singletons].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
}
export function compileRelease(manifest,records=sourceIndex()){
 require(keys(manifest,['schema','mode','reviewedAsOf','institutions'])&&manifest.schema===SCHEMA,'Invalid manifest schema');
 require(['SYNTHETIC','MANUALLY_REVIEWED'].includes(manifest.mode)&&date(manifest.reviewedAsOf),'Invalid mode/date');
 require(Array.isArray(manifest.institutions)&&manifest.institutions.length<=5000,'Invalid institution count');
 const source=new Map(records.map(r=>[r.id,r]));require(source.size===records.length,'Duplicate source index ID');
 const ids=new Set(),used=new Set(),rows=[];
 for(const x of manifest.institutions){
  require(keys(x,['id','name','kind','territory','status','sources','evidence','reviewers','rationale']),'Unexpected institution fields');
  require(typeof x.id==='string'&&/^inst-[a-z0-9-]{3,60}$/.test(x.id)&&!ids.has(x.id),'Invalid or duplicate institution ID');
  require(text(x.name,3,300)&&foldName(x.name),'Invalid name');
  require(['INSTITUTION','CAMPUS','VOCATIONAL_CENTER'].includes(x.kind)&&x.territory==='VIETNAM'&&x.status==='ACTIVE_IDENTITY_REVIEWED','Explicit identity, territory and status review required');
  require(Array.isArray(x.sources)&&x.sources.length>=1&&x.sources.length<=100,'Missing source references');
  const provenance=x.sources.map(s=>{
   require(keys(s,['id','sha256'])&&typeof s.id==='string'&&!used.has(s.id),'Duplicate or invalid source assignment');
   const r=source.get(s.id);require(r&&recordHash(r)===s.sha256,'Unknown or changed source: '+s.id);
   used.add(s.id);return {source:r.source,code:r.code??null,name:r.name,sourceUrl:r.sourceUrl??null};
  });
  require(Array.isArray(x.evidence)&&x.evidence.length>=1&&x.evidence.length<=5,'Missing identity evidence');
  const evidence=x.evidence.map(e=>{require(keys(e,['url','title','reviewedOn'])&&validUrl(e.url)&&text(e.title,5,200)&&date(e.reviewedOn)&&e.reviewedOn<=manifest.reviewedAsOf,'Invalid evidence');return {url:e.url,title:e.title,reviewedOn:e.reviewedOn};});
  require(Array.isArray(x.reviewers)&&x.reviewers.length===2&&new Set(x.reviewers).size===2&&x.reviewers.every(r=>typeof r==='string'&&/^reviewer-[a-z0-9-]{3,40}$/.test(r)),'Two distinct manual reviewers required');
  require(text(x.rationale,30,2000),'Document identity and active-status basis');
  ids.add(x.id);
  // No reviewer IDs, rationale, admission eligibility or inferred program data in public row.
  rows.push({id:x.id,name:x.name,searchName:foldName(x.name),kind:x.kind,territory:x.territory,identityStatus:'IDENTITY_REVIEWED',reviewedAsOf:manifest.reviewedAsOf,evidence,sourceCount:provenance.length,admissionEligibility:null});
 }
 rows.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 const sourceDigest=hash(records.map(r=>[r.id,recordHash(r)]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0));
 const releaseId=hash([SCHEMA,sourceDigest,manifest,rows]);
 return {schema:SCHEMA,mode:manifest.mode,releaseId,sourceDigest,reviewedAsOf:manifest.reviewedAsOf,count:rows.length,assignedSourceRecords:used.size,rows};
}
