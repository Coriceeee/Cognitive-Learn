import {useState} from 'react';
import {auth} from '../../../lib/firebase';
import {navigateTo} from '../../../lib/clientNavigation';
import {stageAdmissionGoal,clearAdmissionGoal} from '../../../lib/admissionGoalHandoff';
import {studentDecisionLedger,pinDecisionHandoff,clearDecisionHandoff} from '../../../lib/studentDecisionSnapshot';
import {buildSourceGoal,buildSourceHistory} from '../../../lib/atlasSourceGoal';
export default function AtlasSourceGoalBridge({recordKey,uid,ready}:{recordKey:string;uid:string|null;ready:boolean}){
 const [notice,setNotice]=useState('');
 const candidate=buildSourceGoal(recordKey),history=buildSourceHistory(recordKey);
 function transfer(){
  setNotice('');
  if(!candidate||!ready||!uid||auth.currentUser?.uid!==uid){setNotice('Chưa xác minh được tài khoản và hồ sơ học tập. Hãy đồng bộ trước khi chuyển.');return;}
  if(!window.confirm('Chuyển lựa chọn ngành và cơ sở sang PRONOIA? Năm trên nguồn chỉ là năm tham khảo; không chuyển điểm chuẩn thành mục tiêu, không đăng ký xét tuyển.'))return;
  if(auth.currentUser?.uid!==uid)return;
  clearAdmissionGoal();clearDecisionHandoff('goal');
  if(!stageAdmissionGoal(uid,candidate.goal)){setNotice('Không thể chuyển mục tiêu hợp lệ.');return;}
  studentDecisionLedger.observe(uid,'sources',candidate.sourceRevision);
  studentDecisionLedger.observe(uid,'goal',JSON.stringify(candidate.goal));
  if(!pinDecisionHandoff(uid,'goal')){clearAdmissionGoal();clearDecisionHandoff('goal');setNotice('Hồ sơ hoặc học bạ chưa được xác nhận. Hãy đồng bộ và thử lại.');return;}
  navigateTo('/pronoia/inputs');
  if(window.location.pathname!=='/pronoia/inputs'){clearAdmissionGoal();clearDecisionHandoff('goal');setNotice('Chưa chuyển trang; mục tiêu chưa được áp dụng.');}
 }
 return <section className="cla-major-card" aria-label="Từ minh chứng tuyển sinh đến mục tiêu học tập">
 <h4>Từ nguồn tuyển sinh đến kế hoạch học tập</h4>
 <details><summary>Đối chiếu lịch sử cùng trường, cơ sở và mã ngành (2024–2026)</summary>
 <p>Chỉ hiển thị bản ghi cùng định danh. Các phương thức hoặc thang điểm khác nhau không tạo thành chuỗi điểm có thể so sánh trực tiếp. Không nội suy năm thiếu.</p>
 {history.map(y=><div key={y.year}><strong>{y.year}</strong>{y.records.length?<ul>{y.records.map(r=><li key={r.key}>{r.label}: {r.cutoff.toFixed(2)}{r.scale===null?' (chưa xác định thang điểm)':'/'+r.scale} · <a href={r.source} target="_blank" rel="noopener noreferrer">Nguồn công bố</a><br/><small>{r.note}</small></li>)}</ul>:<p>Chưa có bản ghi chuẩn hóa trong kho.</p>}</div>)}
 </details>
 <p>Chuyển ngành bạn tự chọn sang PRONOIA để đặt điểm mục tiêu, thời gian và mô phỏng kế hoạch. Điểm đối chiếu và chênh lệch không được chuyển tự động. PRONOIA sẽ hỏi lại trước khi áp dụng.</p>
 {candidate?<><p><strong>{candidate.goal.majorName}</strong> · {candidate.goal.universityName} · {candidate.goal.majorCode} · nguồn năm {candidate.referenceYear} · <a href={candidate.source} target="_blank" rel="noopener noreferrer">{candidate.label}</a></p>
 <button type="button" className="cla-study-jump" disabled={!ready||!uid} onClick={transfer}>Chuyển lựa chọn sang PRONOIA</button>{!ready&&<p>Đăng nhập và chờ xác nhận học bạ trước khi chuyển.</p>}</>:<p>Không thể chuyển chính xác định danh vào trường mục tiêu hiện tại. <a href="/atlas/subjects#atlas-nguyen-vong-nhap">Dùng sổ tay nguyện vọng để chọn thủ công.</a></p>}
 {notice&&<p role="status">{notice}</p>}
 </section>;
}
