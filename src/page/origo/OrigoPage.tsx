import { Badge } from "@astryxdesign/core/Badge";
import { Card } from "@astryxdesign/core/Card";
import AdmissionSessionPanel from "./AdmissionSessionPanel";
import appLogo from "../../assets/logo cla.webp";
import UserMenu from "../../components/common/UserMenu";
import ModuleSectionNav from "../../components/common/ModuleSectionNav";
import StudentLoading from "../seed/components/StudentLoading";
import { useVerifiedStudentProfile } from "../seed/hooks/StudentProfileProvider";
import { useAcademicGpaIntegrity } from "../seed/hooks/useAcademicGpaIntegrity";
import { summarizeTranscriptCoverage } from "../seed/services/transcriptData";
import { EXAM_ELECTIVES_2026 } from "../../lib/examChoiceEngine";
import "../../styles.css";

export default function OrigoPage() {
  const { profile, hasProfile, loading, syncing, error, transcript } = useVerifiedStudentProfile();
  const integrity = useAcademicGpaIntegrity();

  if (loading) return <StudentLoading />;

  const coverage = transcript.data ? summarizeTranscriptCoverage(transcript.data) : null;
  const gpaBusy = integrity.status === "loading" || integrity.status === "syncing";
  const transcriptBusy = transcript.status === "loading" || transcript.status === "syncing";
  const needsReview = ["MISMATCH", "INCOMPLETE", "LEGACY"].includes(integrity.status);
  const examLabels = (transcript.data?.examElectives ?? []).map(code =>
    EXAM_ELECTIVES_2026.find(option => option.code === code)?.label ?? code
  );
  const nextStep = !hasProfile
    ? { href: "/origo/profile", title: "Tạo hồ sơ học tập", detail: "Bắt đầu bằng thông tin cơ bản, mục tiêu và những điểm số bạn đang có.", action: "Bắt đầu hồ sơ" }
    : gpaBusy || transcriptBusy
      ? { href: "/origo/transcript", title: "Đang xác minh học lực", detail: "CLA đang đối chiếu hồ sơ và bảng điểm từ máy chủ. Chỉ dữ liệu đã xác minh mới được dùng cho phân tích.", action: "Xem trạng thái học bạ" }
      : needsReview
        ? { href: "/origo/profile#cla-seed-section-transcript", title: "Rà soát bảng điểm", detail: "Có dữ liệu cần đối chiếu trước khi sử dụng kết quả học lực. Điểm thiếu không được tự chuyển thành 0.", action: "Rà soát dữ liệu" }
        : transcript.status === "empty"
          ? { href: "/origo/profile#cla-seed-section-transcript", title: "Bổ sung điểm học tập", detail: "Bạn có thể nhập những học kỳ đã có. Các học kỳ chưa có điểm vẫn được giữ là chưa có dữ liệu.", action: "Bổ sung bảng điểm" }
          : transcript.status === "error"
            ? { href: "/origo/data", title: "Kiểm tra trạng thái dữ liệu", detail: "Chưa thể xác minh bảng điểm. Kiểm tra kết nối và quyền truy cập trước khi thử lại.", action: "Kiểm tra đồng bộ" }
            : integrity.status === "VERIFIED" && transcript.status === "ready"
              ? { href: "/noesis", title: "Khám phá năng lực học tập", detail: "Hồ sơ và học bạ đã được đối soát. Xem bảy chỉ báo, điểm mạnh và giới hạn của kết quả phân tích.", action: "Xem phân tích năng lực" }
              : { href: "/origo/transcript", title: "Xem học bạ đã lưu", detail: "Kiểm tra điểm theo từng môn và học kỳ trước khi chuyển sang phân tích năng lực.", action: "Mở học bạ" };

  const profileStatus = hasProfile ? "Đã có hồ sơ" : "Chưa tạo hồ sơ";
  const transcriptStatus = transcript.status === "ready" ? "Có điểm đã nhập"
    : transcript.status === "empty" ? "Chưa có điểm"
    : transcript.status === "error" ? "Chưa xác minh được"
    : transcriptBusy ? "Đang xác minh" : "Chưa kiểm tra";
  const gpaStatus = integrity.status === "VERIFIED" ? "Đã đối soát"
    : needsReview ? "Cần rà soát"
    : gpaBusy ? "Đang xác minh" : "Chưa xác minh";
  const gpaValue = integrity.status === "VERIFIED" && typeof integrity.result?.derived?.overall === "number"
    ? integrity.result.derived.overall.toLocaleString("vi-VN", { maximumFractionDigits: 2 }) + "/10"
    : integrity.status === "MISMATCH" ? "Có chênh lệch"
    : integrity.status === "INCOMPLETE" ? "Chưa đủ dữ liệu"
    : "Chưa xác minh";
  const coverageLabel = coverage
    ? coverage.semestersWithData + "/6 học kỳ có dữ liệu"
    : transcript.status === "empty" ? "0/6 học kỳ có dữ liệu" : "Chưa có dữ liệu xác minh";
  const coverageDetail = coverage
    ? coverage.completeSemesters + " hoàn chỉnh · " + coverage.partialSemesters + " tạm thời · " + coverage.missingSemesters + " chưa có"
    : "Kỳ chưa có điểm được giữ là dữ liệu thiếu.";

  return (
    <main className="profile-page cla-origo-page">
      <div className="profile-floating-header">
        <a className="profile-home-logo" href="/student" aria-label="Về hành trình tư vấn"><img src={appLogo} alt="Cognitive Learn" /></a>
        <UserMenu />
      </div>
      <section className="profile-shell cla-origo-shell">
        <ModuleSectionNav moduleKey="seed" />
        <header className="cla-origo-header">
          <span>HỒ SƠ HỌC TẬP CỦA BẠN</span>
          <h1>Một nơi để quản lý hồ sơ và học bạ</h1>
          <p>Thông tin, môn học và điểm số được kết nối tại đây. Bạn không cần nhập mọi thứ cùng lúc; CLA sẽ chỉ rõ phần nào đã có và phần nào còn thiếu.</p>
        </header>

        <section className="cla-origo-summary" aria-label="Thông tin hồ sơ hiện tại">
          <div className="cla-origo-summary__identity">
            <span>HỒ SƠ CỦA BẠN</span>
            <h2>{hasProfile && profile.fullName !== "Chưa có dữ liệu" ? profile.fullName : "Chưa có hồ sơ học tập"}</h2>
            <p>{hasProfile ? [profile.className !== "--" ? profile.className : "", profile.targetMajor !== "--" ? "Mục tiêu: " + profile.targetMajor : "", profile.targetUniversity !== "--" ? profile.targetUniversity : ""].filter(Boolean).join(" · ") || "Thông tin học tập đã được lưu." : "Tạo hồ sơ để lưu thông tin học tập, mục tiêu và dữ liệu đầu vào của bạn."}</p>
          </div>
          <div className="cla-origo-summary__status">
            <Badge variant={hasProfile ? "success" : "warning"} label={profileStatus} />
            <strong>{gpaValue}</strong>
            <small>{integrity.status === "VERIFIED" ? "Điểm trung bình đã được đối chiếu theo dữ liệu hợp lệ" : "Điểm trung bình chỉ hiển thị khi dữ liệu đủ điều kiện xác minh"}</small>
          </div>
        </section>

        {(syncing || transcriptBusy) && <div className="cla-origo-notice" role="status">Đang xác minh dữ liệu học tập từ máy chủ. Dữ liệu chưa xác minh sẽ không được dùng cho phân tích.</div>}
        {error && <div className="cla-origo-notice is-warning" role="status">{error}</div>}
        {transcript.error && <div className="cla-origo-notice is-warning" role="status">{transcript.error}</div>}

        <section className="cla-origo-next" aria-labelledby="cla-origo-next-title">
          <div>
            <span>BƯỚC TIẾP THEO CỦA BẠN</span>
            <h2 id="cla-origo-next-title">{nextStep.title}</h2>
            <p>{nextStep.detail}</p>
          </div>
          <a className="cla-origo-primary-action" href={nextStep.href}>{nextStep.action}<span aria-hidden="true">↗</span></a>
        </section>

        <section className="cla-origo-status-grid" aria-label="Tình trạng hồ sơ và học bạ">
          <Card className="cla-origo-status-card" padding={4} elevation="none">
            <div className="cla-origo-status-card__top"><span>01</span><Badge variant={hasProfile ? "success" : "warning"} label={profileStatus} /></div>
            <h3>Thông tin & mục tiêu</h3>
            <p>{hasProfile ? "Thông tin cơ bản và định hướng của bạn đã có trong hồ sơ." : "Bạn có thể bắt đầu bằng thông tin cơ bản và bổ sung mục tiêu sau."}</p>
            <a href="/origo/profile">Xem và chỉnh sửa hồ sơ ↗</a>
          </Card>
          <Card className="cla-origo-status-card" padding={4} elevation="none">
            <div className="cla-origo-status-card__top"><span>02</span><Badge variant={transcript.status === "ready" ? "success" : transcript.status === "error" ? "warning" : "info"} label={transcriptStatus} /></div>
            <h3>Học bạ & điểm số</h3>
            <strong className="cla-origo-status-card__metric">{coverageLabel}</strong>
            <p>{coverageDetail}</p>
            <a href="/origo/transcript">Xem bảng điểm 6 học kỳ ↗</a>
          </Card>
          <Card className="cla-origo-status-card" padding={4} elevation="none">
            <div className="cla-origo-status-card__top"><span>03</span><Badge variant={integrity.status === "VERIFIED" ? "success" : needsReview ? "warning" : "info"} label={gpaStatus} /></div>
            <h3>Đối soát dữ liệu</h3>
            <strong className="cla-origo-status-card__metric">{gpaValue}</strong>
            <p>Đối chiếu hồ sơ và bảng điểm trước khi sử dụng kết quả học lực.</p>
            <a href="/origo/data">Kiểm tra trạng thái đồng bộ ↗</a>
          </Card>
        </section>

        <section className="cla-origo-electives" aria-labelledby="cla-origo-electives-title">
          <div>
            <span>MÔN HỌC & TỔ HỢP</span>
            <h2 id="cla-origo-electives-title">Môn thi tự chọn đã xác nhận</h2>
            <p>{examLabels.length === 2 ? examLabels.join(" · ") : "Chưa có đủ thông tin về cặp môn thi tự chọn trong hồ sơ hiện tại."}</p>
            <small>Đây là phương án bạn đã lưu gần nhất. Bạn có thể điều chỉnh trong hồ sơ ORIGO; ATLAS nhận cặp mới sau khi bạn lưu.</small>
          </div>
          <a href="/origo/profile#cla-seed-section-curriculum">Kiểm tra thông tin môn học ↗</a>
        </section>

        <AdmissionSessionPanel />

        <aside className="cla-origo-note">
          <strong>Đối chiếu điều kiện tuyển sinh</strong>
          <p>Kiểm tra từng điều kiện có nguồn trong ATLAS bằng thông tin tự khai; dữ liệu chưa có trong hồ sơ không được tự suy ra.</p>
          <a href="/atlas/vietnam#atlas-eligibility-check">Mở bảng đối chiếu điều kiện ↗</a>
        </aside>

        <aside className="cla-origo-note">
          <strong>Chưa đủ 6 học kỳ cũng không sao.</strong>
          <p>Bạn vẫn có thể lưu những học kỳ đã có. Phần chưa có điểm được giữ là dữ liệu thiếu, không tự chuyển thành 0 và không bị xem là đã hoàn thành.</p>
        </aside>
      </section>
    </main>
  );
}
