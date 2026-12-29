"""CP153: collect public directory evidence; never publish or merge identities."""
import argparse, hashlib, json, re, time, unicodedata
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen
from datetime import datetime, timezone
from bs4 import BeautifulSoup

HCM='https://gdnn.tphcm.gov.vn/co-so-giao-duc-nghe-nghiep'
QCVN='https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/08-bcaa.pdf'

def clean(v): return ' '.join(str(v or '').split())
def fold(v): return ''.join(c for c in unicodedata.normalize('NFD',clean(v).lower().replace('đ','d')) if unicodedata.category(c)!='Mn')
def sha(b): return hashlib.sha256(b).hexdigest()
def now(): return datetime.now(timezone.utc).isoformat()
def write_json(p,obj): p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def fetch(url, limit=120*1024*1024):
    with urlopen(Request(url,headers={'User-Agent':'CLA-CP153 public directory research/1.0','Accept':'*/*'}),timeout=45) as r:
        if r.status!=200: raise ValueError(f'HTTP {r.status}')
        if urlsplit(r.url).hostname != urlsplit(url).hostname: raise ValueError('Unexpected host redirect: '+r.url)
        b=r.read(limit+1)
        if not b or len(b)>limit: raise ValueError('Empty or oversized response')
        return b, r.url, r.headers.get('Content-Type','')

def kind(name):
    n=fold(name)
    if re.search(r'\b(?:cao dang|cd)\b',n): return 'COLLEGE_NAME_HINT'
    if re.search(r'\b(?:trung cap|tc)\b',n): return 'INTERMEDIATE_NAME_HINT'
    if re.search(r'\btrung tam\b',n) and re.search(r'\b(?:gdnn|day nghe|giao duc nghe nghiep)\b',n): return 'VOCATIONAL_CENTER_NAME_HINT'
    return 'UNKNOWN'

def hcm_page(html, page):
    soup=BeautifulSoup(html,'html.parser')
    text=clean(soup.get_text(' ',strip=True))
    m=re.search(r'Danh sách\s+(\d+)\s+trường,\s*cơ sở giáo dục nghề nghiệp',text,re.I)
    if not m: raise ValueError('Reported count not found; page schema changed')
    total=int(m.group(1)); rows=[]; seen=set()
    for a in soup.find_all('a',href=True):
        name=clean(a.get_text(' ',strip=True)); url=urljoin(HCM,a['href']); u=urlsplit(url)
        if not name or u.hostname!='gdnn.tphcm.gov.vn' or u.path in ('/','/co-so-giao-duc-nghe-nghiep') or url in seen: continue
        if len(name)<5: continue
        # A listing card must contain both labels and exactly one local detail URL.
        for parent in list(a.parents)[:7]:
            if parent.name in ('body','html'): break
            t=clean(parent.get_text(' ',strip=True))
            if 'Địa chỉ:' not in t or 'Kết quả tuyển sinh' not in t: continue
            if t.count('Kết quả tuyển sinh')!=1: break
            # Reject navigation/header anchors; candidate name must precede address.
            if t.find(name)<0 or t.find(name)>t.find('Địa chỉ:'): break
            address=clean(t.split('Địa chỉ:',1)[1].split('Điện thoại:',1)[0].split('Email:',1)[0].split('Website:',1)[0].split('Kết quả tuyển sinh',1)[0])
            rows.append({'id':'HCM_GDNN:'+sha(url.encode())[:24], 'source':'HCM_GDNN','sourcePage':page,'sourceUrl':url,'listingUrl':HCM+'?pagenumber='+str(page),'name':name,'addressAsListed':address,'code':None,'typeHint':kind(name),'territoryStatus':'LISTED_BY_HCM_PORTAL','reviewStatus':'PENDING_REVIEW','admissionEligibility':None})
            seen.add(url); break
    if not rows: raise ValueError('No listing cards extracted; inspect saved HTML')
    return total,rows

def qcvn_candidates(pdf_bytes):
    import pymupdf
    if not pdf_bytes.startswith(b'%PDF-'): raise ValueError('Not a PDF')
    doc=pymupdf.open(stream=pdf_bytes,filetype='pdf'); rows=[]; pages=[]; errors=[]; active=False; ended=False
    for i,p in enumerate(doc):
        s=p.get_text(); f=fold(s)
        if not active and re.search(r'\be\.1\.77\s*[.–-]?\s*(?:cosodaotao|[-– ]*du lieu danh muc co so dao tao)',f): active=True
        if not active: continue
        stop=re.search(r'\be\.1\.78\s*[.–-]?\s*(?:loaicongbo|[-– ]*du lieu danh muc loai cong bo)',f)
        # Start/end markers delimit the source; table code/name cells retained verbatim apart from whitespace.
        try:
            found=p.find_tables().tables
            count=0
            for table in found:
                # On boundary pages do not take tables outside headings. Locate heading by line text.
                low=0; high=p.rect.height
                for block in p.get_text('dict')['blocks']:
                    for line in block.get('lines',[]):
                        line_text=fold(''.join(span['text'] for span in line['spans']))
                        if re.search(r'e\.1\.77.*du lieu danh muc co so dao tao',line_text): low=max(low,line['bbox'][3])
                        if re.search(r'e\.1\.78.*(?:loaicongbo|du lieu danh muc loai cong bo)',line_text): high=min(high,line['bbox'][1])
                if table.bbox[1]<low-2 or table.bbox[3]>high+2: continue
                for j,rr in enumerate(table.extract(),1):
                    if len(rr)!=2: continue
                    code,name=map(clean,rr)
                    if not code or not name or fold(code)=='ma' or len(code)>45 or len(name)<3: continue
                    if not re.fullmatch(r'[\w.\- /]+',code,re.UNICODE): continue
                    rows.append({'id':f'QCVN2025:p{i+1}:t{count}:r{j}', 'source':'QCVN2025','code':code,'name':name,'sourcePage':i+1,'sourceUrl':QCVN+'#page='+str(i+1),'typeHint':kind(name),'territoryStatus':'UNVERIFIED','reviewStatus':'PENDING_REVIEW','admissionEligibility':None})
                count+=1
            pages.append({'pdfPage':i+1,'tables':count})
            if count==0 and not stop: errors.append(f'No table extracted on page {i+1}')
        except Exception as e: errors.append(f'Page {i+1}: {e}')
        if stop: ended=True; break
    doc.close()
    if not active or not ended: errors.append('E.1.77/E.1.78 boundaries not both detected')
    if not rows: errors.append('No table rows extracted')
    return rows,{'pages':pages,'boundaryStartFound':active,'boundaryEndFound':ended,'errors':errors,'status':'REVIEW_REQUIRED'}

def collect(out,pdf_path=None,skip_hcm=False,skip_pdf=False):
    out.mkdir(parents=True,exist_ok=False); raw=out/'raw'; raw.mkdir(); rows=[]; manifests=[]; issues=[]; summary={}
    def save(label,b,url,content_type):
        p=raw/label;p.write_bytes(b);manifests.append({'file':str(p.relative_to(out)),'url':url,'sha256':sha(b),'bytes':len(b),'contentType':content_type,'retrievedAt':now()})
    if not skip_hcm:
        hrows=[]; counts=[]; signatures=set(); seen_ids=set(); duplicates=[]; completed=False
        try:
            p=1; planned=1
            while p<=planned:
                b,u,ct=fetch(HCM+'?pagenumber='+str(p),10*1024*1024);save(f'hcm-{p:03}.html',b,u,ct)
                total,rs=hcm_page(b,p); counts.append(total)
                sig=sha(json.dumps([r['id'] for r in rs]).encode())
                if sig in signatures: raise ValueError(f'Repeated page {p}')
                signatures.add(sig)
                for r in rs:
                    if r['id'] in seen_ids: duplicates.append(r['id'])
                    seen_ids.add(r['id']);hrows.append(r)
                if p==1:
                    planned=(total+len(rs)-1)//len(rs)
                    if planned>150: raise ValueError('Pagination bound exceeded')
                p+=1
                if p<=planned: time.sleep(0.4)
            completed=True
        except Exception as e: issues.append('HCM: '+str(e))
        rows.extend(hrows); summary['hcm']={'reportedTotals':counts,'rows':len(hrows),'uniqueDetailUrls':len(seen_ids),'duplicateDetailUrls':duplicates,'sourceCountMatches':bool(completed and counts and len(set(counts))==1 and len(hrows)==counts[0] and not duplicates),'status':'REVIEW_REQUIRED'}
    if not skip_pdf:
        try:
            if pdf_path: b=pdf_path.read_bytes();u=QCVN;ct='application/pdf (local supplied copy)'
            else: b,u,ct=fetch(QCVN)
            save('qcvn-2025.pdf',b,u,ct); rr,meta=qcvn_candidates(b); rows.extend(rr);summary['qcvn']={**meta,'rows':len(rr)}
            issues.extend('QCVN: '+e for e in meta['errors'])
        except Exception as e: issues.append('QCVN: '+str(e))
    write_json(out/'candidates.json',rows);write_json(out/'manifest.json',manifests)
    report={'sourceRecords':len(rows),'nationalDenominator':None,'verifiedLinks':0,'publishedRecords':0,'summary':summary,'issues':issues,'note':'Source candidates only; not unique active institutions; no automatic merge or eligibility.'}
    write_json(out/'summary.json',report); print(json.dumps(report,ensure_ascii=False,indent=2)); return 2 if issues or not rows or (not skip_hcm and not summary.get('hcm',{}).get('sourceCountMatches')) else 0

def main():
    p=argparse.ArgumentParser();p.add_argument('--out',type=Path,default=Path('reports/admission/cp153-'+datetime.now().strftime('%Y%m%d-%H%M%S')));p.add_argument('--pdf',type=Path);p.add_argument('--skip-hcm',action='store_true');p.add_argument('--skip-pdf',action='store_true');a=p.parse_args();return collect(a.out,a.pdf,a.skip_hcm,a.skip_pdf)
if __name__=='__main__': raise SystemExit(main())
