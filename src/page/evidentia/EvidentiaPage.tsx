import appLogo from "../../assets/logo cla.webp";
import UserMenu from "../../components/common/UserMenu";
import { useClosedLoopJourney } from "../../lib/useClosedLoopJourney";
import {
  auditJourneyEvidence,
  auditJourneyT0Snapshot,
  type JourneyCycle,
} from "../../lib/closedLoopJourney";
import { auditAdaptiveDecisionTrace } from "../../lib/adaptiveNextCycle";

function formatDate(value: string | undefined) {
  if (!value || !Number.isFinite(Date.parse(value))) return "Chưa có thời điểm hợp lệ";
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function evidenceStatusLabel(status: ReturnType<typeof auditJourneyEvidence>) {
  if (status === "CONSISTENT") return "Cấu trúc nhất quán";
  if (status === "NOT_REVIEWED") return "Chưa tổng kết chu kỳ";
  if (status === "LEGACY_NO_EVIDENCE") return "Bản cũ chưa có Evidence Record";
  return "Không khớp — không dùng làm căn cứ";
}

function CyclePassport({ cycle, owner, allCycles, serverConfirmed }: {
  cycle: JourneyCycle;
  owner: string;
  allCycles: JourneyCycle[];
  serverConfirmed: boolean;
}) {
  const evidenceStatus = auditJourneyEvidence(cycle);
  const t0Status = auditJourneyT0Snapshot(cycle);
  const sourceCycle = cycle.decisionTrace
    ? allCycles.find(item => item.id === cycle.decisionTrace?.sourceCycleId)
    : undefined;
  const decisionStatus = cycle.decisionTrace
    ? auditAdaptiveDecisionTrace(cycle, sourceCycle, owner, serverConfirmed)
    : "NO_TRACE";
  const record = cycle.evidenceRecord;

  return (
    <article className="cla-evidentia-record">
      <header className="cla-evidentia-record__header">
        <div>
          <span className="cla-evidentia-eyebrow">HỘ CHIẾU QUYẾT ĐỊNH · {cycle.status === "REVIEWED" ? "ĐÃ ĐO LẠI" : "ĐANG THỰC HIỆN"}</span>
          <h2>{cycle.scenarioTitle}</h2>
          <p>{cycle.targetMajor.trim() || "Chưa đặt ngành mục tiêu"} · Bắt đầu {formatDate(cycle.startedAt)}</p>
        </div>
        <span className={`cla-evidentia-status ${cycle.status === "REVIEWED" ? "is-reviewed" : "is-active"}`}>
          {cycle.status === "REVIEWED" ? "Đã tổng kết" : "Đang thực hiện"}
        </span>
      </header>

      <dl className="cla-evidentia-meta">
        <div><dt>Mã chu kỳ</dt><dd><code>{cycle.id}</code></dd></div>
        <div><dt>Thời lượng dự kiến</dt><dd>{cycle.plannedWeeklyHours} giờ/tuần · {cycle.weeksLeft} tuần</dd></div>
        <div><dt>Mốc T0</dt><dd>{t0Status === "FROZEN_CONSISTENT" ? "Đối chiếu cấu trúc nhất quán" : t0Status === "LEGACY_NO_T0" ? "Bản cũ chưa đóng băng T0" : "Không khớp — cần rà soát"}</dd></div>
        <div><dt>Evidence Record</dt><dd>{evidenceStatusLabel(evidenceStatus)}</dd></div>
      </dl>

      <details className="cla-evidentia-details">
        <summary>Đầu vào và mục tiêu đã ghi nhận ({cycle.subjects.length} môn)</summary>
        <div className="cla-evidentia-table-wrap">
          <table>
            <thead><tr><th>Môn</th><th>Điểm ban đầu</th><th>Mục tiêu</th></tr></thead>
            <tbody>{cycle.subjects.map(subject => <tr key={subject.key}>
              <td>{subject.label}</td><td>{subject.baseline.toFixed(2)}</td><td>{subject.target.toFixed(2)}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <p className="cla-evidentia-note">Đây là dữ liệu được ghi trong chu kỳ của chính tài khoản hiện tại; không đồng nghĩa điểm đã được xác minh độc lập.</p>
      </details>

      <details className="cla-evidentia-details">
        <summary>Hành động và check-in ({cycle.checkIns.length})</summary>
        {cycle.checkIns.length === 0 ? <p>Chưa có check-in được ghi nhận.</p> : <ol className="cla-evidentia-events">
          {cycle.checkIns.map(item => <li key={item.id}>
            <strong>Tuần {item.week} · {formatDate(item.recordedAt)}</strong>
            <span>{item.actualHours} giờ · {item.completedActions}/{item.plannedActions} hành động</span>
            {item.note && <p>{item.note}</p>}
            <small>Nguồn: học sinh tự báo cáo</small>
          </li>)}
        </ol>}
      </details>

      <details className="cla-evidentia-details">
        <summary>Kết quả đo lại</summary>
        {!cycle.reassessment ? <p>Chu kỳ chưa có lần đo lại.</p> : <>
          <p>Ghi nhận {formatDate(cycle.reassessment.recordedAt)} · học sinh tự báo cáo.</p>
          <div className="cla-evidentia-table-wrap"><table>
            <thead><tr><th>Môn</th><th>Điểm đo lại</th></tr></thead>
            <tbody>{cycle.reassessment.observations.map(item => <tr key={item.key}>
              <td>{cycle.subjects.find(subject => subject.key === item.key)?.label ?? item.key}</td><td>{item.score.toFixed(2)}</td>
            </tr>)}</tbody>
          </table></div>
          {cycle.reassessment.note && <p>{cycle.reassessment.note}</p>}
          <p className="cla-evidentia-note">Chênh lệch trước–sau là mô tả từ dữ liệu tự báo cáo; không chứng minh CLA gây ra thay đổi.</p>
        </>}
      </details>

      <details className="cla-evidentia-details">
        <summary>Bằng chứng, nguồn và phiên bản</summary>
        {!record ? <p>Chưa có Evidence Record được lưu cho chu kỳ này. Evidence Record chỉ được tạo sau khi tổng kết và đo lại.</p> : <>
          <dl className="cla-evidentia-meta">
            <div><dt>Mã kết quả</dt><dd><code>{record.resultId}</code></dd></div>
            <div><dt>Engine</dt><dd>{record.engine.name} · {record.engine.version}</dd></div>
            <div><dt>Dataset</dt><dd>{record.datasetVersion}</dd></div>
            <div><dt>Feature</dt><dd>{record.featureVersion}</dd></div>
            <div><dt>Model</dt><dd>{record.modelVersion}</dd></div>
            <div><dt>Commit</dt><dd>{record.codeCommitHash === "not_recorded" ? "Chưa ghi nhận" : record.codeCommitHash}</dd></div>
            <div><dt>Ngày ghi bằng chứng</dt><dd>{formatDate(record.createdAt)}</dd></div>
            <div><dt>Kết quả tự báo cáo</dt><dd>{record.output.value === null ? "Chưa ước tính" : `${record.output.value.toFixed(2)} điểm`} · xác suất không ước lượng</dd></div>
            <div><dt>Mã định danh</dt><dd>Mã chu kỳ nội bộ, không phải mã giả danh nghiên cứu</dd></div>
          </dl>
          <h3>Yếu tố được ghi nhận</h3>
          <ul>{record.factors.map(factor => <li key={factor.name}>{factor.name === "hours_self_reported" ? "Giờ học tự báo cáo" : factor.name === "task_completion_percent_self_reported" ? "Tỷ lệ hoàn thành tự báo cáo" : factor.name}: {factor.value === null ? "Chưa có giá trị" : factor.value} · hướng tác động chưa xác định</li>)}</ul>
          <h3>Tham chiếu</h3>
          <ul>{record.evidenceRefs.map(ref => <li key={ref}><code>{ref}</code></li>)}</ul>
          <h3>Phiên bản nguồn</h3>
          <ul>{record.sourceVersions.map(version => <li key={version}><code>{version}</code></li>)}</ul>
          <h3>Giới hạn đã ghi</h3>
          <ul>{record.limitations.map(item => <li key={item}>{item}</li>)}</ul>
          <p className="cla-evidentia-note">Trạng thái “cấu trúc nhất quán” chỉ là kiểm tra replay nội bộ trên bản ghi đã đọc từ máy chủ. Nó không xác thực người tạo, không phải chữ ký số, không chứng minh tác động nhân quả và không phải kiểm định khoa học độc lập.</p>
        </>}
      </details>

      {cycle.decisionTrace && <details className="cla-evidentia-details">
        <summary>Liên kết quyết định thích ứng</summary>
        <p>{cycle.decisionTrace.disposition === "ACCEPTED" ? "Đã chọn theo gợi ý" : "Đã chọn phương án khác với gợi ý"} · nguồn chu kỳ <code>{cycle.decisionTrace.sourceCycleId}</code>.</p>
        <p>Chính sách {cycle.decisionTrace.policyVersion} · phương án gợi ý {cycle.decisionTrace.recommendedId} · {cycle.decisionTrace.recommendedHours} giờ/tuần.</p>
        <p>Kiểm tra liên kết: {decisionStatus === "CONSISTENT" ? "Khớp nội bộ với nguồn đã tải" : decisionStatus === "SOURCE_REQUIRED" ? "Cần tải chu kỳ nguồn từ máy chủ" : "Không có trace hoặc không khớp"}.</p>
        <p className="cla-evidentia-note">Lựa chọn là tự báo cáo của học sinh, không phải phân nhóm thử nghiệm hay xác nhận đã thực hiện can thiệp.</p>
      </details>}
      <div className="cla-evidentia-record__actions">
        <a href={cycle.status === "ACTIVE" ? "/praxis/checkin#cla-closed-loop" : "/pronoia#cla-closed-loop"}>
          {cycle.status === "ACTIVE" ? "Tiếp tục ghi nhận tại PRAXIS" : "Lập chu kỳ tiếp theo tại PRONOIA"} ↗
        </a>
      </div>
    </article>
  );
}

export default function EvidentiaPage() {
  const journey = useClosedLoopJourney();
  const allCycles = [...journey.cycles, ...journey.olderCycles];

  return (
    <main className="cla-evidentia-page">
      <header className="cla-evidentia-header">
        <a href="/student" aria-label="Về tổng quan học sinh"><img src={appLogo} alt="Cognitive Learn AI" /></a>
        <div className="cla-evidentia-header__actions"><UserMenu /></div>
      </header>
      <nav className="cla-evidentia-header__actions cla-evidentia-workspace-links" aria-label="Liên kết phân hệ"><a href="/pronoia">PRONOIA ↗</a><a href="/praxis">PRAXIS ↗</a></nav>
      <div className="cla-evidentia-shell">
        <section className="cla-evidentia-hero">
          <div>
            <span className="cla-evidentia-eyebrow">EVIDENTIA · HỘ CHIẾU QUYẾT ĐỊNH</span>
            <h1>Mỗi lựa chọn có thể truy xuất lại căn cứ.</h1>
            <p>Đây là lịch sử các chu kỳ đã lưu từ PRONOIA và PRAXIS: đầu vào, phương án, check-in, đo lại, phiên bản và giới hạn của bằng chứng.</p>
          </div>
          <aside>
            <strong>{allCycles.length}</strong>
            <span>chu kỳ đã tải từ máy chủ</span>
            <small>{journey.recentFromServer ? "Nguồn gần nhất đã được xác nhận từ máy chủ" : "Chưa xác nhận dữ liệu gần nhất từ máy chủ"}</small>
          </aside>
        </section>

        <section className="cla-evidentia-integrity" aria-label="Giới hạn của hộ chiếu quyết định">
          <strong>Đọc đúng mức độ bằng chứng</strong>
          <p>Hộ chiếu hiện có ghi lại chu kỳ học tập tự báo cáo. “Cấu trúc nhất quán” không đồng nghĩa dữ liệu đã được xác minh độc lập, mô hình đã hiệu chuẩn hoặc CLA tạo ra kết quả học tập.</p>
        </section>

        {journey.status === "loading" ? <p className="cla-evidentia-state" role="status">Đang xác minh lịch sử chu kỳ từ máy chủ. Dữ liệu cache chưa được hiển thị như bằng chứng đã xác nhận.</p> : null}
        {journey.status === "syncing" ? <div className="cla-evidentia-recovery">
          <p className="cla-evidentia-state" role="status">Đang chờ máy chủ xác nhận lịch sử. Dữ liệu cache chưa được hiển thị như bằng chứng đã xác nhận.</p>
          <button type="button" onClick={journey.retry}>Thử kết nối lại</button>
        </div> : null}
        {journey.status === "signed-out" ? <p className="cla-evidentia-state" role="status">Đăng nhập bằng tài khoản học sinh để xem hộ chiếu quyết định của bạn.</p> : null}
        {journey.status === "error" ? <div className="cla-evidentia-recovery">
          <p className="cla-evidentia-state is-error" role="alert">{journey.error}</p>
          <button type="button" onClick={journey.retry}>Tải lại lịch sử từ máy chủ</button>
        </div> : null}
        {journey.status === "empty" ? <section className="cla-evidentia-empty">
          <h2>Chưa có chu kỳ quyết định được lưu.</h2>
          <p>Khi bạn tạo chu kỳ trong PRONOIA, ghi check-in và tổng kết đo lại, EVIDENTIA sẽ hiển thị dấu vết tương ứng tại đây.</p>
          <a href="/pronoia">Bắt đầu tại PRONOIA ↗</a>
        </section> : null}
        {journey.status === "ready" ? <section className="cla-evidentia-list" aria-label="Danh sách hộ chiếu quyết định">
          {allCycles.map(cycle => <CyclePassport key={cycle.id} cycle={cycle} owner={journey.uid} allCycles={allCycles} serverConfirmed={journey.recentFromServer} />)}
        </section> : null}
        {journey.olderError && <p className="cla-evidentia-state is-error" role="alert">{journey.olderError}</p>}
        {journey.hasMoreOlder && <div className="cla-evidentia-more">
          <button type="button" disabled={journey.loadingOlder} onClick={() => { void journey.loadOlder().catch(() => undefined); }}>
            {journey.loadingOlder ? "Đang tải lịch sử…" : "Tải chu kỳ cũ hơn"}
          </button>
          <small>Giới hạn hiển thị tối đa 80 chu kỳ, tải từng trang đã xác minh.</small>
        </div>}
      </div>
    </main>
  );
}
