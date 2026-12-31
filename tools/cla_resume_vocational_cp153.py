"""Resume CP153 from a saved run, preserving original evidence. No publication."""
import argparse, json, shutil, time
from pathlib import Path
from datetime import datetime
from bs4 import BeautifulSoup
from cla_collect_vocational_cp153 import HCM, fetch, hcm_page, sha, now, write_json, clean

def read(p): return json.loads(p.read_text(encoding='utf-8-sig'))
def verify_previous(previous):
    manifest=read(previous/'manifest.json'); rows=read(previous/'candidates.json'); summary=read(previous/'summary.json')
    if len(rows)!=summary['sourceRecords']: raise ValueError('Previous candidate count mismatch')
    files={}
    for m in manifest:
        p=(previous/m['file']).resolve()
        if not p.is_relative_to(previous.resolve()) or not p.is_file(): raise ValueError('Missing or unsafe evidence path')
        b=p.read_bytes()
        if sha(b)!=m['sha256'] or len(b)!=m['bytes']: raise ValueError('Evidence hash mismatch: '+m['file'])
        if m['file'] in files: raise ValueError('Duplicate evidence path')
        files[m['file']]=m
    h=[r for r in rows if r['source']=='HCM_GDNN']; q=[r for r in rows if r['source']=='QCVN2025']
    if len(h)+len(q)!=len(rows) or not h or not q: raise ValueError('Expected both CP153 sources')
    if len(q)!=summary['summary']['qcvn']['rows'] or 'raw/qcvn-2025.pdf' not in {k.replace('\\','/') for k in files}: raise ValueError('Missing QCVN evidence')
    if any(r['reviewStatus']!='PENDING_REVIEW' or r['admissionEligibility'] is not None for r in rows): raise ValueError('Unexpected review status')
    counts=summary['summary']['hcm']['reportedTotals']
    if not counts or len(set(counts))!=1 or counts[0]<=0: raise ValueError('Inconsistent total in prior run')
    total=counts[0]; pages=sorted({r['sourcePage'] for r in h})
    if not pages or pages[0]!=1: raise ValueError('Page 1 is required to establish page size')
    size=sum(r['sourcePage']==1 for r in h); planned=(total+size-1)//size
    if planned>150 or any(page<1 or page>planned for page in pages): raise ValueError('Invalid pagination')
    hsummary=summary['summary']['hcm']
    if hsummary.get('rows',len(h))!=len(h): raise ValueError('Previous HCM row count mismatch')
    if hsummary.get('uniqueDetailUrls',len({r['id'] for r in h}))!=len({r['id'] for r in h}): raise ValueError('Previous HCM unique URL count mismatch')
    # Gaps are allowed for resume, but every accepted page must reparse exactly.
    for page in pages:
        key=next((k for k in files if k.replace('\\','/')==f'raw/hcm-{page:03}.html'),None)
        if not key: raise ValueError('Missing accepted page evidence')
        t,rs=hcm_page((previous/key).read_bytes(),page)
        expected=min(size,total-(page-1)*size)
        if t!=total or rs!=[r for r in h if r['sourcePage']==page]: raise ValueError('Prior page candidate mismatch')
        if expected<=0 or len(rs)!=expected: raise ValueError('Unexpected prior page length')
    if len({r['id'] for r in h})!=len(h): raise ValueError('Duplicate prior detail URL')
    missing_pages=[page for page in range(1,planned+1) if page not in pages]
    recorded_missing=hsummary.get('missingPages')
    if recorded_missing is not None and recorded_missing!=missing_pages: raise ValueError('Previous missing-page manifest mismatch')
    if hsummary.get('sourceCountMatches') is True and missing_pages: raise ValueError('Complete source assertion conflicts with page gaps')
    return manifest,h,q,summary,total,size,missing_pages,planned

def diagnostic(b):
    soup=BeautifulSoup(b,'html.parser')
    return {'title':clean(soup.title.get_text(' ',strip=True)) if soup.title else '', 'textPrefix':clean(soup.get_text(' ',strip=True))[:300]}

def resume(previous,out,fetcher=fetch,delay=0.5):
    manifest,h,q,old,total,size,missing_pages,planned=verify_previous(previous)
    out.mkdir(parents=True,exist_ok=False); (out/'raw').mkdir()
    # Keep all original responses, including the failed page, unmodified.
    # Copy evidence using normalized portable paths for the new manifest.
    copied=[]
    for m in manifest:
        rel=m['file'].replace('\\','/'); dest=out/rel; dest.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(previous/m['file'],dest); copied.append({**m,'file':rel})
    ids={r['id'] for r in h}; issues=[]; diagnostics=[]; counts=list(old['summary']['hcm']['reportedTotals'])
    fatal_stop=False
    for page in missing_pages:
        success=False
        for attempt in range(1,4):
            b=None
            try:
                b,u,ct=fetcher(HCM+'?pagenumber='+str(page),10*1024*1024)
                rel=f'raw/resume-hcm-{page:03}-try{attempt}-{len(copied):04}.html'; (out/rel).write_bytes(b)
                copied.append({'file':rel,'url':u,'sha256':sha(b),'bytes':len(b),'contentType':ct,'retrievedAt':now()})
                t,rs=hcm_page(b,page)
                if t!=total: raise ValueError(f'Source total changed: {t} vs {total}; full fresh crawl required')
                expected=min(size,total-(page-1)*size)
                if expected<=0 or len(rs)!=expected: raise ValueError(f'Unexpected page row count: {len(rs)} vs {expected}')
                newids={r['id'] for r in rs}
                if len(newids)!=len(rs) or ids.intersection(newids): raise ValueError('Duplicate listing URL')
                canonical=f'raw/hcm-{page:03}.html'
                old_entry=next((m for m in copied if m['file']==canonical),None)
                if old_entry:
                    archived=f'raw/prior-hcm-{page:03}-{old_entry["sha256"][:12]}.html'
                    if (out/archived).exists(): raise ValueError('Archive path collision')
                    (out/canonical).rename(out/archived); old_entry['file']=archived
                shutil.copyfile(out/rel,out/canonical)
                copied.append({**copied[-1],'file':canonical})
                h.extend(rs);ids.update(newids);counts.append(t);success=True
                print(f'HCM page {page}/{planned}: {len(h)}/{total}',flush=True);break
            except Exception as e:
                d={'page':page,'attempt':attempt,'error':str(e)}
                if b is not None:d.update(diagnostic(b))
                diagnostics.append(d);print(f'HCM page {page} attempt {attempt}: {e}',flush=True)
                message=str(e).lower()
                fatal_stop=any(x in message for x in ('http error 403','http error 401','http error 429','source total changed','unexpected host redirect'))
                if fatal_stop or attempt==3:break
                time.sleep(delay*attempt)
        if not success:
            issues.append(f'HCM: page {page} could not be verified')
            if fatal_stop:break
        else:
            time.sleep(delay)
    verified_pages=sorted({r['sourcePage'] for r in h})
    missing_now=[page for page in range(1,planned+1) if page not in verified_pages]
    complete=not missing_now and len(h)==total and len(ids)==total and not issues and counts and len(set(counts))==1
    summary={'sourceRecords':len(h)+len(q),'nationalDenominator':None,'verifiedLinks':0,'publishedRecords':0,'summary':{'hcm':{'reportedTotals':counts,'rows':len(h),'uniqueDetailUrls':len(ids),'duplicateDetailUrls':[],'expectedPages':planned,'verifiedPages':verified_pages,'missingPages':missing_now,'pageErrors':diagnostics,'sourceCountMatches':complete,'status':'REVIEW_REQUIRED'},'qcvn':old['summary']['qcvn']},'issues':issues+['QCVN: '+e for e in old['summary']['qcvn'].get('errors',[])],'note':'Source candidates only; not unique active institutions; no automatic merge or eligibility. Prior pages retained; source not an atomic snapshot.'}
    for name,obj in [('candidates.json',h+q),('manifest.json',copied),('summary.json',summary),('resume-diagnostics.json',diagnostics)]: write_json(out/name,obj)
    print(json.dumps(summary,ensure_ascii=False,indent=2)); return 0 if complete and not summary['issues'] else 2

def main():
    p=argparse.ArgumentParser();p.add_argument('--previous',type=Path,required=True);p.add_argument('--out',type=Path,default=Path('reports/admission/cp153-resume-'+datetime.now().strftime('%Y%m%d-%H%M%S')));a=p.parse_args();return resume(a.previous,a.out)
if __name__=='__main__': raise SystemExit(main())
