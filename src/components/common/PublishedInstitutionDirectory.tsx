import {useEffect,useRef,useState} from 'react';
import {onAuthStateChanged} from 'firebase/auth';
import {auth} from '../../lib/firebase';
import {loadCataloguePage,type CataloguePage} from '../../lib/nationalCatalogueRepository';
export default function PublishedInstitutionDirectory({onChoose,disabled}:{onChoose:(name:string)=>void;disabled:boolean}){
 const [input,setInput]=useState(''),[active,setActive]=useState(''),[data,setData]=useState<CataloguePage|null>(null),[message,setMessage]=useState('Chưa tải danh mục công bố.'),[busy,setBusy]=useState(false);
 const epoch=useRef(0),mounted=useRef(false),lock=useRef(false);
 useEffect(()=>{mounted.current=true;const stop=onAuthStateChanged(auth,()=>{epoch.current++;setData(null);setActive('');setBusy(false);setMessage('Chọn tải danh mục để kiểm tra phiên bản từ máy chủ.');});return()=>{mounted.current=false;epoch.current++;stop();};},[]);
 async function run(next:boolean){
  if(lock.current)return;lock.current=true;setBusy(true);const token=++epoch.current;const search=next?active:input.trim();if(!next)setData(null);
  try{const r=await loadCataloguePage(search,next?data?.cursor??null:null,next?data?.releaseId??null:null);if(mounted.current&&epoch.current===token){setData(r);setActive(search);setMessage(r?'Đã xác nhận bản công bố từ máy chủ.':'Chưa có danh mục được công bố. Vẫn có thể dùng các nguồn tra cứu hiện tại.');}}
  catch{if(mounted.current&&epoch.current===token){setData(null);setMessage('Chưa truy cập được danh mục công bố. Hãy tải lại hoặc dùng danh mục nguồn bên dưới.');}}
  finally{lock.current=false;if(mounted.current&&epoch.current===token)setBusy(false);}
 }
 return <section className="cla-source-coverage" aria-label="Danh mục định danh đã công bố">
 <h3>Danh mục cơ sở đã rà soát định danh</h3><p>Chỉ hiển thị bản công bố dùng chung từ máy chủ. Định danh không xác nhận ngành, chỉ tiêu, điều kiện hoặc khả năng trúng tuyển.</p>
 <label>Tìm theo đầu tên<input type="search" value={input} maxLength={120} placeholder="Ví dụ: trường đại học..." onChange={e=>setInput(e.target.value)}/></label>
 <button type="button" disabled={busy||disabled} onClick={()=>void run(false)}>{busy?'Đang tải…':'Tải / tìm danh mục công bố'}</button>
 <p role="status">{message}</p>
 {data&&<><p>{data.count} mục trong phiên bản · Rà soát đến {data.reviewedAsOf} · Không phải mẫu số toàn quốc.</p><ul>{data.rows.map(r=><li key={r.id}><strong>{r.name}</strong><p>{r.kind==='CAMPUS'?'Phân hiệu/cơ sở':r.kind==='VOCATIONAL_CENTER'?'Trung tâm GDNN':'Đơn vị đào tạo'} · Rà soát định danh {r.reviewedAsOf}</p>{r.evidence.map((e,i)=><p key={i}><a href={e.url} target="_blank" rel="noopener noreferrer">{e.title}</a> · {e.reviewedOn}</p>)}<button type="button" disabled={disabled||r.name.length>120} onClick={()=>onChoose(r.name)}>Chọn để tìm minh chứng tuyển sinh</button></li>)}</ul>{!data.rows.length&&<p>Không có kết quả theo đầu tên đã nhập.</p>}<button type="button" disabled={busy||disabled||!data.hasMore} onClick={()=>void run(true)}>Trang sau</button></>}
 </section>;
}
