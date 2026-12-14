import { Badge } from "@astryxdesign/core/Badge";
import { Link } from "@astryxdesign/core/Link";
import { Card } from "@astryxdesign/core/Card";
import type { GpaIntegrityStatus } from "../services/academicGpaIntegrity";

type GpaStatus = "loading" | "signed-out" | "syncing" | "error" | GpaIntegrityStatus;
type Stage = {
  id: "profile" | "analysis" | "choice" | "action";
  number: string;
  title: string;
  description: string;
  studentAction: string;
  claAction: string;
  outcome: string;
  href: string;
  action: string;
};

const dataFlow = [
  { code: "01", title: "Bạn cung cấp", detail: "Học bạ, môn học và mục tiêu bạn đã có. Kỳ hoặc môn chưa có điểm được để trống." },
  { code: "02", title: "CLA kiểm tra", detail: "Đối chiếu môn học, học kỳ, điểm số và mức độ đầy đủ trước khi phân tích." },
  { code: "03", title: "CLA phân tích", detail: "Hệ thống phân tích dữ liệu; thông tin tuyển sinh được đối chiếu; trợ lý AI hỗ trợ giải thích khi cần." },
  { code: "04", title: "Bạn quyết định", detail: "Bạn xem căn cứ, chọn phương án và cập nhật kế hoạch theo tình hình thực tế." },
];

export default function LearningCircuit({ profilePath, reviewPath, hasProfile, gpaStatus }: {
  profilePath: string;
  reviewPath: string;
  hasProfile: boolean;
  gpaStatus: GpaStatus;
}) {
  const isChecking = gpaStatus==="loading" || gpaStatus==="syncing";
  const needsReview = gpaStatus === "MISMATCH" || gpaStatus === "INCOMPLETE" || gpaStatus === "LEGACY"
    || gpaStatus === "error" || gpaStatus === "signed-out";
  const shouldHoldAnalysis = !hasProfile || isChecking || needsReview;
  const activeId:Stage["id"] = !hasProfile || shouldHoldAnalysis ? "profile" : "analysis";
  const activeIndex = activeId === "profile" ? 0 : 1;

  const stages:Stage[] = [
    {
      id:"profile",
      number: "01",
      title: "Tạo hồ sơ học tập",
      description: "Bắt đầu bằng thông tin và điểm số bạn đang có. Chưa cần đủ sáu học kỳ.",
      studentAction: "Nhập thông tin cơ bản, môn học đã chọn và những điểm hiện có.",
      claAction: "Kiểm tra học kỳ, môn học và tính nhất quán; không tự biến điểm còn thiếu thành 0.",
      outcome: "Hồ sơ có cấu trúc, sẵn sàng cho bước phân tích.",
      href:hasProfile&&shouldHoldAnalysis?reviewPath:profilePath,
      action: !hasProfile ? "Bắt đầu tại đây" : isChecking ? "Đang đối soát" : shouldHoldAnalysis ? "Rà soát bảng điểm" : "Cập nhật hồ sơ",
    },
    {
      id:"analysis",
      number: "02",
      title: "Hiểu năng lực của bạn",
      description: "Nhìn rõ điểm mạnh, khoảng trống và dự báo khi dữ liệu đáp ứng điều kiện.",
      studentAction: "Mở kết quả sau khi hồ sơ và bảng điểm đã được đối soát.",
      claAction: "Tổng hợp học lực, chỉ báo và giới hạn của từng kết quả; không biến chỉ số thử nghiệm thành kết luận chắc chắn.",
      outcome: "Bức tranh năng lực có giải thích và giới hạn rõ ràng.",
      href:!hasProfile?profilePath:shouldHoldAnalysis?reviewPath:"/noesis",
      action: !hasProfile ? "Tạo hồ sơ trước" : isChecking ? "Đang đối soát" : shouldHoldAnalysis ? "Rà soát bảng điểm trước" : "Xem phân tích",
    },
    {
      id:"choice",
      number: "03",
      title: "Khám phá ngành và trường",
      description: "Tìm hiểu ngành, trường, tổ hợp và phương thức tuyển sinh.",
      studentAction: "Chọn lĩnh vực quan tâm hoặc bắt đầu từ những gợi ý.",
      claAction: "Đối chiếu tổ hợp, phương thức, điểm chuẩn, năm áp dụng và nguồn tuyển sinh.",
      outcome: "Các lựa chọn có căn cứ để bạn tự xem xét và so sánh.",
      href:"/atlas",
      action: "Khám phá lựa chọn",
    },
    {
      id:"action",
      number: "04",
      title: "Biến mục tiêu thành kế hoạch",
      description: "So sánh phương án, cân nhắc điều kiện và chia mục tiêu thành việc có thể làm.",
      studentAction: "Cân nhắc ưu và nhược điểm, chọn phương án rồi ghi nhận tiến độ.",
      claAction: "Hỗ trợ so sánh, lập kế hoạch và theo dõi; không tự quyết định thay bạn.",
      outcome: "Một lựa chọn do bạn quyết định cùng bước tiếp theo rõ ràng.",
      href:"/pronoia",
      action: "Mở phòng quyết định",
    },
  ];

  return (
    <section id="cla-student-journey" className="cla-student-journey-v2" aria-labelledby="cla-student-journey-title">
      <header className="cla-student-journey-v2__header">
        <div>
          <span className="cla-student-journey-v2__eyebrow">BẠN CHỈ CẦN ĐI TỪNG BƯỚC</span>
          <h2 id="cla-student-journey-title">Cách CLA đưa bạn từ dữ liệu đến quyết định</h2>
          <p>Không cần hiểu tên phân hệ. Mỗi bước cho biết bạn cần làm gì, CLA xử lý dữ liệu nào và bạn nhận được gì.</p>
        </div>
        <span className="cla-student-journey-v2__count"><strong>04</strong><small>CHẶNG</small></span>
      </header>

      <ol className="cla-student-journey-v2__grid" aria-label="Bốn bước sử dụng Cognitive Learn AI">
        {stages.map((stage, index) => {
          const current = index === activeIndex;
          const state = current
            ? (isChecking && hasProfile ? "ĐANG ĐỐI SOÁT" : needsReview && hasProfile ? "CẦN RÀ SOÁT" : !hasProfile ? "BẮT ĐẦU TẠI ĐÂY" : "BƯỚC TIẾP THEO")
            : index < activeIndex ? "ĐÃ CÓ DỮ LIỆU"
              : index === 1 && shouldHoldAnalysis ? "SAU KHI ĐỐI SOÁT" : "MỞ KHI CẦN";
          const statusVariant: "warning" | "info" | "success" | "neutral" = current
            ? (isChecking || needsReview ? "warning" : "info")
            : index < activeIndex ? "success" : "neutral";

          return (
            <li key={stage.id} className={current ? "is-current" : index < activeIndex ? "is-complete" : "is-upcoming"} data-stage={stage.id}>
              <Card className={`cla-student-journey-card${current ? " is-current" : ""}`} padding={4} elevation={current ? "low" : "none"}>
                <div className="cla-student-journey-card__top">
                  <span className="cla-student-journey-card__number">{stage.number}</span>
                  <Badge className="cla-student-journey-card__state" variant={statusVariant} label={state} />
                </div>
                <h3>{stage.title}</h3>
                <p className="cla-student-journey-card__description">{stage.description}</p>

                <div className="cla-student-journey-card__task">
                  <span>BẠN LÀM GÌ?</span>
                  <p>{stage.studentAction}</p>
                </div>

                <div className="cla-student-journey-card__details">
                  <div className="cla-student-journey-card__details-heading">
                    <span>CLA XỬ LÝ GÌ?</span>
                  </div>
                  <div className="cla-student-journey-card__details-content">
                    <p>{stage.claAction}</p>
                    <div className="cla-student-journey-card__outcome">
                      <span>BẠN NHẬN ĐƯỢC</span>
                      <strong>{stage.outcome}</strong>
                    </div>
                  </div>
                </div>

                <Link className={`cla-student-journey-card__link${current ? " is-current" : ""}`} href={stage.href} isStandalone type="inherit" color="inherit" aria-current={current?"step":undefined}>
                  {stage.action}<span aria-hidden="true">↗</span>
                </Link>

                {stage.id === "analysis" && <a className="cla-student-journey-card__secondary" href="/noesis/evidence">Xem căn cứ của phân tích ↗</a>}
                {stage.id === "choice" && <a className="cla-student-journey-card__secondary" href="/atlas/sources">Kiểm tra nguồn tuyển sinh ↗</a>}
                {stage.id === "action" && <a className="cla-student-journey-card__secondary" href="/praxis/checkin">Ghi nhận tiến độ trong tuần ↗</a>}
              </Card>
            </li>
          );
        })}
      </ol>

      <section className="cla-student-return-v2" aria-labelledby="cla-student-return-title">
        <div className="cla-student-return-v2__heading">
          <span>KHÔNG CHỈ DÙNG MỘT LẦN</span>
          <h3 id="cla-student-return-title">Khi nào bạn nên quay lại?</h3>
          <p>CLA hữu ích nhất khi có thay đổi mới trong học tập hoặc lựa chọn của bạn.</p>
        </div>
        <div className="cla-student-return-v2__cards">
          <a href={profilePath}><span>01 · CÓ ĐIỂM MỚI</span><strong>Cập nhật học bạ</strong><small>Để phân tích phản ánh dữ liệu mới nhất.</small></a>
          <a href="/atlas"><span>02 · ĐANG CÂN NHẮC</span><strong>So sánh ngành và trường</strong><small>Kiểm tra lại phương án trước khi quyết định.</small></a>
          <a href="/praxis/checkin"><span>03 · SAU MỘT TUẦN</span><strong>Nhìn lại tiến độ</strong><small>Ghi nhận việc đã làm và điều chỉnh kế hoạch.</small></a>
        </div>
      </section>

      <details className="cla-student-dataflow-v2">
        <summary>
          <span className="cla-student-dataflow-v2__mark" aria-hidden="true">i</span>
          <span><strong>CLA xử lý dữ liệu như thế nào?</strong><small>Xem cách học bạ trở thành phân tích và gợi ý có căn cứ</small></span>
          <span className="cla-student-dataflow-v2__toggle" aria-hidden="true">＋</span>
        </summary>
        <div className="cla-student-dataflow-v2__content">
          <div className="cla-student-dataflow-v2__grid">
            {dataFlow.map(item => <article key={item.code}><span>{item.code}</span><strong>{item.title}</strong><p>{item.detail}</p></article>)}
          </div>
          <p>Trợ lý AI hỗ trợ giải thích và hỏi đáp; không tự tạo điểm số hoặc điều kiện tuyển sinh. Dự báo chỉ hiển thị khi dữ liệu đáp ứng điều kiện. Bạn luôn là người quyết định cuối cùng.</p>
        </div>
      </details>

      <div className="cla-student-quick-tools" aria-label="Công cụ bổ trợ">
        <span>KHI CẦN</span>
        <a href="/student/exams">Lịch thi cá nhân ↗</a>
        <a href="/praxis">Theo dõi hành động và đo lại ↗</a>
        <a href="/student/companion">Đồng hành học tập ↗</a>
        <a href="/atlas/scholarships">Học bổng có nguồn ↗</a>
        <a href="/evidentia">Hộ chiếu quyết định ↗</a>
        <a href="/student/guide">Cách sử dụng chi tiết ↗</a>
      </div>
      <p className="cla-student-return-note">Không cần đăng nhập mỗi ngày cho đủ lượt. Hãy quay lại khi có điểm mới, khi cần quyết định hoặc sau một tuần học.</p>
    </section>
  );
}
