import type { GpaIntegrityStatus } from "../services/academicGpaIntegrity";
import seedLogo from "../../../assets/modules/seed-profile.png";
import lumenLogo from "../../../assets/modules/lumen-intelligence.png";
import atlasLogo from "../../../assets/modules/atlas-admission.png";
import orionLogo from "../../../assets/modules/orion-strategy.png";
import pulseLogo from "../../../assets/modules/pulse-monitor.png";
import havenLogo from "../../../assets/modules/haven-support.png";

type GpaStatus = "loading" | "signed-out" | "syncing" | "error" | GpaIntegrityStatus;
type Step = { code: string; brand: string; title: string; description: string; href: string; action: string; icon: string; };

const primarySteps: Step[] = [
  { code: "SEED", brand: "Bản sắc học tập", title: "Nhập hồ sơ và học bạ", description: "Thêm thông tin, môn lựa chọn, mục tiêu và điểm các học kỳ bạn đang có. Phần chưa có điểm có thể để trống.", href: "/student/profile", action: "Mở hồ sơ", icon: seedLogo },
  { code: "LUMEN", brand: "Dấu vân tay trí tuệ", title: "Phân tích năng lực và dự báo", description: "Xem các chỉ số, điểm mạnh, điểm cần cải thiện và dự báo khi dữ liệu đáp ứng điều kiện.", href: "/lumen", action: "Mở phân tích", icon: lumenLogo },
  { code: "ATLAS", brand: "Bản đồ tương lai", title: "Tìm ngành và trường phù hợp", description: "Khám phá ngành, trường, tổ hợp và phương thức xét tuyển theo nguồn dữ liệu hiện có.", href: "/atlas", action: "Tìm ngành, trường", icon: atlasLogo },
  { code: "ORION", brand: "Kiến trúc tương lai", title: "Lập kế hoạch đạt nguyện vọng", description: "Đặt mục tiêu điểm, xem các kịch bản và xác định việc cần ưu tiên theo tuần.", href: "/orion", action: "Lập kế hoạch", icon: orionLogo },
  { code: "PULSE", brand: "Đường cong tiến hóa", title: "Theo dõi tiến độ học tập", description: "Ghi nhận check-in và xem tiến độ dựa trên dữ liệu bạn đã cập nhật.", href: "/pulse", action: "Theo dõi tiến độ", icon: pulseLogo },
];

const supportStep: Step = {
  code: "HAVEN", brand: "Hành trang thế giới", title: "Học bổng & tài chính",
  description: "Tìm hiểu cơ hội học bổng, điều kiện và chi phí khi bạn cần chuẩn bị thêm cho lựa chọn của mình.",
  href: "/haven/scholarships", action: "Tìm hiểu học bổng", icon: havenLogo,
};

type JourneyStage = {
  id: "profile" | "analysis" | "choice" | "action";
  number: string; code: string; title: string; description: string; outcome: string;
  href: string; action: string; icon: string; status: string; current: boolean;
  secondaryActions?: Array<{ label: string; href: string; icon?: string }>;
};

export default function LearningCircuit({ profilePath, hasProfile, gpaStatus }: {
  profilePath: string; hasProfile: boolean; gpaStatus: GpaStatus;
}) {
  const needsTranscriptReview = gpaStatus === "MISMATCH" || gpaStatus === "INCOMPLETE"
    || gpaStatus === "LEGACY" || gpaStatus === "error";

  const nextAction = !hasProfile
    ? { code: "seed", eyebrow: "BẮT ĐẦU TẠI ĐÂY", title: "Tạo hồ sơ học tập của bạn",
        description: "Nhập thông tin, chọn môn học và thêm điểm học bạ đang có. Không cần đủ tất cả học kỳ mới bắt đầu.",
        action: "Tạo hồ sơ", href: profilePath }
    : gpaStatus === "MISMATCH"
      ? { code: "review", eyebrow: "CẦN KIỂM TRA DỮ LIỆU", title: "Đối chiếu lại bảng điểm",
          description: "GPA trong hồ sơ chưa khớp với bảng điểm đã lưu. Hãy kiểm tra dữ liệu trước khi sử dụng kết quả tư vấn.",
          action: "Mở bảng điểm", href: "/student/transcript" }
      : needsTranscriptReview
        ? { code: "review", eyebrow: "KIỂM TRA HỒ SƠ", title: "Kiểm tra thông tin học bạ",
            description: "Một số dữ liệu chưa được đối chiếu đầy đủ. Mở bảng điểm để xem lại thông tin đã lưu; phần chưa có điểm có thể để trống.",
            action: "Kiểm tra bảng điểm", href: "/student/transcript" }
        : { code: "lumen", eyebrow: "BƯỚC TIẾP THEO CỦA BẠN",
            title: "Hiểu rõ năng lực trước khi chọn ngành",
            description: "Mở LUMEN để xem điểm mạnh, khoảng cần cải thiện và dự báo khi dữ liệu đáp ứng điều kiện.",
            action: "Xem phân tích", href: "/lumen" };

  const activeStage = !hasProfile || needsTranscriptReview ? "profile" : "analysis";
  const stages: JourneyStage[] = [
    {
      id: "profile", number: "01", code: "SEED · HỒ SƠ",
      title: "Bắt đầu từ học bạ của bạn",
      description: "Nhập thông tin học tập, môn lựa chọn và những điểm số bạn đang có. Phần chưa có điểm cứ để trống.",
      outcome: "Một hồ sơ học tập thống nhất để các bước sau sử dụng.",
      href: profilePath, action: hasProfile ? "Cập nhật hồ sơ" : "Tạo hồ sơ",
      icon: primarySteps[0].icon,
      status: !hasProfile ? "BẮT ĐẦU TẠI ĐÂY" : needsTranscriptReview ? "CẦN ĐỐI CHIẾU" : "ĐÃ CÓ HỒ SƠ",
      current: activeStage === "profile",
    },
    {
      id: "analysis", number: "02", code: "LUMEN · PHÂN TÍCH",
      title: "Hiểu năng lực và khả năng hiện tại",
      description: "Xem các chỉ số, điểm mạnh, môn cần cải thiện và dự báo. CLA sẽ nói rõ khi dữ liệu chưa đủ.",
      outcome: "Bức tranh năng lực có giải thích, nguồn dữ liệu và giới hạn.",
      href: primarySteps[1].href, action: "Phân tích năng lực", icon: primarySteps[1].icon,
      status: !hasProfile ? "SAU KHI TẠO HỒ SƠ" : needsTranscriptReview ? "SAU KHI ĐỐI CHIẾU" : "BƯỚC TIẾP THEO",
      current: activeStage === "analysis",
    },
    {
      id: "choice", number: "03", code: "ATLAS · TUYỂN SINH",
      title: "Chọn tổ hợp, ngành và trường",
      description: "Đối chiếu lựa chọn của bạn với thông tin tuyển sinh theo năm, phương thức và nguồn được ghi nhận.",
      outcome: "Cơ sở để so sánh lựa chọn và sắp xếp nguyện vọng.",
      href: primarySteps[2].href, action: "Khám phá ngành, trường", icon: primarySteps[2].icon,
      status: "KHI BẠN SẴN SÀNG", current: false,
    },
    {
      id: "action", number: "04", code: "ORION + PULSE · HÀNH ĐỘNG",
      title: "Lập kế hoạch và theo dõi tiến độ",
      description: "Chọn chiến lược, chia mục tiêu theo tuần, ghi nhận việc đã làm và xem lại để điều chỉnh.",
      outcome: "Một chu kỳ liên tục: Kế hoạch → thực hiện → check-in → đánh giá lại.",
      href: primarySteps[3].href, action: "Lập kế hoạch", icon: primarySteps[3].icon,
      status: "QUAY LẠI THEO DÕI", current: false,
      secondaryActions: [{ label: "Ghi nhận tiến độ", href: primarySteps[4].href, icon: primarySteps[4].icon }],
    },
  ];

  return (
    <section className="cla-student-path" aria-labelledby="cla-student-path-title">
      <header className="cla-student-path__header">
        <div>
          <span className="cla-student-path__eyebrow">HÀNH TRÌNH CỦA BẠN · CÁCH SỬ DỤNG COGNITIVE LEARN AI</span>
          <h2 id="cla-student-path-title">Từ học bạ đến nguyện vọng, từng bước một</h2>
          <p>Bạn không cần nhớ tên các phân hệ. Hãy đi theo 4 chặng; CLA sẽ chỉ rõ cần làm gì và bạn sẽ nhận được gì sau mỗi chặng.</p>
        </div>
        <span className="cla-student-path__count"><strong>04</strong><small>CHẶNG</small></span>
      </header>

      <section className="cla-student-path__next" data-state={nextAction.code}
        role={gpaStatus === "MISMATCH" ? "alert" : "status"} aria-live="polite">
        <div className="cla-student-path__next-copy">
          <span>{nextAction.eyebrow}</span>
          <h3>{nextAction.title}</h3>
          <p>{nextAction.description}</p>
        </div>
        <a href={nextAction.href} className="cla-student-path__primary-action">
          {nextAction.action}<span aria-hidden="true">↗</span>
        </a>
      </section>

      <div className="cla-student-route-grid" aria-label="Bốn chặng sử dụng Cognitive Learn AI">
        {stages.map(stage => (
          <article className={`cla-student-route-card${stage.current ? " is-current" : ""}`}
            key={stage.id} data-stage={stage.id} aria-current={stage.current ? "step" : undefined}>
            <div className="cla-student-route-meta">
              <span className="cla-student-route-number">{stage.number}</span>
              <span className="cla-student-route-code">{stage.code}</span>
            </div>
            <span className="cla-student-route-status">{stage.current ? "BẠN ĐANG Ở ĐÂY" : stage.status}</span>
            <div className="cla-student-route-icon"><img src={stage.icon} alt="" aria-hidden="true" /></div>
            <h3>{stage.title}</h3>
            <p className="cla-student-route-description">{stage.description}</p>
            <div className="cla-student-route-outcome">
              <span>BẠN SẼ NHẬN ĐƯỢC</span><p>{stage.outcome}</p>
            </div>
            <div className="cla-student-route-actions">
              <a className="cla-student-route-primary" href={stage.href}>{stage.action}<span aria-hidden="true">↗</span></a>
              {stage.secondaryActions?.map(action => (
                <a className="cla-student-route-secondary" href={action.href} key={action.href}>
                  {action.icon && <img src={action.icon} alt="" aria-hidden="true" />}
                  {action.label}<span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          </article>
        ))}
      </div>

      <section className="cla-student-return-loop" aria-labelledby="cla-student-return-title">
        <div className="cla-student-return-copy">
          <span>ĐIỂM KHÁC BIỆT CỦA CLA</span>
          <h3 id="cla-student-return-title">Không chỉ gợi ý một lần. CLA đồng hành khi bạn thay đổi.</h3>
          <p>Khi có điểm mới hoặc sau mỗi tuần học, bạn có thể quay lại cập nhật, xem lại kết quả và điều chỉnh kế hoạch. CLA không tự xem check-in là điểm số hay bằng chứng thành tích.</p>
        </div>
        <ol aria-label="Vòng lặp đồng hành">
          <li><span>01</span><strong>Cập nhật</strong><small>Điểm số và mục tiêu</small></li>
          <li><span>02</span><strong>Đánh giá lại</strong><small>Năng lực và lựa chọn</small></li>
          <li><span>03</span><strong>Điều chỉnh</strong><small>Kế hoạch tiếp theo</small></li>
        </ol>
      </section>

      <aside className="cla-student-support-strip">
        <div>
          <span className="cla-student-support-label">KHÔNG BẮT BUỘC · KHI CẦN</span>
          <strong>{supportStep.title}</strong><p>{supportStep.description}</p>
        </div>
        <a href={supportStep.href}>{supportStep.action}<span aria-hidden="true">↗</span></a>
      </aside>

      <footer className="cla-student-path__footer">
        <nav aria-label="Trợ giúp và tìm chức năng">
          <a href="/student/modules">Tìm một chức năng khác</a>
          <a href="/student/guide">Xem hướng dẫn sử dụng</a>
        </nav>
        <p>Chưa rõ thao tác? Trợ lý CLA ở góc màn hình có thể hỗ trợ bạn trong mọi bước.</p>
      </footer>
    </section>
  );
}
