import {readFileSync,writeFileSync,mkdtempSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const target='src/page/nexus/KnowledgeBaseAuditPanel.tsx';
const importLine='import NationalDirectoryAuditCP152 from "./NationalDirectoryAuditCP152";';
const mount='<NationalDirectoryAuditCP152 />';
const anchor='<h3>Độ phủ minh chứng theo năm (danh mục chọn lọc)</h3>';
const count=(s,x)=>s.split(x).length-1;
export function patchPanel(s){if(count(s,importLine)===1&&count(s,mount)===1)return s;if(s.includes(importLine)||s.includes(mount)||count(s,anchor)!==1)throw Error('CP150 panel anchor mismatch; no write');return importLine+'\n'+s.replace(anchor,mount+'\n    '+anchor);}
export function install(root=process.cwd()){
 for(const p of ['src/data/nationalPublicDirectoryCP152.ts','src/lib/nationalDirectoryCP152.ts','src/page/nexus/NationalDirectoryAuditCP152.tsx',target])if(!existsSync(resolve(root,p)))throw Error('Missing '+p);
 const p=resolve(root,target);const old=readFileSync(p,'utf8');const next=patchPanel(old);if(next===old)return {changed:false};const backup=mkdtempSync(join(tmpdir(),'CLA-CP152-'));writeFileSync(join(backup,'KnowledgeBaseAuditPanel.tsx'),old);writeFileSync(p,next);return {changed:true,backup};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{console.log(install());}catch(e){console.error(e.message);process.exitCode=1;}}
