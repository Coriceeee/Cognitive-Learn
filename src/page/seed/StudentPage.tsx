import { currentFocusedPath } from "../../lib/focusedModuleRoute";
import { useEffect } from "react";
import { pushAppNotice } from "../../lib/appNotices";
import { auth } from "../../lib/firebase";
import ModuleSectionNav from "../../components/common/ModuleSectionNav";

import ExamReminderBoard from "../../components/student/ExamReminderBoard";
import "../../styles.css";

import StudentDecisionCanvas from "./components/StudentDecisionCanvas";
import StudentHeader from "./components/StudentHeader";
import StudentLoading from "./components/StudentLoading";
import StudentPlanPanel from "./components/StudentPlanPanel";
import StudentRecommendationGrid from "./components/StudentRecommendationGrid";
import ExamHorizon from "../../components/student/ExamHorizon";
import LearningCircuit from "./components/LearningCircuit";
import StudentIntentStart from "./components/StudentIntentStart";

import { useVerifiedStudentProfile } from "./hooks/StudentProfileProvider";
import { useAcademicGpaIntegrity } from "./hooks/useAcademicGpaIntegrity";

function isMeaningfulText(value: string | undefined): boolean {
  return Boolean(value && value.trim() && value !== "--" && value !== "Chưa có dữ liệu");
}

export default function StudentPage() {
  const view = currentFocusedPath();
  const {
    profile,
    cognitive,
    temporalReport,
    loading,
    syncing,
    historyLoading,
    hasProfile,
    error,
    isAdminPreview,
  } = useVerifiedStudentProfile();
  const gpaIntegrity = useAcademicGpaIntegrity();

  const profilePath = isAdminPreview
    ? "/student/profile?from=admin"
    : "/origo/profile";

  useEffect(() => {
    if (loading || syncing || !error) return;
    pushAppNotice(hasProfile
      ? {kind:"info", title:"Chưa tải được lịch sử học tập", detail:"Hồ sơ đã đồng bộ; chưa có dữ liệu học tập mới để cập nhật bức tranh tiến độ."}
      : {kind:"error", title:"Không tải được hồ sơ học tập", detail:"Dữ liệu trên Dashboard chưa sẵn sàng. Kiểm tra kết nối hoặc quyền truy cập rồi tải lại."});
  }, [loading, syncing, error, hasProfile]);

  useEffect(() => {
    if (loading || syncing || !hasProfile || historyLoading) return;
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    try {
      const key = `cla-seed-save-flash:${uid}`;
      if (window.sessionStorage.getItem(key) !== "saved") return;
      window.sessionStorage.removeItem(key);
      pushAppNotice({kind:"success", title:"Hồ sơ đã được cập nhật", detail:"Hồ sơ và bảng điểm mới đã được lưu. Mở phần Phân tích năng lực để xem kết quả cập nhật."});
    } catch { /* Private browsing may block storage, without affecting the dashboard. */ }
  }, [loading, syncing, hasProfile, historyLoading]);

  useEffect(() => {
    if (loading || window.location.hash !== "#cla-exam-reminders") return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById("cla-exam-reminders")?.scrollIntoView({block: "start"});
    });
    return () => window.cancelAnimationFrame(frame);
  }, [loading]);

  const displayName =
    hasProfile && isMeaningfulText(profile.fullName)
      ? profile.fullName
      : "bạn";
  const targetMajor =
    hasProfile && isMeaningfulText(profile.targetMajor)
      ? profile.targetMajor
      : "Chưa chọn ngành";
  const gpaCheckPending = gpaIntegrity.status === "loading" || gpaIntegrity.status === "syncing";
  const gpaCheckUnavailable = gpaIntegrity.status === "signed-out" || gpaIntegrity.status === "error";
  const needsTranscriptReview = gpaIntegrity.status === "MISMATCH" || gpaIntegrity.status === "INCOMPLETE"
    || gpaIntegrity.status === "LEGACY";
  const shouldHoldAnalysis = gpaCheckPending || gpaCheckUnavailable || needsTranscriptReview;
  const reviewHref = isAdminPreview
    ? profilePath
    : gpaCheckUnavailable || gpaCheckPending
      ? "/origo/transcript"
      : "/origo/profile#cla-seed-section-transcript";
  const nextActionHref = !hasProfile ? profilePath : shouldHoldAnalysis ? reviewHref : "/noesis";
  const nextActionLabel = !hasProfile ? "Tạo hồ sơ học tập"
    : gpaCheckPending ? "Đang xác minh học lực"
    : needsTranscriptReview ? "Rà soát bảng điểm"
    : gpaCheckUnavailable ? "Kiểm tra kết nối học lực"
    : "Mở phân tích của tôi";
  const verifiedOverall = gpaIntegrity.status === "VERIFIED" ? gpaIntegrity.result?.derived?.overall : null;
  const academicSummary = gpaIntegrity.status === "VERIFIED"
    ? typeof verifiedOverall !== "number" ? "Chưa đủ dữ liệu" : `${verifiedOverall.toLocaleString("vi-VN", {maximumFractionDigits: 2})}/10`
    : gpaIntegrity.status === "MISMATCH" ? "Cần rà soát"
    : gpaIntegrity.status === "LEGACY" ? "Cần đối soát"
    : gpaIntegrity.status === "INCOMPLETE" ? "Chưa đủ dữ liệu"
    : gpaCheckUnavailable ? "Chưa xác minh" : "Đang kiểm tra";
  const targetUniversity = hasProfile && isMeaningfulText(profile.targetUniversity) ? profile.targetUniversity : "Chưa chọn trường";
  const analysisIntentAction = !hasProfile ? "Tạo hồ sơ để bắt đầu"
    : gpaCheckPending ? "Đang xác minh học lực"
    : needsTranscriptReview ? "Rà soát học bạ"
    : gpaCheckUnavailable ? "Kiểm tra kết nối"
    : "Xem phân tích năng lực";
  const analysisIntentDescription = !hasProfile
    ? "Bắt đầu bằng thông tin và điểm số bạn đang có. Chưa cần đủ sáu học kỳ; phần chưa có điểm cứ để trống."
    : gpaCheckPending
      ? "CLA đang xác minh học lực từ máy chủ. Chỉ sử dụng kết quả phân tích sau khi đối soát hoàn tất."
      : needsTranscriptReview
        ? "Một số dữ liệu học bạ cần được đối chiếu. Rà soát trước khi dùng kết quả phân tích."
        : gpaCheckUnavailable
          ? "Chưa thể xác minh học lực. Kiểm tra kết nối và thử lại trước khi dùng kết quả."
          : "Xem bảy chỉ báo, điểm mạnh, khoảng trống và giới hạn của kết quả phân tích.";

  if (loading) return <StudentLoading />;
  if (syncing) return (
    <main className="student-page">
      <StudentHeader isAdminPreview={isAdminPreview} />
      <section className="student-shell student-dash" role="status" aria-live="polite">
        <div className="student-data-alert">
          Đang chờ xác minh hồ sơ từ máy chủ. Dữ liệu cache hoặc đang lưu dở không được dùng để phân tích.
          Hãy kiểm tra kết nối mạng.
        </div>
      </section>
    </main>
  );

  return (
    <main className="student-page">
      <StudentHeader isAdminPreview={isAdminPreview} />

      <section className="student-shell student-dash">
        {error && (
          <div className="student-data-alert" role="alert">
            {error}
          </div>
        )}
        {view !== "/student" && hasProfile && gpaIntegrity.status === "MISMATCH" && (
          <div className="student-data-alert" role="alert">
            GPA trong hồ sơ chưa khớp với bảng điểm trên máy chủ. Hãy mở
            {" "}<a href="/student/transcript">trang bảng điểm</a>{" "}
            để đối soát trước khi sử dụng kết quả học lực trong phân tích hoặc tư vấn.
          </div>
        )}
        {view !== "/student" && hasProfile && (gpaIntegrity.status === "LEGACY" || gpaIntegrity.status === "INCOMPLETE") && (
          <div className="student-data-alert" role="status">
            GPA chưa được đối chiếu đầy đủ giữa hồ sơ và bảng điểm. Kết quả cũ không được coi là đã xác minh.
          </div>
        )}
        {view !== "/student" && hasProfile && (gpaCheckPending || gpaCheckUnavailable) && (
          <div className="student-data-alert" role={gpaCheckUnavailable ? "alert" : "status"}>
            {gpaCheckPending
              ? "CLA đang xác minh học lực từ máy chủ. Chưa sử dụng kết quả phân tích cho đến khi đối soát hoàn tất."
              : "Chưa xác minh được học lực từ máy chủ. Hãy kiểm tra kết nối rồi thử lại trước khi sử dụng kết quả phân tích."}
          </div>
        )}

        {view === "/student" && <>
        <section className="cla-student-home-hero" aria-labelledby="student-dash-title">
          <div className="cla-student-home-hero__copy">
            <div className="cla-student-home-hero__eyebrow">
              <span>COGNITIVE LEARN AI</span><span className="cla-student-home-hero__eyebrow-pill">BẮT ĐẦU TỪ ĐÂY</span>
            </div>
            {isAdminPreview && <span className="cla-student-home-hero__demo">CHẾ ĐỘ XEM MINH HỌA</span>}
            <p className="cla-student-home-hero__greeting">Chào {displayName}, hôm nay mình bắt đầu từ một bước nhỏ nhé.</p>
            <h1 id="student-dash-title">Hiểu mình trước.<br/><span>Chọn tương lai có căn cứ.</span></h1>
            <p className="cla-student-home-hero__description">Bạn chỉ cần bắt đầu bằng hồ sơ và điểm số đang có. CLA giúp bạn phân tích học lực, khám phá ngành và trường, kiểm tra thông tin tuyển sinh rồi lập kế hoạch học tập. Bạn cũng có thể chọn thẳng điều mình đang cần bên dưới.</p>
            <div className="cla-student-home-hero__actions">
              <a className="cla-student-home-hero__primary" href={nextActionHref}>{nextActionLabel}<span aria-hidden="true">↗</span></a>
              <a className="cla-student-home-hero__secondary" href="#cla-student-journey">Khám phá hành trình <span aria-hidden="true">↓</span></a>
            </div>
            <div className="cla-student-home-hero__assurances" aria-label="Nguyên tắc sử dụng">
              <span><i aria-hidden="true">✓</i> Có thể bắt đầu với điểm đang có</span>
              <span><i aria-hidden="true">✓</i> Điểm thiếu không tự thành 0</span>
            </div>
          </div>
          <aside className="cla-student-home-hero__visual" aria-label="Tình trạng hồ sơ hiện tại">
            <div className="cla-student-home-orbit" aria-hidden="true">
              <span className="cla-student-home-orbit__ring cla-student-home-orbit__ring--outer"/>
              <span className="cla-student-home-orbit__ring cla-student-home-orbit__ring--inner"/>
              <span className="cla-student-home-orbit__node cla-student-home-orbit__node--one">01</span>
              <span className="cla-student-home-orbit__node cla-student-home-orbit__node--two">02</span>
              <span className="cla-student-home-orbit__node cla-student-home-orbit__node--three">03</span>
              <span className="cla-student-home-orbit__node cla-student-home-orbit__node--four">04</span>
              <span className="cla-student-home-orbit__core"><strong>CLA</strong><small>YOUR PATH</small></span>
            </div>
            <div className="cla-student-home-status">
              <div className="cla-student-home-status__head"><span>TÌNH TRẠNG CỦA BẠN</span><span className={hasProfile ? "is-ready" : "is-start"}>{hasProfile ? "ĐÃ CÓ HỒ SƠ" : "BẮT ĐẦU TẠI ĐÂY"}</span></div>
              <div className="cla-student-home-status__row"><span className="cla-student-home-status__icon">01</span><span><small>Hồ sơ học tập</small><strong>{hasProfile ? "Đã lưu" : "Chưa tạo"}</strong></span><i className={hasProfile ? "is-ready" : ""} aria-hidden="true"/></div>
              <div className="cla-student-home-status__row"><span className="cla-student-home-status__icon">02</span><span><small>Học lực đã đối soát</small><strong>{academicSummary}</strong></span><i className={gpaIntegrity.status === "VERIFIED" ? "is-ready" : ""} aria-hidden="true"/></div>
              <div className="cla-student-home-status__row"><span className="cla-student-home-status__icon">03</span><span><small>Ngành đang quan tâm</small><strong>{targetMajor}</strong></span></div>
              <p>{!hasProfile
                ? "Chưa cần chọn ngành hoặc trường ngay. Hãy bắt đầu với thông tin và điểm số bạn đang có."
                : gpaCheckPending
                  ? "CLA đang đối soát học lực từ máy chủ. Bạn có thể xem bảng điểm, nhưng kết quả phân tích chỉ nên dùng sau khi xác minh hoàn tất."
                  : gpaCheckUnavailable
                    ? "Chưa thể xác minh học lực từ máy chủ. Kiểm tra kết nối trước khi dùng kết quả phân tích hoặc tư vấn."
                    : needsTranscriptReview
                      ? "Một số dữ liệu cần được rà soát trước khi dùng cho phân tích và tư vấn."
                      : `Trường đang cân nhắc: ${targetUniversity}. Bạn có thể cập nhật mục tiêu bất cứ lúc nào.`}</p>
            </div>
          </aside>
        </section>
        <StudentIntentStart
          analysisHref={nextActionHref}
          analysisAction={analysisIntentAction}
          analysisDescription={analysisIntentDescription}
        />
        <LearningCircuit
          profilePath={profilePath}
          reviewPath={reviewHref}
          hasProfile={hasProfile}
          gpaStatus={gpaIntegrity.status}
        />
        </>}
        {view !== "/student" && <ModuleSectionNav moduleKey="seed" />}
        {view === "/student" && <>
        {!isAdminPreview && <ExamHorizon />}
        {isAdminPreview && (
          <details className="cla-student-analysis-details cla-student-admin-analysis">
            <summary>Phân tích dữ liệu minh họa dành cho kiểm thử Admin</summary>
            <StudentDecisionCanvas cognitive={cognitive} gpa={gpaIntegrity.status === "VERIFIED" ? gpaIntegrity.result : null} temporal={!historyLoading && !error ? temporalReport : null} hasProfile={hasProfile} demo={isAdminPreview} />
          </details>
        )}

          {isAdminPreview && (
          <details className="student-dash-disclosure">
            <summary>
              <span><strong>Dữ liệu minh họa giao diện</strong><small>Kế hoạch và gợi ý mẫu — không phải dữ liệu học sinh</small></span>
              <span className="student-dash-chevron" aria-hidden="true">⌄</span>
            </summary>
            <div className="student-dash-disclosure-content">
              <p className="student-dash-research-note">
                Các kế hoạch và gợi ý dưới đây đến từ <code>studentDashboardData.ts</code>, chỉ để
                kiểm tra giao diện. Không sử dụng những giá trị này cho phân tích,
                khuyến nghị chính thức hay nghiên cứu.
              </p>
              <div className="student-main-grid">
                <StudentPlanPanel />
              </div>
              <StudentRecommendationGrid />
            </div>
          </details>
          )}


        </>}
        {view === "/student/exams" && (!isAdminPreview ? <ExamReminderBoard /> : <p role="status">Lịch thi cá nhân chỉ dành cho tài khoản học sinh.</p>)}
      </section>
    </main>
  );
}
