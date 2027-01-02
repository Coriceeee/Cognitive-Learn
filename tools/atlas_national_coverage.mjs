import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {auditNationalCoverage} from '../src/lib/nationalCoverageAudit.ts';
import {buildAdmissionEvidenceCoverage} from '../src/lib/admissionEvidenceCoverage.ts';
import {institutionDiscovery,institutionDiscoverySummary,officialMoetDirectorySource} from '../src/lib/institutionDiscovery.ts';
import {institutionDiscoverySource} from '../src/data/institutionDiscovery2026.ts';
import {officialUniversities} from '../src/data/officialAdmissionSources.ts';
import {buildAdmissionNoticeWatch2027} from '../src/data/admissionNoticeWatch2027.ts';
import {structuredEvidenceSummary} from '../src/data/structuredAdmissionEvidence.ts';
const structuredEvidencePilot=structuredEvidenceSummary();
const noticeWatch2027=buildAdmissionNoticeWatch2027(officialUniversities);
const local=auditNationalCoverage();
const admissionEvidence=buildAdmissionEvidenceCoverage();
const discovery={...institutionDiscoverySummary(),source:institutionDiscoverySource,queue:institutionDiscovery.filter(r=>r.status==='DISCOVERY_ONLY').flatMap(r=>[2027,2026,2025,2024].map(year=>({directoryId:r.id,name:r.name,year,status:'FIND_AND_VERIFY_ADMISSION_SOURCE',admissionCode:null})))};
const arg=process.argv.indexOf('--inventory');
let inventory=null;
if(arg>=0){
 const doc=JSON.parse(readFileSync(process.argv[arg+1],'utf8'));
 const isV2=doc.schema==='cla-moet-directory-review-v2';
 if((!isV2&&doc.schema!=='cla-moet-directory-review-v1')||doc.source!==officialMoetDirectorySource.url||doc.sourceSnapshotDate!==officialMoetDirectorySource.asOf||doc.reportedUnits!==officialMoetDirectorySource.reportedUnits||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(doc.asOf)||typeof doc.complete!=='boolean'||!Array.isArray(doc.entries)||!doc.entries.length) throw Error('Invalid directory manifest');
 if(doc.observedUnits!==doc.entries.length||doc.countMatchesReported!==(doc.entries.length===doc.reportedUnits)) throw Error('Directory manifest row-count metadata does not match its entries.');
 if(doc.complete&&(doc.entries.length!==doc.reportedUnits||doc.reviewStatus!=='OPERATOR_DECLARED_COMPLETE_NOT_INDEPENDENTLY_VERIFIED')) throw Error('Directory completeness must match the Ministry-reported count and remain explicitly operator-declared.');
 if(!doc.complete&&doc.reviewStatus!=='PENDING_OPERATOR_REVIEW') throw Error('Partial directory manifest must remain pending operator review.');
 const localIds=new Set(local.rows.map(r=>r.id)),mapped=new Set(),codeCounts=new Map();
 for(const row of doc.entries){
  if(typeof row.code!=='string'||row.code.length<2||row.code.length>20||!/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(row.code)||typeof row.name!=='string'||!row.name.trim()||row.name.length>300) throw Error('Invalid directory row');
  codeCounts.set(row.code,(codeCounts.get(row.code)??0)+1);
 }
 const codeNames=new Map();
 for(const row of doc.entries){if(!codeNames.has(row.code))codeNames.set(row.code,new Set());codeNames.get(row.code).add(row.name);}
 const duplicateCodes=[...codeCounts.entries()].filter(([,count])=>count>1).map(([code])=>code).sort();
 const duplicateCodeRows=doc.entries.filter(row=>codeCounts.get(row.code)>1).length;
 let duplicateSourceRows=[],sourceRowsContiguous=null;
 if(isV2){
  if(!Array.isArray(doc.duplicateCodes)||JSON.stringify(doc.duplicateCodes)!==JSON.stringify(duplicateCodes)||doc.duplicateCodeRows!==duplicateCodeRows) throw Error('Duplicate-code metadata does not match the source rows.');
  const sourceRows=doc.entries.map(row=>row.sourceRow);
  if(sourceRows.some(row=>!Number.isSafeInteger(row)||row<1)||doc.entries.some(row=>typeof row.sourceRowProvided!=='boolean'||typeof row.duplicateCode!=='boolean'||typeof row.duplicateNameConflict!=='boolean'||!Array.isArray(row.rowIssues))) throw Error('Invalid CP145 source-row provenance.');
  const rowCounts=new Map();for(const row of sourceRows)rowCounts.set(row,(rowCounts.get(row)??0)+1);
  duplicateSourceRows=[...rowCounts.entries()].filter(([,count])=>count>1).map(([row])=>row).sort((a,b)=>a-b);
  const uniqueSourceRows=new Set(sourceRows);
  sourceRowsContiguous=uniqueSourceRows.size===sourceRows.length&&Array.from({length:sourceRows.length},(_,i)=>i+1).every(row=>uniqueSourceRows.has(row));
  if(JSON.stringify(doc.duplicateSourceRows)!==JSON.stringify(duplicateSourceRows)||doc.sourceRowsContiguous!==sourceRowsContiguous) throw Error('Source-row provenance metadata does not match the source rows.');
  if(doc.sourceRowSource!=='OFFICIAL_STT'&&doc.sourceRowSource!=='CSV_ROW_ORDER') throw Error('Unknown source-row provenance type.');
  const expectedDuplicateStatus=duplicateCodes.length?'PENDING_DUPLICATE_CODE_REVIEW':'NO_DUPLICATE_CODES';
  if(doc.duplicateReviewStatus!==expectedDuplicateStatus) throw Error('Duplicate review status does not match the source rows.');
  if(doc.complete&&(doc.sourceRowSource!=='OFFICIAL_STT'||!doc.entries.every(row=>row.sourceRowProvided)||!sourceRowsContiguous||duplicateSourceRows.length)) throw Error('A complete source manifest requires continuous official STT values.');
 }else{
  const seen=new Set();for(const row of doc.entries){if(seen.has(row.code))throw Error('Legacy v1 directory manifest contains duplicate codes.');seen.add(row.code);}
 }
 const entries=doc.entries.map(row=>{
  const duplicate=isV2&&codeCounts.get(row.code)>1;
  if(isV2&&row.duplicateCode!==duplicate)throw Error('Row duplicate-code flag does not match source rows.');
  if(isV2&&row.duplicateNameConflict!==(duplicate&&(codeNames.get(row.code)?.size??0)>1))throw Error('Duplicate-name conflict flag does not match source rows.');
  if(duplicate&&row.localId!==null)throw Error('Duplicate-code rows must remain unmapped until manual resolution.');
  if(!(row.localId===null||typeof row.localId==='string'&&localIds.has(row.localId)&&!mapped.has(row.localId))) throw Error('Invalid or ambiguous local institution crosswalk.');
  if(row.localId)mapped.add(row.localId);
  return {sourceRow:isV2?row.sourceRow:null,code:row.code,name:row.name,localId:row.localId,duplicateCode:duplicate,rowIssues:isV2?row.rowIssues:[]};
 });
 const duplicateReviewStatus=isV2?doc.duplicateReviewStatus:'NOT_AVAILABLE_LEGACY_V1';
 inventory={
  source:doc.source,sourceSnapshotDate:doc.sourceSnapshotDate,asOf:doc.asOf,
  reportedUnits:doc.reportedUnits,observedUnits:entries.length,countMatchesReported:entries.length===doc.reportedUnits,
  reviewStatus:doc.reviewStatus??'PENDING_OPERATOR_REVIEW',
  scope:doc.complete?(duplicateCodes.length?'OPERATOR_DECLARED_COMPLETE_DUPLICATE_CODES_PENDING_REVIEW':'OPERATOR_DECLARED_COMPLETE_NOT_INDEPENDENTLY_VERIFIED'):'PARTIAL_INVENTORY',
  sourceRowSource:isV2?doc.sourceRowSource:'LEGACY_V1',sourceRowsContiguous,
  duplicateCodes,duplicateCodeRows,duplicateSourceRows,duplicateReviewStatus,
  units:entries.length,uniqueCodes:codeCounts.size,matchedUnits:entries.filter(r=>r.localId).length,
  unmapped:entries.filter(r=>!r.localId),unmappedLocalIds:local.rows.filter(r=>!mapped.has(r.id)).map(r=>r.id),
  nationalCoverage:null,
 };
}
mkdirSync('reports/evidence',{recursive:true});
writeFileSync('reports/evidence/cla_atlas_national_coverage.json',JSON.stringify({local,inventory,discovery,admissionEvidence,noticeWatch2027,structuredEvidencePilot},null,2)+'\n');
console.log(JSON.stringify({noticeWatch2027:{...noticeWatch2027,rows:undefined},summary:local.summary,openSlots:local.tasks.length,inventory,discovery:{...discovery,queue:discovery.queue.length},admissionEvidence:{summary:admissionEvidence.summary,openTasks:admissionEvidence.tasks.length,taskCountsByFacet:admissionEvidence.taskCountsByFacet,schemaGaps:admissionEvidence.schemaGaps}},null,2));
