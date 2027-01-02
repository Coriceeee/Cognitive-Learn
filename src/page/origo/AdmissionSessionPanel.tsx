import { useState } from 'react';
import { useAdmissionSession } from '../seed/hooks/AdmissionSessionProvider';
import { ADMISSION_SESSION_YEAR, SHARED_ADMISSION_FIELDS, createAdmissionSession } from '../../lib/admissionSessionState';
import type { AdmissionSessionInputs, SharedAdmissionField } from '../../lib/admissionSessionState';
const labels: Record<SharedAdmissionField,string> = {graduationYear:'Năm tốt nghiệp THPT',examYear:'Năm thi tốt nghiệp THPT',vsatYear:'Năm thi V-SAT'};
export default function AdmissionSessionPanel(){
  const session=useAdmissionSession();
  return session ? <AdmissionSessionEditor key={session.sessionKey} session={session}/> : null;
}
function AdmissionSessionEditor({session}:{session:NonNullable<ReturnType<typeof useAdmissionSession>>}){
  const [inputs,setInputs]=useState<AdmissionSessionInputs>(()=>({...session.record?.values}));
  const [notice,setNotice]=useState('');
  const valid=createAdmissionSession(inputs,ADMISSION_SESSION_YEAR);
  return <section className="cla-origo-note" aria-labelledby="origo-admission-session-title">
    <h2 id="origo-admission-session-title">Thông tin tuyển sinh tự khai {ADMISSION_SESSION_YEAR}</h2>
    <p>Nhập năm đã có hoặc năm dự kiến. Chỉ giữ trong phiên đăng nhập trên trang web này; tải lại trang sẽ mất. Không xác nhận bạn đã thi hay tốt nghiệp. Thứ tự nguyện vọng nhập riêng theo trường/ngành tại ATLAS.</p>
    <div className="cla-explorer-filters">{SHARED_ADMISSION_FIELDS.map(field=><label key={field}>{labels[field]}
      <input inputMode="numeric" maxLength={4} value={inputs[field]??''} placeholder="Ví dụ: 2027"
        onChange={event=>{setInputs(previous=>({...previous,[field]:event.target.value}));setNotice('');}}/>
    </label>)}</div>
    <button type="button" disabled={!valid} onClick={()=>setNotice(session.save(inputs)?'Đã xác nhận để sử dụng trong phiên này.':'Không thể xác nhận; kiểm tra phiên đăng nhập.')}>Xác nhận cho phiên hiện tại</button>
    <button type="button" onClick={()=>{if(session.clear()){setInputs({});setNotice('Đã xóa thông tin tự khai trong phiên.');}}}>Xóa thông tin phiên</button>
    <p role="status">{notice || (session.record?'Có thông tin đã xác nhận trong phiên.':'Chưa có thông tin đã xác nhận trong phiên.')}</p>
    <a href="/atlas/vietnam#atlas-eligibility-check">Mở bảng đối chiếu ATLAS ↗</a>
  </section>;
}
