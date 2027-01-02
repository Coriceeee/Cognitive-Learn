import sys, unittest, json, tempfile
from pathlib import Path
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from cla_collect_vocational_cp153 import hcm_page,kind,sha,qcvn_candidates,collect

HTML='''<html><body><a href="/">Trang chủ</a><p>Danh sách 2 trường, cơ sở giáo dục nghề nghiệp cập nhật thông tin mới nhất</p><div><h3><a href="/truong-a">Trường Cao đẳng A</a></h3><p>Địa chỉ: 12 A</p><p>Điện thoại: 123</p><p>Kết quả tuyển sinh đến 24/12/2026: 1/2</p></div><div><a href="/truong-b">Trường Trung cấp B</a><p>Địa chỉ: 13 B</p><p>Kết quả tuyển sinh: 0/0</p></div></body></html>'''
class Checks(unittest.TestCase):
 def test_count(self): self.assertEqual(hcm_page(HTML,1)[0],2)
 def test_names(self): self.assertEqual([r['name'] for r in hcm_page(HTML,1)[1]],['Trường Cao đẳng A','Trường Trung cấp B'])
 def test_address(self): self.assertEqual(hcm_page(HTML,1)[1][0]['addressAsListed'],'12 A')
 def test_review(self): self.assertTrue(all(r['reviewStatus']=='PENDING_REVIEW' and r['admissionEligibility'] is None and r['code'] is None for r in hcm_page(HTML,1)[1]))
 def test_missing_count(self):
  with self.assertRaises(ValueError): hcm_page('<p>Login</p>',1)
 def test_missing_cards(self):
  with self.assertRaises(ValueError): hcm_page('<p>Danh sách 2 trường, cơ sở giáo dục nghề nghiệp</p>',1)
 def test_hints(self): self.assertEqual(kind('Trung tâm GDNN - GDTX A'),'VOCATIONAL_CENTER_NAME_HINT'); self.assertEqual(kind('Trường A'),'UNKNOWN')
 def test_no_fake_pdf(self):
  with self.assertRaises(ValueError): qcvn_candidates(b'<html>404</html>')
 def test_pdf_table(self):
  import pymupdf
  d=pymupdf.open();p=d.new_page()
  p.insert_text((50,40),'E.1.77. CoSoDaoTao')
  p.insert_text((50,60),'Bang E.1.77 - Du lieu danh muc co so dao tao')
  for y in (80,110,140):p.draw_line((50,y),(500,y))
  for x in (50,150,500):p.draw_line((x,80),(x,140))
  p.insert_text((55,100),'Ma');p.insert_text((155,100),'Y nghia')
  p.insert_text((55,130),'TCD0104');p.insert_text((155,130),'Truong Trung cap A')
  p.insert_text((50,180),'E.1.78. LoaiCongBo')
  rr,meta=qcvn_candidates(d.tobytes());d.close()
  self.assertEqual([r['code'] for r in rr],['TCD0104']);self.assertTrue(meta['boundaryEndFound']);self.assertEqual(rr[0]['territoryStatus'],'UNVERIFIED')
 def test_single_last_card_does_not_absorb_navigation(self):
  html='''<html><body><div class="page">
  <a href="/tin-tuc">Trang chủ</a><a href="/co-cau-to-chuc">Giới thiệu</a>
  <a href="/van-ban/">Văn bản</a><a href="/unknown-menu">Menu phụ</a>
  <p>Danh sách 281 trường, cơ sở giáo dục nghề nghiệp</p>
  <div class="card"><h3><a href="/trung-tam-a">Trung tâm A</a></h3>
  <p>Địa chỉ: 52 A</p><p>Kết quả tuyển sinh: 0/0</p></div>
  </div></body></html>'''
  total,rows=hcm_page(html,29)
  self.assertEqual(total,281)
  self.assertEqual([(r['name'],r['addressAsListed'],r['sourceUrl']) for r in rows],
                   [('Trung tâm A','52 A','https://gdnn.tphcm.gov.vn/trung-tam-a')])
  self.assertEqual(rows[0]['sourcePage'],29)
  self.assertEqual(rows[0]['reviewStatus'],'PENDING_REVIEW')
  self.assertIsNone(rows[0]['admissionEligibility'])
 def test_semantic_navigation_cannot_borrow_card_labels(self):
  html='''<p>Danh sách 1 trường, cơ sở giáo dục nghề nghiệp</p>
  <div><nav><a href="/unknown-menu">Menu phụ</a></nav>
  <div><a href="/truong-a">Trường Cao đẳng A</a><p>Địa chỉ: A</p><p>Kết quả tuyển sinh: 0/0</p></div></div>'''
  self.assertEqual([r['name'] for r in hcm_page(html,1)[1]],['Trường Cao đẳng A'])
 def test_stable_id(self): self.assertEqual(hcm_page(HTML,1)[1][0]['id'],hcm_page(HTML,2)[1][0]['id'])
 def test_collector_continues_after_unreadable_page(self):
  def listing(n,total):
   return (f'<html><p>Danh sách {total} trường, cơ sở giáo dục nghề nghiệp</p><div><a href="/truong-{n}">Trường Cao đẳng {n}</a><p>Địa chỉ: {n} A</p><p>Kết quả tuyển sinh: 0/0</p></div></html>').encode('utf-8')
  def fake_fetch(url,limit):
   page=int(parse_qs(urlsplit(url).query)['pagenumber'][0])
   if page==1:return listing(1,3),url,'text/html'
   if page==2:return b'<html><title>Detail response, not a listing</title></html>',url,'text/html'
   if page==3:return listing(3,3),url,'text/html'
   raise AssertionError('Unexpected page '+str(page))
  with tempfile.TemporaryDirectory() as d, patch('cla_collect_vocational_cp153.fetch',side_effect=fake_fetch), patch('cla_collect_vocational_cp153.time.sleep',return_value=None):
   out=Path(d)/'report'
   self.assertEqual(collect(out,skip_pdf=True),2)
   report=json.loads((out/'summary.json').read_text(encoding='utf-8'))
   h=report['summary']['hcm']
   self.assertEqual(h['rows'],2)
   self.assertEqual(h['verifiedPages'],[1,3])
   self.assertEqual(h['missingPages'],[2])
   self.assertFalse(h['sourceCountMatches'])
if __name__=='__main__':unittest.main()
