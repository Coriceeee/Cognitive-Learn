import type { GpaIntegrityStatus } from "../services/academicGpaIntegrity";
type GpaStatus = "loading" | "signed-out" | "syncing" | "error" | GpaIntegrityStatus;
type Stage = { id:"profile"|"analysis"|"choice"|"action"; number:string; code:"SEED"|"LUMEN"|"ATLAS"|"ORION"; title:string; description:string; outcome:string; href:string; action:string; status:string; current:boolean; complete:boolean; secondary?:{label:string;href:string} };
const supportStep={title:"Học bổng & tài chính",href:"/haven/scholarships"};
const dataFlow=[
 {code:"01 · BẠN CUNG CẤP",title:"Học bạ và mục tiêu",detail:"Điểm số, môn lựa chọn và mục tiêu bạn đã có. Dữ liệu chưa có được để trống, không tự điền."},
 {code:"02 · CLA KIỂM TRA",title:"Tính hợp lệ của dữ liệu",detail:"Đối chiếu học kỳ, môn học và điểm số trước khi sử dụng cho phân tích."},
 {code:"03 · CLA PHÂN TÍCH",title:"Năng lực và lựa chọn",detail:"Phân tích điểm mạnh, dự báo khi đủ điều kiện và đối chiếu ngành, trường với nguồn tuyển sinh."},
 {code:"04 · BẠN QUYẾT ĐỊNH",title:"Kế hoạch và theo dõi",detail:"Bạn chọn phương án, lập kế hoạch và cập nhật tiến độ khi có thay đổi."},
];
export default function LearningCircuit({profilePath,hasProfile,gpaStatus}:{profilePath:string;hasProfile:boolean;gpaStatus:GpaStatus}) {
 const needsReview=gpaStatus==="MISMATCH"||gpaStatus==="INCOMPLETE"||gpaStatus==="LEGACY"||gpaStatus==="error";
 const active=!hasProfile||needsReview?"profile":"analysis";
 const stages:Stage[]=[
  {id:"profile",number:"01",code:"SEED",title:"Nhập học bạ",description:"Điền thông tin cơ bản, môn học và điểm bạn đang có. Chưa có điểm thì để trống.",outcome:"Hồ sơ học tập được lưu và kiểm tra.",href:profilePath,action:hasProfile?"Mở hồ sơ":"Bắt đầu nhập",status:!hasProfile?"BẮT ĐẦU TỪ ĐÂY":needsReview?"CẦN ĐỐI CHIẾU":"ĐÃ LƯU HỒ SƠ",current:active==="profile",complete:hasProfile&&!needsReview},
  {id:"analysis",number:"02",code:"LUMEN",title:"Hiểu năng lực",description:"Xem điểm mạnh, khoảng cần cải thiện và dự báo khi dữ liệu đáp ứng điều kiện.",outcome:"Bản phân tích có giải thích và giới hạn.",href:"/lumen",action:"Xem phân tích",status:active==="analysis"?"BƯỚC TIẾP THEO":"SAU KHI CÓ HỒ SƠ",current:active==="analysis",complete:false},
  {id:"choice",number:"03",code:"ATLAS",title:"Chọn ngành và trường",description:"So sánh tổ hợp, phương thức và thông tin tuyển sinh theo năm, có nguồn đối chiếu.",outcome:"Danh sách lựa chọn để bạn cân nhắc.",href:"/atlas",action:"Khám phá lựa chọn",status:"SAU KHI PHÂN TÍCH",current:false,complete:false},
  {id:"action",number:"04",code:"ORION",title:"Lập kế hoạch và theo dõi",description:"Chọn mục tiêu, chia việc theo tuần và ghi nhận tiến độ học tập.",outcome:"Kế hoạch có thể điều chỉnh theo tiến độ thực tế.",href:"/orion",action:"Lập kế hoạch",status:"KHI ĐÃ CÓ MỤC TIÊU",current:false,complete:false,secondary:{label:"Ghi nhận tiến độ",href:"/pulse/checkin"}},
 ];
 return <section id="cla-student-journey" className="cla-student-path" aria-labelledby="cla-student-path-title">
  <header className="cla-student-path__header"><div><span className="cla-student-path__eyebrow">HÀNH TRÌNH TƯ VẤN · 4 BƯỚC</span><h2 id="cla-student-path-title">Bạn chỉ cần đi theo từng bước này</h2><p>Mỗi bước có đầu vào, kết quả và nút thực hiện rõ ràng. Không cần ghi nhớ tên các phân hệ.</p></div><span className="cla-student-path__count"><strong>04</strong><small>BƯỚC</small></span></header>
  <div className="cla-student-route-grid" role="list" aria-label="Bốn bước sử dụng Cognitive Learn AI">
   {stages.map(stage=><article className={`cla-student-route-card${stage.current?" is-current":""}${stage.complete?" is-complete":""}`} key={stage.id} data-stage={stage.id} role="listitem">
    <div className="cla-student-route-meta"><span className="cla-student-route-number">{stage.number}</span><span className="cla-student-route-status">{stage.status}</span></div>
    <span className="cla-student-route-code">{stage.code}</span><h3>{stage.title}</h3><p className="cla-student-route-description">{stage.description}</p>
    <div className="cla-student-route-outcome"><small>BẠN NHẬN ĐƯỢC</small><p>{stage.outcome}</p></div>
    <a className="cla-student-route-primary" href={stage.href} aria-current={stage.current?"step":undefined}>{stage.action}<span aria-hidden="true">↗</span></a>
    {stage.secondary&&<a className="cla-student-route-secondary" href={stage.secondary.href}>{stage.secondary.label}<span aria-hidden="true">↗</span></a>}
   </article>)}
  </div>
  <section className="cla-student-return-hint" aria-label="Khi nào nên quay lại CLA"><strong>Khi nào bạn nên quay lại?</strong><p>Khi có điểm mới, sau một tuần học để ghi nhận tiến độ, hoặc khi muốn xem lại ngành và trường đang cân nhắc. Không cần đăng nhập mỗi ngày cho đủ lượt.</p></section>
  <details className="cla-student-dataflow-details"><summary><span className="cla-student-dataflow-summary-mark" aria-hidden="true">i</span><span><strong>CLA xử lý dữ liệu như thế nào?</strong><small>Xem đầu vào, bước kiểm tra và cách hình thành kết quả</small></span></summary>
   <div className="cla-student-dataflow-content"><div className="cla-student-dataflow-grid">{dataFlow.map(item=><article key={item.code}><span>{item.code}</span><strong>{item.title}</strong><p>{item.detail}</p></article>)}</div><p className="cla-student-dataflow-note">Gemini hỗ trợ giải thích và hỏi đáp; không tự tạo điểm số hoặc điều kiện tuyển sinh. Dự báo chỉ hiển thị khi dữ liệu đáp ứng điều kiện. Bạn luôn là người quyết định cuối cùng.</p></div>
  </details>
  <footer className="cla-student-path__footer"><p>Cần tìm hiểu thêm hoặc mở công cụ bổ trợ?</p><nav aria-label="Liên kết bổ trợ"><a href="/student/guide">Cách sử dụng chi tiết ↗</a><a href="/student/modules">Tất cả chức năng ↗</a><a href="/student/consent">Quyền dữ liệu ↗</a><a href="/student/companion">Đồng hành học tập ↗</a><a href={supportStep.href}>{supportStep.title} (tùy chọn) ↗</a></nav></footer>
 </section>;
}
