import { nationalAdmissionUnits2026, nationalAdmissionUnitSource } from '../data/nationalAdmissionUnits2026.ts';
import { publicDirectoryRows, publicDirectorySource, directoryCrosswalk } from '../data/nationalPublicDirectoryCP152.ts';
export type DirectorySource = 'MOET' | 'PUBLIC';
export type DirectoryRecord = { id:string; source:DirectorySource; code:string; name:string; sourceRow:number; sourceUrl:string; status:'SOURCE_LISTED'; candidateCodes:readonly string[]; reviewMethod:string; };
const publicLinks=new Map(directoryCrosswalk.map(r=>[r.publicCode,r]));
const reverse=new Map<string,string[]>();
for(const link of directoryCrosswalk) for(const code of link.moetCodes) reverse.set(code,[...(reverse.get(code)??[]),link.publicCode]);
export const directoryRecords:readonly DirectoryRecord[] = [
 ...nationalAdmissionUnits2026.map(r=>({id:'MOET:'+r.code,source:'MOET' as const,code:r.code,name:r.name,sourceRow:r.sourceRow,sourceUrl:nationalAdmissionUnitSource.url,status:'SOURCE_LISTED' as const,candidateCodes:reverse.get(r.code)??[],reviewMethod:'SOURCE_LISTED'})),
 ...publicDirectoryRows.map(r=>({id:'PUBLIC:'+r.code,source:'PUBLIC' as const,code:r.code,name:r.name,sourceRow:r.sourceRow,sourceUrl:publicDirectorySource.sourceUrl,status:'SOURCE_LISTED' as const,candidateCodes:publicLinks.get(r.code)?.moetCodes??[],reviewMethod:publicLinks.get(r.code)?.method??'UNMATCHED'}))
];
export const normalizeDirectoryText=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
export function searchNationalDirectory(query:string,source:DirectorySource|'ALL'='ALL') {
 const q=normalizeDirectoryText(query); const raw=query.trim().toLowerCase();
 return directoryRecords.filter(r=>(source==='ALL'||r.source===source)&&(!q||r.code.toLowerCase()===raw||q.split(' ').every(t=>normalizeDirectoryText(r.name+' '+r.code).includes(t)))).sort((a,b)=>Number(b.code.toLowerCase()===raw)-Number(a.code.toLowerCase()===raw)||a.name.localeCompare(b.name,'vi')||a.id.localeCompare(b.id));
}
export function summarizeNationalDirectory(){
 return {moetRows:nationalAdmissionUnits2026.length,publicRows:publicDirectoryRows.length,sourceRecords:directoryRecords.length,exactCandidates:directoryCrosswalk.filter(r=>r.method==='EXACT_NAME').length,normalizedCandidates:directoryCrosswalk.filter(r=>r.method==='NORMALIZED_NAME').length,ambiguous:directoryCrosswalk.filter(r=>r.method==='AMBIGUOUS_NAME').length,unmatched:directoryCrosswalk.filter(r=>r.method==='UNMATCHED').length,verifiedLinks:0,nationalDenominator:null,scope:'SOURCE_RECORDS_NOT_UNIQUE_INSTITUTIONS' as const};
}
