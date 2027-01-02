// Read-only cross-source identity review. No automatic merges or publication.
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const hash = s => createHash('sha256').update(s).digest('hex');
import {auditReview,adaptReview,foldName} from '../src/lib/nationalIdentityReview.ts';
export {foldName};
const keyForName=name=>'name-'+hash(name).slice(0,24);
export const audit=rows=>auditReview(rows,keyForName);
export const adapt=(m,p,v)=>adaptReview(m,p,v,keyForName);
export function assertVocationalParity(offline,browser){
 if(!isDeepStrictEqual(offline.vocationalRows,browser.vocationalRows)||!isDeepStrictEqual(offline.vocationalMeta,browser.vocationalMeta))throw Error('CP153 offline/browser snapshot mismatch');
}
export const SOURCE_INPUTS=Object.freeze(['nationalAdmissionUnits2026.ts','nationalPublicDirectoryCP152.ts','vocationalDirectoryCP153.ts','vocationalCP153/meta.ts','vocationalCP153/part-01.ts','vocationalCP153/part-02.ts','vocationalCP153/part-03.ts','vocationalCP153/part-04.ts','loadVocationalDirectoryCP153.ts']);
async function main(){
 const root=process.cwd(); const files=SOURCE_INPUTS.map(f=>path.join(root,'src','data',f));
 const before=await Promise.all(files.map(async f=>hash(await readFile(f))));
 const modules=await Promise.all(files.slice(0,3).map(f=>import(pathToFileURL(f).href)));
 const loader=await import(pathToFileURL(files[8]).href);
 assertVocationalParity(modules[2],await loader.loadVocationalDirectoryCP153());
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
