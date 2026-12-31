"""Stage CP153 evidence as read-only Admin data. Never publish to ATLAS/Firestore."""
import argparse, json, tempfile, shutil
from pathlib import Path
from urllib.parse import urlsplit
from cla_resume_vocational_cp153 import verify_previous, diagnostic, read
from cla_collect_vocational_cp153 import qcvn_candidates, sha, QCVN

TARGET='src/page/nexus/KnowledgeBaseAuditPanel.tsx'
COMPONENT='src/page/nexus/VocationalAuditCP153.tsx'
DATA='src/data/vocationalDirectoryCP153.ts'
IMPORT='import VocationalAuditCP153 from "./VocationalAuditCP153";'
MOUNT='<VocationalAuditCP153 />'
ANCHOR='<NationalDirectoryAuditCP152 />'

def patch_panel(text):
    lazy='const VocationalAuditCP153 = lazy(() => import("./VocationalAuditCP153"));'
    if (text.count(IMPORT)==1 or text.count(lazy)==1) and text.count(MOUNT)==1: return text
    if IMPORT in text or MOUNT in text or text.count(ANCHOR)!=1: raise ValueError('CP152 anchor mismatch; no write')
    return IMPORT+'\n'+text.replace(ANCHOR,ANCHOR+'\n    '+MOUNT)

def build(previous):
    manifest,h,q,old,total,size,missing_pages,planned=verify_previous(previous)
    if missing_pages or not old['summary']['hcm'].get('sourceCountMatches') or len(h)!=total:
        raise ValueError(f'HCM directory snapshot incomplete; missing pages: {missing_pages}. Cannot stage.')
    pdf=next(m for m in manifest if m['file'].replace('\\','/')=='raw/qcvn-2025.pdf')
    rr,meta=qcvn_candidates((previous/pdf['file']).read_bytes())
    if meta['errors'] or not meta['boundaryStartFound'] or not meta['boundaryEndFound'] or rr!=q:
        raise ValueError('QCVN extraction does not match saved candidates or boundaries')
    if len({r['id'] for r in h+q})!=len(h)+len(q): raise ValueError('Duplicate candidate IDs')
    rows=[]
    for r in h+q:
        u=urlsplit(r['sourceUrl']); host='gdnn.tphcm.gov.vn' if r['source']=='HCM_GDNN' else 'datafiles.chinhphu.vn'
        if u.scheme!='https' or u.netloc!=host or not r['name'].strip(): raise ValueError('Invalid source link or name')
        if r['source']=='QCVN2025' and not r['sourceUrl'].startswith(QCVN+'#page='): raise ValueError('Invalid PDF citation')
        rows.append({k:r.get(k) for k in ('id','source','code','name','sourcePage','sourceUrl','addressAsListed','typeHint','territoryStatus','reviewStatus','admissionEligibility')})
    summary={'sourceRecords':len(rows),'hcmRows':len(h),'hcmReported':total,'qcvnRows':len(q),'hcmCountMatches':len(h)==total,'verifiedLinks':0,'publishedRecords':0,'nationalDenominator':None,'candidateSha256':sha((previous/'candidates.json').read_bytes()),'manifestSha256':sha((previous/'manifest.json').read_bytes()),'qcvnSha256':pdf['sha256']}
    return rows,summary

def render(rows,meta):
    return '''// Generated from locally rechecked CP153 evidence. No current admission approval.
export type VocationalSource = 'HCM_GDNN' | 'QCVN2025';
export type VocationalRecord = { id:string; source:VocationalSource; code:string|null; name:string; sourcePage:number; sourceUrl:string; addressAsListed:string|null; typeHint:string; territoryStatus:string; reviewStatus:'PENDING_REVIEW'; admissionEligibility:null };
export const vocationalRows: readonly VocationalRecord[] = '''+json.dumps(rows,ensure_ascii=True,indent=2)+';\nexport const vocationalMeta = '+json.dumps(meta,ensure_ascii=True,indent=2)+' as const;\n'

def render_split(rows,meta):
    """Generate the offline mirror and all four browser shards from the same reviewed rows."""
    if meta['sourceRecords']!=len(rows): raise ValueError('Snapshot count mismatch')
    if len({r['id'] for r in rows})!=len(rows): raise ValueError('Duplicate source IDs')
    legacy=render(rows,meta)
    marker='export const vocationalMeta = '
    legacy=legacy[:legacy.index(marker)]+'export { vocationalMeta } from "./vocationalCP153/meta.ts";\n'
    result={DATA:legacy,'src/data/vocationalCP153/meta.ts':marker+json.dumps(meta,ensure_ascii=True,indent=2)+' as const;\n'}
    size=(len(rows)+3)//4
    for i in range(4):
        n=f'{i+1:02d}'
        text='import type { VocationalRecord } from "../vocationalDirectoryCP153";\n\n'
        text+=f'export const vocationalRowsPart{n}: readonly VocationalRecord[] = '+json.dumps(rows[i*size:(i+1)*size],ensure_ascii=True,indent=2)+';\n'
        if len(text.encode('utf-8'))>=300000: raise ValueError('CP153 shard budget exceeded; revise loader before staging')
        result[f'src/data/vocationalCP153/part-{n}.ts']=text
    return result

def install(previous,root):
    panel=root/TARGET
    if not (root/COMPONENT).is_file() or not (root/'src/data/loadVocationalDirectoryCP153.ts').is_file():
        raise ValueError('Missing current CP153 component or split loader')
    old=panel.read_text(encoding='utf-8-sig'); new=patch_panel(old)
    rows,meta=build(previous); updates=render_split(rows,meta)
    if old!=new: updates[TARGET]=new
    # Require the current split layout; never silently create a second snapshot layout.
    if any(not (root/p).is_file() for p in updates): raise ValueError('Missing existing CP153 staging target')
    backup=Path(tempfile.mkdtemp(prefix='CLA-CP153-stage-'))
    for p in updates:
        dest=backup/p; dest.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(root/p,dest)
    try:
        for p,content in updates.items(): (root/p).write_text(content,encoding='utf-8')
    except OSError:
        for p in updates: shutil.copyfile(backup/p,root/p)
        raise
    return {**meta,'backup':str(backup),'updatedFiles':list(updates)}

def main():
    p=argparse.ArgumentParser();p.add_argument('--previous',type=Path,required=True);p.add_argument('--root',type=Path,default=Path.cwd());a=p.parse_args()
    print(json.dumps(install(a.previous,a.root),ensure_ascii=False,indent=2))
if __name__=='__main__': main()
