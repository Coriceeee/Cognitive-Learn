import sys,tempfile,unittest,json
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from cla_stage_vocational_cp153 import patch_panel,build,render,render_split,ANCHOR,IMPORT,MOUNT
from cla_collect_vocational_cp153 import QCVN

class Stage(unittest.TestCase):
 def test_patch(self):
  text=patch_panel(ANCHOR); self.assertIn(IMPORT,text);self.assertIn(MOUNT,text);self.assertEqual(patch_panel(text),text)
 def test_unknown_anchor(self):
  with self.assertRaises(ValueError):patch_panel('unknown')
 def test_render(self):
  s=render([],{'publishedRecords':0});self.assertIn('publishedRecords": 0',s);self.assertIn('admissionEligibility:null',s)
 def test_lazy_panel(self):
  text='const VocationalAuditCP153 = lazy(() => import("./VocationalAuditCP153"));\n'+MOUNT
  self.assertEqual(patch_panel(text),text)
 def test_split(self):
  rows=[{'id':str(i),'source':'QCVN2025'} for i in range(13)]
  meta={'sourceRecords':13,'publishedRecords':0}
  files=render_split(rows,meta)
  self.assertEqual(len(files),6)
  loaded=[]
  for i in range(1,5):
   s=files[f'src/data/vocationalCP153/part-{i:02d}.ts']
   loaded+=json.loads(s.split(' = ',1)[1].rstrip(';\n'))
  self.assertEqual(loaded,rows)
  self.assertIn('from "./vocationalCP153/meta.ts"',files['src/data/vocationalDirectoryCP153.ts'])
  with self.assertRaises(ValueError):render_split(rows,{'sourceRecords':12})
 def test_build(self):
  with tempfile.TemporaryDirectory() as d:
   p=Path(d);(p/'raw').mkdir();(p/'raw/qcvn-2025.pdf').write_bytes(b'pdf');(p/'candidates.json').write_bytes(b'[]');(p/'manifest.json').write_bytes(b'[]')
   h=[dict(id='h',source='HCM_GDNN',name='A',sourceUrl='https://gdnn.tphcm.gov.vn/a')];q=[dict(id='q',source='QCVN2025',name='B',sourceUrl=QCVN+'#page=1')];m=[{'file':'raw/qcvn-2025.pdf','sha256':'abc'}];meta={'errors':[],'boundaryStartFound':True,'boundaryEndFound':True}
   with patch('cla_stage_vocational_cp153.verify_previous',return_value=(m,h,q,{},2,1,2,2)),patch('cla_stage_vocational_cp153.qcvn_candidates',return_value=(q,meta)):
    rows,s=build(p);self.assertEqual(len(rows),2);self.assertFalse(s['hcmCountMatches']);self.assertEqual(s['publishedRecords'],0)
   with patch('cla_stage_vocational_cp153.verify_previous',return_value=(m,h,q,{},2,1,2,2)),patch('cla_stage_vocational_cp153.qcvn_candidates',return_value=([],meta)):
    with self.assertRaises(ValueError):build(p)
if __name__=='__main__':unittest.main()
