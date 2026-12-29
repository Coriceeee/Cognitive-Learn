import {useEffect,useRef,useState} from 'react';
import {onAuthStateChanged} from 'firebase/auth';
import {auth} from '../../lib/firebase';
import {appendIdentityReview,loadIdentityReview,type IdentityReviewEvent} from '../../lib/nationalReviewRepository';
import type {ReviewEntry} from '../../lib/nationalIdentityReview';
import type {IdentityReviewDecision} from '../../lib/nationalReviewContract';
const labels:Record<IdentityReviewDecision,string>={NEEDS_MORE_EVIDENCE:'Cần bổ sung minh chứng',CONFLICT_FOUND:'Phát hiện mâu thuẫn',EVIDENCE_COLLECTED:'Đã thu thập minh chứng (chưa phê duyệt)'};
export default function NationalReviewNotes({entry}:{entry:ReviewEntry}){
 const [uid,setUid]=useState(''),[events,setEvents]=useState<IdentityReviewEvent[]>([]),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('Đang kiểm tra quyền máy chủ…');
 const [decision,setDecision]=useState<IdentityReviewDecision>('NEEDS_MORE_EVIDENCE'),[evidenceUrl,setEvidenceUrl]=useState(''),[note,setNote]=useState('');
 const [refresh,setRefresh]=useState(0);
 const mounted=useRef(false),inFlight=useRef(false),epoch=useRef(0);
 useEffect(()=>{mounted.current=true;const stop=onAuthStateChanged(auth,u=>{epoch.current++;setUid(u?.uid??'');setEvents([]);setReady(false);setEvidenceUrl('');setNote('');setDecision('NEEDS_MORE_EVIDENCE');setMessage(u?'Đang kiểm tra quyền máy chủ…':'Cần đăng nhập Admin.');setRefresh(x=>x+1);});return()=>{mounted.current=false;epoch.current++;stop();};},[]);
 useEffect(()=>{let active=true;setReady(false);if(!uid)return;setMessage('Đang tải nhật ký từ máy chủ…');loadIdentityReview(entry,uid).then(data=>{if(active&&auth.currentUser?.uid===uid){setEvents(data);setReady(true);setMessage('Đã tải nhật ký từ máy chủ.');}}).catch(()=>{if(active){setEvents([]);setMessage('Không tải được nhật ký. Cần quyền Admin, kết nối và Rules National Review đã nghiệm thu; chưa cho phép lưu.');}});return()=>{active=false;};},[entry,uid,refresh]);
 async function save(){
  if(!ready||!uid||busy||inFlight.current)return;
  inFlight.current=true;setBusy(true);const current=epoch.current;
  try{await appendIdentityReview(entry,uid,{decision,evidenceUrl,note});if(mounted.current&&epoch.current===current){setEvidenceUrl('');setNote('');setRefresh(x=>x+1);}}
  catch(e){if(mounted.current&&epoch.current===current){setReady(false);setMessage((e instanceof Error?e.message:'Không xác nhận được lưu.')+' · Tải lại trước khi thử tiếp.');}}
  finally{inFlight.current=false;if(mounted.current)setBusy(false);}
 }
 return <section className="cla-kb-audit" aria-label="Nhật ký thu thập minh chứng">
  <h4>Nhật ký kiểm duyệt Admin</h4><p>Chỉ ghi nhận quá trình thu thập minh chứng công khai. Không phê duyệt pháp nhân, không hợp nhất hoặc công bố dữ liệu. Không nhập thông tin học sinh, dữ liệu cá nhân hoặc bí mật.</p>
  <p role="status">{message}</p><button type="button" disabled={busy||!uid} onClick={()=>setRefresh(x=>x+1)}>Tải lại nhật ký</button>
  <div className="cla-kb-filters"><label>Trạng thái<select disabled={!ready||busy} value={decision} onChange={e=>setDecision(e.target.value as IdentityReviewDecision)}>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
  <label>URL minh chứng công khai<input disabled={!ready||busy} type="url" value={evidenceUrl} maxLength={1000} onChange={e=>setEvidenceUrl(e.target.value)}/></label></div>
  <label>Ghi chú<textarea disabled={!ready||busy} rows={3} maxLength={1000} value={note} onChange={e=>setNote(e.target.value)}/></label>
  <p><button type="button" disabled={!ready||busy||!evidenceUrl.trim()||note.trim().length<10} onClick={()=>void save()}>{busy?'Đang lưu…':'Lưu ghi chú minh chứng'}</button></p>
  {events.length>0&&<div className="cla-kb-scroll"><table><thead><tr><th>Thời gian</th><th>Trạng thái</th><th>Minh chứng</th><th>Ghi chú</th></tr></thead><tbody>{events.map(e=><tr key={e.id}><td>{e.createdAt}</td><td>{labels[e.decision as IdentityReviewDecision]??'Không xác định'}</td><td>{e.evidenceUrl}</td><td>{e.note}</td></tr>)}</tbody></table></div>}
  {ready&&!events.length&&<p>Chưa có ghi chú cho phiên bản nhóm nguồn này.</p>}
  <p>Hiển thị tối đa 20 ghi chú gần nhất; không chỉnh sửa hoặc xóa từ giao diện.</p>
 </section>;
}
