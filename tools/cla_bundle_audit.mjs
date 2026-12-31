// Read-only production artifact audit. Run after npm run build.
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {resolve,relative,isAbsolute} from 'node:path';
import {gzipSync} from 'node:zlib';
const dist=resolve(process.argv[2]||'dist');
const manifest=JSON.parse(readFileSync(resolve(dist,'.vite/manifest.json'),'utf8'));
const safe=(file)=>{const p=resolve(dist,file),r=relative(dist,p);if(r.startsWith('..')||isAbsolute(r))throw Error('Invalid asset path');return p;};
const size=(file)=>{const p=safe(file),bytes=readFileSync(p);return {file,bytes:bytes.length,gzip:/\.(js|css)$/.test(file)?gzipSync(bytes).length:null};};
function closure(keys){
 const seen=new Set(),files=new Set();
 function visit(k){if(seen.has(k))return;seen.add(k);const m=manifest[k];if(!m)throw Error('Missing manifest key '+k);if(m.file)files.add(m.file);for(const f of m.css??[])files.add(f);for(const v of m.imports??[])visit(v);}
 for(const k of keys)visit(k);
 return files;
}
function summarize(files){
 const rows=[...files].filter(f=>/\.(js|css)$/.test(f)).map(size);
 const sum=(ext)=>rows.filter(x=>x.file.endsWith(ext)).reduce((a,x)=>({bytes:a.bytes+x.bytes,gzip:a.gzip+x.gzip}),{bytes:0,gzip:0});
 return {js:sum('.js'),css:sum('.css'),files:rows.length};
}
const entries=Object.keys(manifest).filter(k=>manifest[k].isEntry);
if(!entries.length)throw Error('No manifest entry found');
const base=closure(entries);
const routes={};
for(const name of ['LoginPage','StudentPage','AdminPage','AtlasPage','KnowledgeBaseAuditPanel']){
 const k=Object.keys(manifest).find(k=>k.endsWith('/'+name+'.tsx'));
 if(k){const files=closure([k]);routes[name]={incremental:summarize([...files].filter(f=>!base.has(f))),withEntry:summarize(new Set([...base,...files]))};}
}
const assets=readdirSync(resolve(dist,'assets')).filter(f=>/\.(js|css|png|webp|svg|jpg)$/.test(f)).map(f=>size('assets/'+f)).sort((a,b)=>b.bytes-a.bytes);
console.log(JSON.stringify({unit:'bytes',entry:summarize(base),routes,largestAssets:assets.slice(0,15),jsOver500kB:assets.filter(x=>x.file.endsWith('.js')&&x.bytes>500000),note:'Manifest static import closure only; excludes runtime dynamic imports, images in markup, network latency and HTTP caching.'},null,2));
