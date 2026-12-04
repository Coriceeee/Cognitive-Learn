import type { GpaIntegrityStatus } from "../services/academicGpaIntegrity";

type GpaStatus = "loading" | "signed-out" | "syncing" | "error" | GpaIntegrityStatus;
type Stage = {
  id: "profile" | "analysis" | "choice" | "action";
  number: string;
  code: "SEED" | "LUMEN" | "ATLAS" | "ORION";
  title: string;
  description: string;
  outcome: string;
  href: string;
  action: string;
  secondary?: { label: string; href: string };
};

const supportStep = { title: "Học bổng và tài chính", href: "/haven/scholarships" };

const dataFlow = [
  { code: "01", title: "Bạn cung cấp dữ liệu", detail: "Học bạ, môn học và mục tiêu bạn đã có. Dữ liệu chưa có được để trống." },
  { code: "02", title: "CLA kiểm tra", detail: "Đối chiếu học kỳ, môn học và điểm số trước khi sử dụng dữ liệu." },
  { code: "03", title: "CLA phân tích và đối chiếu", detail: "Làm rõ điểm mạnh, dự báo khi đủ điều kiện và so sánh lựa chọn với thông tin tuyển sinh." },
  { code: "04", title: "Bạn quyết định", detail: "Xem căn cứ, chọn phương án phù hợp và điều chỉnh kế hoạch theo tình hình thực tế." },
];

export default function LearningCircuit({
  profilePath,
  hasProfile,
  gpaStatus,
}: {
  profilePath: string;
  hasProfile: boolean;
  gpaStatus: GpaStatus;
}) {
  const needsReview =
    gpaStatus === "MISMATCH" ||
    gpaStatus === "INCOMPLETE" ||
    gpaStatus === "LEGACY" ||
    gpaStatus === "error";

  const activeId: Stage["id"] = !hasProfile || needsReview ? "profile" : "analysis";
  const stages: Stage[] = [
    {
      id: "profile",
      number: "01",
      code: "SEED",
      title: "Nhập học bạ",
      description: "Thêm thông tin học sinh và điểm các môn đang có.",
      outcome: "Hồ sơ học tập được lưu và kiểm tra.",
      href: profilePath,
      action: hasProfile ? "Cập nhật hồ sơ" : "Bắt đầu nhập học bạ",
    },
    {
      id: "analysis",
      number: "02",
      code: "LUMEN",
      title: "Hiểu năng lực",
      description: "Xem điểm mạnh, phần cần cải thiện và dự báo khi đủ dữ liệu.",
      outcome: "Bản phân tích có giải thích và giới hạn.",
      href: "/lumen",
      action: "Xem phân tích năng lực",
    },
    {
      id: "choice",
      number: "03",
      code: "ATLAS",
      title: "Chọn ngành và trường",
      description: "Đối chiếu tổ hợp, phương thức và thông tin tuyển sinh.",
      outcome: "Các lựa chọn để bạn so sánh trước khi quyết định.",
      href: "/atlas",
      action: "Khám phá ngành và trường",
    },
    {
      id: "action",
      number: "04",
      code: "ORION",
      title: "Lập kế hoạch và theo dõi",
      description: "Chia mục tiêu thành việc học theo tuần và ghi nhận tiến độ.",
      outcome: "Kế hoạch có thể điều chỉnh theo tiến độ thực tế.",
      href: "/orion",
      action: "Lập kế hoạch học tập",
      secondary: { label: "Ghi nhận tiến độ", href: "/pulse/checkin" },
    },
  ];
  const activeStage = stages.find((stage) => stage.id === activeId) ?? stages[0];
  const activeIndex = stages.findIndex((stage) => stage.id === activeId);

  return (
    <section
      id="cla-student-journey"
      className="cla-student-path"
      aria-labelledby="cla-student-path-title"
    >
      <header className="cla-student-path__header">
        <div>
          <span className="cla-student-path__eyebrow">CÁCH CLA GIÚP BẠN RA QUYẾT ĐỊNH</span>
          <h2 id="cla-student-path-title">Một hành trình, bốn bước rõ ràng</h2>
          <p>Bắt đầu từ học bạ. Đi tiếp khi bạn sẵn sàng. Mỗi bước đều cho bạn biết cần làm gì và nhận được gì.</p>
        </div>
        <span className="cla-student-path__count" aria-label="Bốn bước">
          <strong>04</strong><small>BƯỚC</small>
        </span>
      </header>

      <section className="cla-student-next" aria-label="Việc nên làm tiếp theo">
        <div className="cla-student-next__copy">
          <span className="cla-student-next__eyebrow">
            {needsReview && hasProfile ? "CẦN KIỂM TRA DỮ LIỆU" : hasProfile ? "BƯỚC TIẾP THEO CỦA BẠN" : "BẮT ĐẦU TỪ ĐÂY"}
          </span>
          <div className="cla-student-next__title-row">
            <span className="cla-student-next__number">{activeStage.number}</span>
            <h3>{needsReview && hasProfile ? "Kiểm tra lại học bạ trước khi phân tích" : activeStage.title}</h3>
          </div>
          <p>{needsReview && hasProfile ? "Một số điểm chưa được đối chiếu đầy đủ. Hãy kiểm tra bảng điểm để kết quả tư vấn không dựa trên dữ liệu chưa xác minh." : activeStage.description}</p>
          <small><strong>BẠN NHẬN ĐƯỢC:</strong> {needsReview && hasProfile ? "Dữ liệu học tập rõ ràng và đáng tin cậy hơn." : activeStage.outcome}</small>
        </div>
        <a className="cla-student-next__action" href={needsReview && hasProfile ? "/student/transcript" : activeStage.href}>
          {needsReview && hasProfile ? "Kiểm tra bảng điểm" : activeStage.action}
          <span aria-hidden="true">↗</span>
        </a>
      </section>

      <ol className="cla-student-steps" aria-label="Bốn bước trong hành trình">
        {stages.map((stage, index) => {
          const complete = index < activeIndex;
          const current = stage.id === activeId;
          return (
            <li
              className={`cla-student-step${current ? " is-current" : ""}${complete ? " is-complete" : ""}`}
              key={stage.id}
            >
              <a href={stage.href} aria-current={current ? "step" : undefined}>
                <span className="cla-student-step__top">
                  <span className="cla-student-step__number">{stage.number}</span>
                  <span className="cla-student-step__state">
                    {complete ? "ĐÃ QUA" : current ? "ĐANG Ở ĐÂY" : "SAU ĐÓ"}
                  </span>
                </span>
                <span className="cla-student-step__title">{stage.title}</span>
                <span className="cla-student-step__description">{stage.description}</span>
                <span className="cla-student-step__module">{stage.code}</span>
              </a>
              {stage.secondary && <a className="cla-student-step__secondary" href={stage.secondary.href}>{stage.secondary.label} ↗</a>}
            </li>
          );
        })}
      </ol>

      <div className="cla-student-return-hint">
        <span className="cla-student-return-hint__icon" aria-hidden="true">↻</span>
        <p><strong>Khi nào nên quay lại?</strong> Khi có điểm mới, sau một tuần học để xem tiến độ, hoặc khi muốn kiểm tra lại ngành và trường đang cân nhắc. Không cần đăng nhập mỗi ngày cho đủ lượt.</p>
      </div>

      <details className="cla-student-dataflow-details">
        <summary>
          <span className="cla-student-dataflow-summary-mark" aria-hidden="true">i</span>
          <span><strong>CLA xử lý dữ liệu như thế nào?</strong><small>Xem cách dữ liệu đầu vào trở thành gợi ý có căn cứ</small></span>
        </summary>
        <div className="cla-student-dataflow-content">
          <div className="cla-student-dataflow-grid">
            {dataFlow.map((item) => (
              <article key={item.code}>
                <span>{item.code}</span><strong>{item.title}</strong><p>{item.detail}</p>
              </article>
            ))}
          </div>
          <p className="cla-student-dataflow-note">
            Gemini hỗ trợ giải thích và hỏi đáp; không tự tạo điểm số hoặc điều kiện tuyển sinh. Dự báo chỉ hiển thị khi dữ liệu đáp ứng điều kiện. Bạn luôn là người quyết định cuối cùng.
          </p>
        </div>
      </details>

      <footer className="cla-student-path__footer">
        <a href="/student/guide">Hướng dẫn chi tiết</a>
        <a href="/student/modules">Tất cả chức năng</a>
        <a href="/student/consent">Quyền dữ liệu</a>
        <a href={supportStep.href}>{supportStep.title} <span>Tùy chọn</span></a>
        <a href="/student/companion">Đồng hành học tập</a>
      </footer>
    </section>
  );
}
