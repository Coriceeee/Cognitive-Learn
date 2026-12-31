import { useEffect, useState } from 'react';
import { loadVocationalDirectoryCP153, type VocationalSource } from '../../data/loadVocationalDirectoryCP153';

const fold=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/đ/g,'d');
const sourceName=(s:VocationalSource)=>s==='HCM_GDNN'?'GDNN TP.HCM':'QCVN 09:2025/BCA';

export default function VocationalAuditCP153(){
 const [directory,setDirectory]=useState<Awaited<ReturnType<typeof loadVocationalDirectoryCP153>>|null>(null);
 const [failed,setFailed]=useState(false);
 const [query,setQuery]=useState('');
 const [source,setSource]=useState<VocationalSource|'ALL'>('ALL');
 const [hint,setHint]=useState('ALL');
 const [page,setPage]=useState(0);

 useEffect(()=>{
  let active=true;
  void loadVocationalDirectoryCP153().then(value=>{if(active)setDirectory(value);}).catch(()=>{if(active)setFailed(true);});
  return()=>{active=false;};
 },[]);

 if(failed)return <section className="cla-kb-audit"><h3>Giáo dục nghề nghiệp — CP153</h3><p role="alert">Không tải được dữ liệu nguồn. Không công bố kết quả kiểm toán.</p></section>;
 if(!directory)return <section className="cla-kb-audit" aria-busy="true"><h3>Giáo dục nghề nghiệp — CP153</h3><p role="status">Đang tải và kiểm tra dữ liệu nguồn...</p></section>;

 const {vocationalRows,vocationalMeta}=directory;
 const q=fold(query.trim());
 const rows=vocationalRows.filter(r=>(source==='ALL'||r.source===source)&&(hint==='ALL'||r.typeHint===hint)&&fold([r.code,r.name,r.addressAsListed].join(' ')).includes(q));
 const size=25;
 const pages=Math.max(1,Math.ceil(rows.length/size));
 const current=Math.min(page,pages-1);
 return <section className="cla-kb-audit" aria-labelledby="cla-cp153-title">
  <h3 id="cla-cp153-title">Giáo dục nghề nghiệp — hàng đợi đối chiếu CP153</h3>
  <p>{vocationalMeta.sourceRecords} bản ghi nguồn · QCVN: {vocationalMeta.qcvnRows} · TP.HCM: {vocationalMeta.hcmRows}/{vocationalMeta.hcmReported}. {vocationalMeta.hcmCountMatches?'Đủ số dòng theo nguồn TP.HCM.':'Nguồn TP.HCM chưa thu thập đủ.'}</p>
  <p>Chỉ đọc. Tên và mã theo nguồn, loại hình chỉ là gợi ý từ tên. Chưa xác minh định danh, lãnh thổ hiện hành hoặc điều kiện tuyển sinh. Không đưa vào gợi ý học sinh.</p>
  <div className="cla-kb-filters">
   <label>Tìm tên, mã, địa chỉ <input value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}}/></label>
   <label>Nguồn <select value={source} onChange={e=>{setSource(e.target.value as VocationalSource|'ALL');setPage(0);}}><option value="ALL">Tất cả</option><option value="HCM_GDNN">GDNN TP.HCM</option><option value="QCVN2025">QCVN 2025</option></select></label>
   <label>Gợi ý loại hình <select value={hint} onChange={e=>{setHint(e.target.value);setPage(0);}}><option value="ALL">Tất cả</option><option value="COLLEGE_NAME_HINT">Cao đẳng</option><option value="INTERMEDIATE_NAME_HINT">Trung cấp</option><option value="VOCATIONAL_CENTER_NAME_HINT">Trung tâm GDNN</option><option value="UNKNOWN">Chưa phân loại</option></select></label>
  </div>
  <p>{rows.length} bản ghi · Trang {current+1}/{pages}</p>
  <div className="cla-kb-scroll"><table><thead><tr><th>Nguồn / trang</th><th>Mã</th><th>Tên theo nguồn</th><th>Địa chỉ theo nguồn</th><th>Trạng thái</th></tr></thead><tbody>{rows.slice(current*size,(current+1)*size).map(r=><tr key={r.id}><td><a href={r.sourceUrl} target="_blank" rel="noopener noreferrer">{sourceName(r.source)}</a> / {r.sourcePage}</td><td>{r.code??'—'}</td><td>{r.name}</td><td>{r.addressAsListed??'Chưa có'}</td><td>Chờ đối chiếu</td></tr>)}</tbody></table></div>
  <button type="button" disabled={current===0} onClick={()=>setPage(current-1)}>Trang trước</button>{' '}
  <button type="button" disabled={current+1>=pages} onClick={()=>setPage(current+1)}>Trang sau</button>
 </section>;
}
