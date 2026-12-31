import NationalReviewNotes from './NationalReviewNotes';
import {useEffect,useMemo,useState} from 'react';
import * as moet from '../../data/nationalAdmissionUnits2026';
import * as publicDirectory from '../../data/nationalPublicDirectoryCP152';
import {loadVocationalDirectoryCP153} from '../../data/loadVocationalDirectoryCP153';
import {adaptReview,selectReviewEntries,reviewSources,type ReviewSource,type ReviewFilter} from '../../lib/nationalIdentityReview';
const labels:Record<ReviewSource,string>={MOET:'Bộ GD&ĐT',PUBLIC:'Danh mục công lập',QCVN2025:'QCVN 09:2025/BCA',HCM_GDNN:'GDNN TP.HCM'};
const safeLink=(value?:string)=>{try{const u=new URL(value??'');return ['https:','http:'].includes(u.protocol)?u.href:null;}catch{return null;}};
export default function NationalIdentityReviewPanel(){
  const [audit,setAudit]=useState<{data:ReturnType<typeof adaptReview>|null;error:boolean;loading:boolean}>({data:null,error:false,loading:true});
  useEffect(()=>{
    let active=true;
    void loadVocationalDirectoryCP153().then(vocational=>{
      if(!active)return;
      try{setAudit({data:adaptReview(moet,publicDirectory,vocational),error:false,loading:false});}
      catch{setAudit({data:null,error:true,loading:false});}
    }).catch(()=>{if(active)setAudit({data:null,error:true,loading:false});});
    return()=>{active=false;};
  },[]);
  const [filter,setFilter]=useState<ReviewFilter>('AMBIGUOUS');
  const [source,setSource]=useState<ReviewSource|'ALL'>('ALL');
  const [query,setQuery]=useState('');
  const [page,setPage]=useState(0);
  const [selected,setSelected]=useState<string|null>(null);
  const entries=useMemo(()=>audit.data?selectReviewEntries(audit.data,filter,source,query):[],[audit.data,filter,source,query]);
  const size=20,pages=Math.max(1,Math.ceil(entries.length/size)),current=Math.min(page,pages-1);
  const selectedEntry=entries.find(e=>e.key===selected);
  const reset=()=>{setPage(0);setSelected(null);};
  if(audit.loading)return <section className="cla-kb-audit" aria-busy="true"><h3>Đối chiếu bốn nguồn</h3><p role="status">Đang tải và kiểm tra tính toàn vẹn dữ liệu nguồn...</p></section>;
  if(!audit.data)return <section className="cla-kb-audit"><h3>Đối chiếu bốn nguồn</h3><p role="alert">Không thể kiểm toán dữ liệu: cần rà soát cấu trúc và số lượng nguồn. Không công bố kết quả.</p></section>;
  const s=audit.data.summary;
  return <section className="cla-kb-audit" aria-labelledby="cla-identity-title">
    <h3 id="cla-identity-title">Đối chiếu bốn nguồn — hàng đợi định danh</h3>
    <p>Ứng viên khớp tên, không phải xác minh pháp nhân. Chưa kết luận tình trạng hoạt động, lãnh thổ hoặc điều kiện tuyển sinh.</p>
    <div className="cla-kb-metrics">
      <div><strong>{s.sourceRecords.toLocaleString('vi-VN')}</strong><span>Bản ghi nguồn</span></div>
      <div><strong>{s.nameCandidateGroups}</strong><span>Nhóm trùng tên</span></div>
      <div><strong>{s.ambiguousGroups}</strong><span>Nhóm mơ hồ (ưu tiên)</span></div>
      <div><strong>{s.singletonRecords.toLocaleString('vi-VN')}</strong><span>Bản ghi đơn lẻ</span></div>
    </div>
    <p>{reviewSources.map(k=>labels[k]+': '+s.counts[k]).join(' · ')}. TP.HCM: {s.counts.HCM_GDNN}/{s.hcmReported??'chưa rõ'}. {s.hcmCountMatches?'Đủ số dòng theo nguồn.':'Chưa đủ dữ liệu theo nguồn.'}</p>
    <p>Đã xác minh liên kết: {s.verifiedLinks} · Đã công bố: {s.publishedRecords} · Mẫu số toàn quốc: chưa xác định.</p>
    <div className="cla-kb-filters">
      <label>Nhóm cần rà soát<select value={filter} onChange={e=>{setFilter(e.target.value as ReviewFilter);reset();}}><option value="AMBIGUOUS">Ưu tiên: mơ hồ cùng nguồn</option><option value="ALL_GROUPS">Tất cả nhóm trùng tên</option><option value="CROSS_SOURCE">Trùng tên nhiều nguồn</option><option value="WITHIN_SOURCE">Trùng trong một nguồn</option><option value="SINGLETONS">Bản ghi đơn lẻ</option></select></label>
      <label>Nguồn<select value={source} onChange={e=>{setSource(e.target.value as ReviewSource|'ALL');reset();}}><option value="ALL">Tất cả</option>{reviewSources.map(k=><option key={k} value={k}>{labels[k]}</option>)}</select></label>
      <label>Tìm tên, mã hoặc địa chỉ<input value={query} onChange={e=>{setQuery(e.target.value);reset();}} placeholder="Nhập từ khóa"/></label>
    </div>
    <p role="status">{entries.length} mục · Trang {current+1}/{pages}</p>
    <div className="cla-kb-scroll"><table><thead><tr><th>Tên theo nguồn (đại diện)</th><th>Nguồn</th><th>Số bản ghi</th><th>Rà soát</th></tr></thead><tbody>
      {entries.slice(current*size,(current+1)*size).map(e=><tr key={e.key}><td>{e.name}{e.ambiguous?' · Mơ hồ':''}</td><td>{[...new Set(e.records.map(r=>r.source))].map(k=>labels[k]).join(' · ')}</td><td>{e.records.length}</td><td><button type="button" aria-pressed={selected===e.key} onClick={()=>setSelected(e.key)}>Đối chiếu</button></td></tr>)}
    </tbody></table></div>
    {!entries.length&&<p>Không có mục phù hợp bộ lọc.</p>}
    <button type="button" disabled={current===0} onClick={()=>{setPage(current-1);setSelected(null);}}>Trang trước</button>{' '}<button type="button" disabled={current+1>=pages} onClick={()=>{setPage(current+1);setSelected(null);}}>Trang sau</button>
    {selectedEntry&&<section className="cla-kb-audit" aria-label="Chi tiết minh chứng"><h4>{selectedEntry.name}</h4>
      <p>Giữ nguyên mọi bản ghi thuộc nhóm, kể cả khi lọc một nguồn. Đối chiếu mã, địa chỉ, phân hiệu, quyết định pháp lý và tình trạng hoạt động trước khi kết luận.</p>
      <div className="cla-kb-scroll"><table><thead><tr><th>Nguồn / vị trí</th><th>Mã / tên nguyên bản</th><th>Địa chỉ theo nguồn</th><th>Phân loại nguồn</th></tr></thead><tbody>{selectedEntry.records.map(r=>{const url=safeLink(r.sourceUrl);return <tr key={r.id}><td>{url?<a href={url} target="_blank" rel="noopener noreferrer">{labels[r.source]}</a>:labels[r.source]} · {r.sourceRow!=null?'Dòng '+r.sourceRow:r.sourcePage!=null?'Trang '+r.sourcePage:'Chưa rõ vị trí'}</td><td>{r.code??'Chưa có mã'} · {r.name}</td><td>{r.addressAsListed??'Chưa có'}</td><td>{[r.educationLevel,r.unitKind,r.parentCode,r.typeHint,r.territoryStatus].filter(Boolean).join(' · ')||'Chưa xác định'}</td></tr>;})}</tbody></table></div>
      <p role="note">Dữ liệu nguồn chỉ đọc; nhật ký kiểm duyệt tách riêng. Cần minh chứng độc lập để phê duyệt.</p>
      <NationalReviewNotes key={selectedEntry.key} entry={selectedEntry}/>
      <button type="button" onClick={()=>setSelected(null)}>Đóng chi tiết</button>
    </section>}
  </section>;
}
