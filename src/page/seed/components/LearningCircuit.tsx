import type { GpaIntegrityStatus } from "../services/academicGpaIntegrity";
import seedLogo from "../../../assets/modules/seed-profile.png";
import lumenLogo from "../../../assets/modules/lumen-intelligence.png";
import atlasLogo from "../../../assets/modules/atlas-admission.png";
import orionLogo from "../../../assets/modules/orion-strategy.png";
import pulseLogo from "../../../assets/modules/pulse-monitor.png";
import havenLogo from "../../../assets/modules/haven-support.png";

type GpaStatus = "loading" | "signed-out" | "syncing" | "error" | GpaIntegrityStatus;
type JourneyStage = {
  id: "profile" | "analysis" | "choice" | "action";
  number: string; code: "SEED" | "LUMEN" | "ATLAS" | "ORION"; brand: string;
  title: string; description: string; outcome: string; href: string; action: string;
  icon: string; status: string; current: boolean; complete: boolean;
  secondaryActions?: Array<{ label: string; href: string; icon?: string }>;
};
const supportStep = {
  code: "HAVEN", brand: "Hành trang thế giới", title: "Học bổng & tài chính",
  description: "Chỉ mở khi bạn muốn tìm cơ hội học bổng hoặc cân nhắc chi phí.",
  href: "/haven/scholarships", action: "Khám phá cơ hội", icon: havenLogo,
};

export default function LearningCircuit({ profilePath, hasProfile, gpaStatus }: {
  profilePath: string; hasProfile: boolean; gpaStatus: GpaStatus;
}) {
  const needsTranscriptReview = gpaStatus === "MISMATCH" || gpaStatus === "INCOMPLETE"
    || gpaStatus === "LEGACY" || gpaStatus === "error";
  const nextAction = !hasProfile
    ? { code: "seed", eyebrow: "BẮT ĐẦU TẠI ĐÂY", title: "Tạo hồ sơ học tập của bạn",
        description: "Nhập thông tin cơ bản, chọn môn học và thêm điểm đang có. Không cần đủ tất cả học kỳ mới bắt đầu.",
        action: "Tạo hồ sơ", href: profilePath }
    : gpaStatus === "MISMATCH"
      ? { code: "review", eyebrow: "CẦN KIỂM TRA DỮ LIỆU", title: "Đối chiếu lại bảng điểm",
          description: "GPA trong hồ sơ chưa khớp với bảng điểm đã lưu. Hãy kiểm tra dữ liệu trước khi sử dụng kết quả tư vấn.",
          action: "Mở bảng điểm", href: "/student/transcript" }
      : needsTranscriptReview
        ? { code: "review", eyebrow: "KIỂM TRA HỒ SƠ", title: "Kiểm tra thông tin học bạ",
            description: "Một số dữ liệu chưa được đối chiếu đầy đủ. Hãy xem lại bảng điểm; phần chưa có điểm có thể để trống.",
            action: "Kiểm tra bảng điểm", href: "/student/transcript" }
        : { code: "lumen", eyebrow: "BƯỚC 02 · BẠN ĐÃ CÓ HỒ SƠ",
            title: "Hiểu rõ năng lực trước khi chọn ngành",
            description: "Xem điểm mạnh, khoảng cần cải thiện và dự báo khi dữ liệu đáp ứng điều kiện.",
            action: "Xem phân tích", href: "/lumen" };

  const activeStage = !hasProfile || needsTranscriptReview ? "profile" : "analysis";
  const stages: JourneyStage[] = [
    { id:"profile", number:"01", code:"SEED", brand:"Bản sắc học tập",
      title:"Nhập hồ sơ & học bạ", description:"Điểm bạn đang có, môn lựa chọn và mục tiêu. Chưa có điểm thì để trống.",
      outcome:"Một hồ sơ học tập thống nhất.", href:profilePath,
      action:hasProfile ? "Cập nhật hồ sơ" : "Tạo hồ sơ", icon:seedLogo,
      status:!hasProfile ? "BẮT ĐẦU TẠI ĐÂY" : needsTranscriptReview ? "CẦN ĐỐI CHIẾU" : "ĐÃ CÓ HỒ SƠ",
      current:activeStage==="profile", complete:hasProfile && !needsTranscriptReview },
    { id:"analysis", number:"02", code:"LUMEN", brand:"Dấu vân tay trí tuệ",
      title:"Hiểu năng lực hiện tại", description:"Xem điểm mạnh, khoảng trống và dự báo khi dữ liệu đáp ứng điều kiện.",
      outcome:"Phân tích có giải thích và giới hạn.", href:"/lumen",
      action:"Xem phân tích", icon:lumenLogo,
      status:activeStage==="analysis" ? "BƯỚC TIẾP THEO" : "SAU KHI CÓ HỒ SƠ",
      current:activeStage==="analysis", complete:false },
    { id:"choice", number:"03", code:"ATLAS", brand:"Bản đồ tương lai",
      title:"So sánh ngành & trường", description:"Đối chiếu tổ hợp, phương thức và dữ liệu tuyển sinh theo năm, có nguồn.",
      outcome:"Cơ sở để so sánh lựa chọn và nguyện vọng.", href:"/atlas",
      action:"Khám phá lựa chọn", icon:atlasLogo, status:"KHI BẠN SẴN SÀNG", current:false, complete:false },
    { id:"action", number:"04", code:"ORION", brand:"Kiến trúc tương lai",
      title:"Lập kế hoạch & theo dõi", description:"Chọn chiến lược, thực hiện theo tuần và xem lại tiến độ.",
      outcome:"Kế hoạch → thực hiện → check-in → đánh giá lại.", href:"/orion",
      action:"Lập kế hoạch", icon:orionLogo, status:"QUAY LẠI THEO DÕI", current:false, complete:false,
      secondaryActions:[{label:"Ghi nhận tiến độ",href:"/pulse/checkin",icon:pulseLogo}] },
  ];
  const dataFlow = [
    {code:"01 · BẠN CUNG CẤP",title:"Học bạ và mục tiêu",detail:"Điểm số, môn lựa chọn, mục tiêu và thông tin học tập bạn đã có."},
    {code:"02 · CLA PHÂN TÍCH",title:"Năng lực và dự báo",detail:"LUMEN tổng hợp các tín hiệu; dự báo chỉ xuất hiện khi dữ liệu đáp ứng điều kiện."},
    {code:"03 · CLA ĐỐI CHIẾU",title:"Ngành, trường và tuyển sinh",detail:"ATLAS so sánh tổ hợp, phương thức và nguồn tuyển sinh theo năm."},
    {code:"04 · BẠN HÀNH ĐỘNG",title:"Kế hoạch và đánh giá lại",detail:"ORION hỗ trợ lập kế hoạch; PULSE · Đường cong tiến hóa ghi nhận check-in và tiến độ."},
  ];

  return (
    <section id="cla-student-journey" className="cla-student-path" aria-labelledby="cla-student-path-title">
      <header className="cla-student-path__header">
        <div>
          <span className="cla-student-path__eyebrow">HÀNH TRÌNH CỦA BẠN · BỐN CHẶNG SỬ DỤNG CLA</span>
          <h2 id="cla-student-path-title">Từ học bạ đến nguyện vọng, từng bước một</h2>
          <p>Bạn không cần nhớ tên các phân hệ. Chọn bước đang cần; CLA sẽ nói rõ bạn cần làm gì và nhận được gì.</p>
        </div>
        <span className="cla-student-path__count"><strong>04</strong><small>CHẶNG</small></span>
      </header>
      <section className="cla-journey-next" data-state={nextAction.code}
        role={gpaStatus==="MISMATCH" ? "alert" : "status"} aria-live="polite">
        <div className="cla-journey-next__copy">
          <span>{nextAction.eyebrow}</span><h3>{nextAction.title}</h3><p>{nextAction.description}</p>
        </div>
        <a href={nextAction.href} className="cla-journey-next__action">{nextAction.action}<span aria-hidden="true">↗</span></a>
      </section>
      <div className="cla-student-route-grid" aria-label="Bốn chặng sử dụng Cognitive Learn AI">
        {stages.map(stage => (
          <article className={`cla-student-route-card${stage.current ? " is-current" : ""}${stage.complete ? " is-complete" : ""}`}
            key={stage.id} data-module={stage.code.toLowerCase()}>
            <a className="cla-student-route-main" href={stage.href} aria-current={stage.current ? "step" : undefined}>
              <div className="cla-student-route-meta">
                <span className="cla-student-route-number">{stage.number}</span>
                <span className="cla-student-route-status">{stage.status}</span>
              </div>
              <div className="cla-student-route-icon"><img src={stage.icon} alt="" aria-hidden="true" /></div>
              <span className="cla-student-route-code">{stage.id==="action" ? "ORION + PULSE · HÀNH ĐỘNG" : `${stage.code} · ${stage.brand}`}</span>
              <h3>{stage.title}</h3>
              <p className="cla-student-route-description">{stage.description}</p>
              <span className="cla-student-route-outcome">{stage.outcome}</span>
              <span className="cla-student-route-primary">{stage.action}<span aria-hidden="true">↗</span></span>
            </a>
            {stage.secondaryActions?.map(action => (
              <a className="cla-student-route-secondary" href={action.href} key={action.href}>
                {action.icon && <img src={action.icon} alt="" aria-hidden="true" />}
                {action.label}<span aria-hidden="true">↗</span>
              </a>
            ))}
          </article>
        ))}
      </div>
      <details className="cla-student-dataflow-details">
        <summary>
          <span className="cla-student-dataflow-summary-mark" aria-hidden="true">i</span>
          <span><strong>CLA hoạt động như thế nào?</strong><small>Xem dữ liệu đi qua các bước và cách tạo ra kết quả</small></span>
        </summary>
        <div className="cla-student-dataflow-content">
          <div className="cla-student-dataflow-grid">
            {dataFlow.map(item => <article key={item.code}><span>{item.code}</span><strong>{item.title}</strong><p>{item.detail}</p></article>)}
          </div>
          <p className="cla-student-dataflow-note">
            Trợ lý Gemini giúp giải thích và hỏi đáp; không tự tạo điểm số, xác suất hay điều kiện tuyển sinh.
            Kết quả phụ thuộc dữ liệu và nguồn hiện có. Bạn luôn là người quyết định lựa chọn cuối cùng.
          </p>
        </div>
      </details>
      <section className="cla-student-return-loop" aria-labelledby="cla-student-return-title">
        <div className="cla-student-return-copy">
          <span>ĐỂ CLA TIẾP TỤC HỮU ÍCH</span><h3 id="cla-student-return-title">Khi nào bạn nên quay lại?</h3>
          <p>Không cần vào web mỗi ngày cho đủ lượt. Hãy quay lại khi có dữ liệu hoặc quyết định mới.</p>
        </div>
        <div className="cla-student-return-actions">
          <a href={profilePath}><span>01 · KHI CÓ ĐIỂM MỚI</span><strong>Cập nhật học bạ</strong><small>Để phân tích dựa trên kết quả mới</small></a>
          <a href="/pulse/checkin"><span>02 · SAU MỖI TUẦN HỌC</span><strong>Ghi nhận tiến độ</strong><small>So sánh kế hoạch với việc đã làm</small></a>
          <a href="/atlas"><span>03 · KHI ĐỔI MỤC TIÊU</span><strong>Xem lại lựa chọn</strong><small>Đối chiếu lại ngành và trường</small></a>
        </div>
      </section>
      <aside className="cla-student-support-strip">
        <div className="cla-student-support-mark"><img src={supportStep.icon} alt="" aria-hidden="true" /></div>
        <div><span className="cla-student-support-label">KHÔNG BẮT BUỘC · KHI CẦN</span><strong>{supportStep.title}</strong><p>{supportStep.description}</p></div>
        <a href={supportStep.href}>{supportStep.action}<span aria-hidden="true">↗</span></a>
      </aside>
      <footer className="cla-student-path__footer">
        <p>Chưa biết bắt đầu từ đâu? Xem hướng dẫn ngắn hoặc tìm một chức năng cụ thể.</p>
        <nav aria-label="Trợ giúp và tìm chức năng">
          <a href="/student/guide">Xem hướng dẫn sử dụng ↗</a><a href="/student/modules">Tìm một chức năng khác ↗</a>
        </nav>
      </footer>
    </section>
  );
}
