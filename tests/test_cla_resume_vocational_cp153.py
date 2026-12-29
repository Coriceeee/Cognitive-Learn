import sys, tempfile, unittest, json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from cla_resume_vocational_cp153 import resume, verify_previous
from cla_collect_vocational_cp153 import HCM,hcm_page,sha,write_json

def html(nums,total=5):
    return ('<p>Danh sách '+str(total)+' trường, cơ sở giáo dục nghề nghiệp</p>'+''.join(f'<div><a href="/truong-{n}">Trường Cao đẳng {n}</a><p>Địa chỉ: {n} A</p><p>Kết quả tuyển sinh: 0/0</p></div>' for n in nums)).encode('utf-8')
# Explicit encoding declaration, equivalent to real page.
def page(nums,total=5): return b'<meta charset="utf-8">'+html(nums,total)
class Resume(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(); self.addCleanup(self.tmp.cleanup); self.root=Path(self.tmp.name); self.prev=self.root/'old'; (self.prev/'raw').mkdir(parents=True); self.out=self.root/'new'; manifest=[]
        for name,b in [('hcm-001.html',page([1,2])),('hcm-002.html',b'<title>Error</title>'),('qcvn-2025.pdf',b'%PDF-fixture')]:
            (self.prev/'raw'/name).write_bytes(b);manifest.append({'file':'raw/'+name,'sha256':sha(b),'bytes':len(b)})
        _,h=hcm_page(page([1,2]),1); q=[{'id':'q1','source':'QCVN2025','reviewStatus':'PENDING_REVIEW','admissionEligibility':None}]
        write_json(self.prev/'manifest.json',manifest);write_json(self.prev/'candidates.json',h+q);write_json(self.prev/'summary.json',{'sourceRecords':3,'summary':{'hcm':{'reportedTotals':[5]},'qcvn':{'rows':1,'errors':[]}}})
    def fetch(self,url,limit):
        n=int(url.split('=')[-1]); return page([3,4] if n==2 else [5]),url,'text/html'
    def test_resume_complete(self):
        calls=[]
        def f(url,limit): calls.append(url); return self.fetch(url,limit)
        self.assertEqual(resume(self.prev,self.out,f,0),0);self.assertEqual(len(calls),2);s=json.loads((self.out/'summary.json').read_text());self.assertEqual(s['sourceRecords'],6);self.assertTrue(s['summary']['hcm']['sourceCountMatches']);self.assertEqual(s['publishedRecords'],0);self.assertEqual((self.prev/'raw/hcm-002.html').read_bytes(),b'<title>Error</title>'); self.assertEqual(verify_previous(self.out)[5],2)
    def test_retry(self):
        calls=[]
        def f(url,limit):
            calls.append(url)
            if len(calls)==1:return b'<title>Temporary error</title>',url,'text/html'
            return self.fetch(url,limit)
        self.assertEqual(resume(self.prev,self.out,f,0),0);self.assertEqual(len(calls),3)
    def test_invalid_page_keeps_data(self):
        self.assertEqual(resume(self.prev,self.out,lambda u,l:(b'<title>Error</title>',u,'text/html'),0),2);s=json.loads((self.out/'summary.json').read_text());self.assertEqual(s['sourceRecords'],3);self.assertFalse(s['summary']['hcm']['sourceCountMatches']);self.assertEqual(len(json.loads((self.out/'resume-diagnostics.json').read_text())),3)
    def test_duplicate(self):
        self.assertEqual(resume(self.prev,self.out,lambda u,l:(page([1,2]),u,'text/html'),0),2)
    def test_changed_total(self):
        calls=[]
        def f(u,l):calls.append(u);return page([3,4],6),u,'text/html'
        self.assertEqual(resume(self.prev,self.out,f,0),2);self.assertEqual(len(calls),1)
    def test_hash_mismatch(self):
        (self.prev/'raw/hcm-001.html').write_bytes(b'changed');self.assertRaises(ValueError,resume,self.prev,self.out,self.fetch,0);self.assertFalse(self.out.exists())
    def test_repeat_resume(self):
        self.assertEqual(resume(self.prev,self.out,lambda u,l:(b'<title>Error</title>',u,'text/html'),0),2)
        self.assertEqual(resume(self.out,self.root/'again',self.fetch,0),0)
if __name__=='__main__':unittest.main()
