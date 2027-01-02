import { compareAnnualBudget, parseAnnualBudgetAmount } from "../../lib/annualBudgetScenario";
import type { HavenBudgetScenarioDraft } from "../../lib/havenDraftSchema";
import { MetricBar, chartNumber } from "../../components/common/charts/AnalyticCharts";
import "../lumen/components/lumen-dynamic-state.css";
import SourcedTuitionPreview from "./SourcedTuitionPreview";

const fields = [
  ["budget", "Ngân sách năm"],
  ["tuition", "Học phí năm"],
  ["living", "Sinh hoạt năm"],
  ["other", "Chi phí khác năm"],
  ["confirmedAid", "Hỗ trợ đã xác nhận"],
  ["possibleAid", "Hỗ trợ chưa xác nhận"],
  ["tuitionCap", "Trần học phí (tùy chọn)"],
] as const;

const labels = {
  confirmed: "Chỉ hỗ trợ đã xác nhận",
  conditional: "Nếu nhận thêm hỗ trợ",
  stress: "Nếu chi phí ngoài học phí tăng",
};

type HavenBudgetScenarioProps = {
  moduleLabel?: "HAVEN" | "PRONOIA";
  value: HavenBudgetScenarioDraft;
  onChange: (value: HavenBudgetScenarioDraft) => void;
};

export default function HavenBudgetScenario({
  moduleLabel = "HAVEN",
  value,
  onChange,
}: HavenBudgetScenarioProps) {
  const read = parseAnnualBudgetAmount;
  function update<K extends keyof HavenBudgetScenarioDraft>(key: K, next: HavenBudgetScenarioDraft[K]) {
    onChange({ ...value, [key]: next });
  }
  const report = compareAnnualBudget({
    budget: read(value.budget),
    tuition: read(value.tuition),
    living: read(value.living),
    other: read(value.other),
    confirmedAid: read(value.confirmedAid),
    possibleAid: read(value.possibleAid),
    tuitionCap: value.tuitionCap.trim() === "" ? null : read(value.tuitionCap),
    stressPercent: value.stressPercent,
  });
  const max = report ? Math.max(1, read(value.budget), ...report.rows.map(row => row.net)) : 1;

  return (
    <section className="cla-dynamic" aria-label="Mô phỏng ngân sách năm">
      <header>
        <span>{moduleLabel} · KỊCH BẢN TÀI CHÍNH</span>
        <h2>Mô phỏng chi phí và học bổng</h2>
        <p>Nhập số tiền cả năm bằng VND, không dùng dấu phân cách. Nhập 0 nếu đã xác định không có khoản chi/hỗ trợ. Không nhập số chưa biết thành 0.</p>
      </header>
      <div className="cla-roadmap-options">
        {fields.map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              inputMode="numeric"
              value={value[key]}
              onChange={event => update(key, event.target.value)}
            />
          </label>
        ))}
      </div>
      <label className="cla-viz-select">
        Biến động chi phí ngoài học phí: {value.stressPercent}%
        <input
          type="range"
          min="0"
          max="100"
          value={value.stressPercent}
          onChange={event => update("stressPercent", Number(event.target.value))}
        />
      </label>
      <SourcedTuitionPreview value={value} />
      {!report ? (
        <p role="status">Nhập đủ các khoản hợp lệ; tổng hỗ trợ không vượt tổng chi phí.</p>
      ) : (
        <>
          <p>
            Chi phí trước hỗ trợ: {chartNumber(report.total)} đ. Trần học phí:{" "}
            {report.tuitionCapStatus === "UNKNOWN"
              ? "Chưa đặt"
              : report.tuitionCapStatus === "WITHIN"
                ? "Trong trần"
                : "Vượt trần"}{" "}
            (kiểm tra riêng, trước hỗ trợ).
          </p>
          <div className="cla-viz-rows">
            <div className="cla-viz-row">
              <strong>Ngân sách</strong>
              <MetricBar label="Ngân sách" value={read(value.budget)} max={max} unit=" đ" tone="violet" />
            </div>
            {report.rows.map(row => (
              <div className="cla-viz-row" key={row.id}>
                <strong>{labels[row.id as keyof typeof labels]}</strong>
                <MetricBar
                  label={labels[row.id as keyof typeof labels]}
                  value={row.net}
                  max={max}
                  unit=" đ"
                  tone={row.withinBudget ? "teal" : "amber"}
                />
                <small>
                  {row.remaining >= 0 ? "Còn" : "Thiếu"} {chartNumber(Math.abs(row.remaining))} đ ·{" "}
                  {row.withinBudget ? "Trong ngân sách" : "Vượt ngân sách"}
                </small>
              </div>
            ))}
          </div>
          <p className="cla-dynamic__note">
            Các giả định được lưu trong bản nháp Firestore của phân hệ hiện tại; trạng thái lưu hiển thị tại phần lưu dữ liệu. Khoản tiền và tỷ lệ biến động do bạn nhập; công cụ không xác minh học phí và không dự báo khả năng nhận học bổng.
          </p>
        </>
      )}
    </section>
  );
}
