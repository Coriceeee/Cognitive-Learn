import type { GpaIntegrityStatus } from "../services/academicGpaIntegrity";
import seedLogo from "../../../assets/modules/seed-profile.png";
import lumenLogo from "../../../assets/modules/lumen-intelligence.png";
import atlasLogo from "../../../assets/modules/atlas-admission.png";
import orionLogo from "../../../assets/modules/orion-strategy.png";
import pulseLogo from "../../../assets/modules/pulse-monitor.png";
import havenLogo from "../../../assets/modules/haven-support.png";

type GpaStatus = "loading" | "signed-out" | "syncing" | "error" | GpaIntegrityStatus;

type Step = {
  code: string;
  brand: string;
  title: string;
  description: string;
  href: string;
  action: string;
  icon: string;
};

const primarySteps: Step[] = [
  {
    code: "SEED", brand: "Bản sắc học tập", title: "Nhập hồ sơ và học bạ",
    description: "Thêm thông tin, môn lựa chọn, mục tiêu và điểm các học kỳ bạn đang có. Phần chưa có điểm có thể để trống.",
    href: "/student/profile", action: "Mở hồ sơ", icon: seedLogo,
  },
  {
    code: "LUMEN", brand: "Dấu vân tay trí tuệ", title: "Phân tích năng lực và dự báo",
    description: "Xem các chỉ số, điểm mạnh, điểm cần cải thiện và dự báo khi dữ liệu đáp ứng điều kiện.",
    href: "/lumen", action: "Mở phân tích", icon: lumenLogo,
  },
  {
    code: "ATLAS", brand: "Bản đồ tương lai", title: "Tìm ngành và trường phù hợp",
    description: "Khám phá ngành, trường, tổ hợp và phương thức xét tuyển theo nguồn dữ liệu hiện có.",
    href: "/atlas", action: "Tìm ngành, trường", icon: atlasLogo,
  },
  {
    code: "ORION", brand: "Kiến trúc tương lai", title: "Lập kế hoạch đạt nguyện vọng",
    description: "Đặt mục tiêu điểm, xem các kịch bản và xác định việc cần ưu tiên theo tuần.",
    href: "/orion", action: "Lập kế hoạch", icon: orionLogo,
  },
  {
    code: "PULSE", brand: "Đường cong tiến hóa", title: "Theo dõi tiến độ học tập",
    description: "Ghi nhận check-in và xem tiến độ dựa trên dữ liệu bạn đã cập nhật.",
    href: "/pulse", action: "Theo dõi tiến độ", icon: pulseLogo,
  },
];

const supportStep: Step = {
  code: "HAVEN", brand: "Hành trang thế giới", title: "Học bổng & tài chính",
  description: "Tìm hiểu cơ hội học bổng, điều kiện và chi phí khi bạn cần chuẩn bị thêm cho lựa chọn của mình.",
  href: "/haven/scholarships", action: "Tìm hiểu học bổng", icon: havenLogo,
};

export default function LearningCircuit({
  profilePath,
  hasProfile,
  gpaStatus,
}: {
  profilePath: string;
  hasProfile: boolean;
  gpaStatus: GpaStatus;
}) {
  const needsTranscriptReview = gpaStatus === "MISMATCH"
    || gpaStatus === "INCOMPLETE"
    || gpaStatus === "LEGACY";

  const nextAction = !hasProfile
    ? {
        code: "seed",
        eyebrow: "BẮT ĐẦU TẠI ĐÂY",
        title: "Tạo hồ sơ học tập của bạn",
        description: "Nhập thông tin, chọn môn học và thêm điểm học bạ đang có. Không cần đủ tất cả học kỳ mới bắt đầu.",
        action: "Tạo hồ sơ",
        href: profilePath,
      }
    : gpaStatus === "MISMATCH"
      ? {
          code: "review",
          eyebrow: "CẦN KIỂM TRA DỮ LIỆU",
          title: "Đối chiếu lại bảng điểm",
          description: "GPA trong hồ sơ chưa khớp với bảng điểm đã lưu. Hãy kiểm tra dữ liệu trước khi sử dụng kết quả tư vấn.",
          action: "Mở bảng điểm",
          href: "/student/transcript",
        }
      : needsTranscriptReview
        ? {
            code: "review",
            eyebrow: "KIỂM TRA HỒ SƠ",
            title: "Kiểm tra thông tin học bạ",
            description: "Một số dữ liệu chưa được đối chiếu đầy đủ. Mở bảng điểm để xem lại thông tin đã lưu; phần chưa có điểm có thể để trống.",
            action: "Kiểm tra bảng điểm",
            href: "/student/transcript",
          }
        : {
            code: "lumen",
            eyebrow: "BƯỚC TIẾP THEO",
            title: "Tiếp tục với phân tích năng lực",
            description: "Mở LUMEN để xem các chỉ số, điểm mạnh và khoảng cần cải thiện. Dự báo chỉ hiển thị khi dữ liệu đáp ứng điều kiện.",
            action: "Mở phân tích",
            href: "/lumen",
          };

  const activeCode = !hasProfile || needsTranscriptReview ? "SEED" : "LUMEN";

  return (
    <section className="cla-student-path" aria-labelledby="cla-student-path-title">
      <header className="cla-student-path__header">
        <div>
          <span className="cla-student-path__eyebrow">HÀNH TRÌNH CỦA BẠN</span>
          <h2 id="cla-student-path-title">Từ học bạ đến nguyện vọng, từng bước một</h2>
          <p>Đi theo thứ tự gợi ý để bắt đầu dễ dàng. Bạn vẫn có thể mở bất kỳ bước nào khi cần.</p>
        </div>
        <span className="cla-student-path__count">5 bước chính</span>
      </header>

      <section
        className="cla-student-path__next"
        data-state={nextAction.code}
        role={gpaStatus === "MISMATCH" ? "alert" : "status"}
        aria-live="polite"
      >
        <div className="cla-student-path__next-copy">
          <span>{nextAction.eyebrow}</span>
          <h3>{nextAction.title}</h3>
          <p>{nextAction.description}</p>
        </div>
        <a href={nextAction.href} className="cla-student-path__primary-action">
          {nextAction.action}<span aria-hidden="true">↗</span>
        </a>
      </section>

      <ol className="cla-student-path__steps" aria-label="Các bước sử dụng Cognitive Learn AI">
        {primarySteps.map((step, index) => {
          const isNext = step.code === activeCode;
          const href = step.code === "SEED" ? profilePath : step.href;
          const actionLabel = step.code === "SEED"
            ? hasProfile ? "Cập nhật hồ sơ" : "Tạo hồ sơ"
            : step.action;

          return (
            <li className={isNext ? "is-next" : undefined} key={step.code}>
              <span className="cla-student-path__number" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <a
                className="cla-student-path__step-link"
                href={href}
                data-module={step.code.toLowerCase()}
                aria-current={isNext ? "step" : undefined}
              >
                <span className="cla-student-path__step-main">
                  <span className="cla-student-path__module-mark">
                    <img src={step.icon} alt="" aria-hidden="true" />
                  </span>
                  <span className="cla-student-path__step-copy">
                    <span className="cla-student-path__brand">{step.code} · {step.brand}</span>
                    <strong>{step.title}</strong>
                    <span className="cla-student-path__description">{step.description}</span>
                  </span>
                </span>
                <span className="cla-student-path__step-action">
                  {actionLabel}<span aria-hidden="true">↗</span>
                </span>
              </a>
            </li>
          );
        })}
      </ol>

      <aside className="cla-student-path__support">
        <span className="cla-student-path__support-mark">
          <img src={supportStep.icon} alt="" aria-hidden="true" />
        </span>
        <div>
          <span className="cla-student-path__support-label">KHÔNG BẮT BUỘC · KHI CẦN</span>
          <h3>{supportStep.title}</h3>
          <p>{supportStep.description}</p>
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
