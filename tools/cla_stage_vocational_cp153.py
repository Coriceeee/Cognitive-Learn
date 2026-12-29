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
    if text.count(IMPORT)==1 and text.count(MOUNT)==1: return text
    if IMPORT in text or MOUNT in text or text.count(ANCHOR)!=1: raise ValueError('CP152 anchor mismatch; no write')
    return IMPORT+'\n'+text.replace(ANCHOR,ANCHOR+'\n    '+MOUNT)

def build(previous):
    manifest,h,q,old,total,size,start,planned=verify_previous(previous)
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

def install(previous,root):
    panel=root/TARGET; data=root/DATA
    if not (root/COMPONENT).is_file(): raise ValueError('Missing CP153 component')
    old=panel.read_text(encoding='utf-8-sig'); new=patch_panel(old)
    rows,meta=build(previous); generated=render(rows,meta)
    backup=Path(tempfile.mkdtemp(prefix='CLA-CP153-stage-'))
    shutil.copyfile(panel,backup/panel.name)
    if data.exists(): shutil.copyfile(data,backup/data.name)
    # All verification precedes writes; no source or report deletion.
    data.write_text(generated,encoding='utf-8'); panel.write_text(new,encoding='utf-8')
    return {**meta,'backup':str(backup)}

def main():
    p=argparse.ArgumentParser();p.add_argument('--previous',type=Path,required=True);p.add_argument('--root',type=Path,default=Path.cwd());a=p.parse_args()
    print(json.dumps(install(a.previous,a.root),ensure_ascii=False,indent=2))
if __name__=='__main__': main()
