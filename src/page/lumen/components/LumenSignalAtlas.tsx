import type { CognitiveResult } from "../../../engines/cognitive/cognitiveEngine";
import type { CognitiveGrowthAnalytics } from "../../../engines/history/cognitiveGrowthAnalytics";

type Props = {
  cognitive: CognitiveResult;
  growth: CognitiveGrowthAnalytics | null;
};

const CORE_CODES = ["SCI", "MAS", "CSL"] as const;
const SIGNAL_CODES = ["GVI", "BDI", "FRI"] as const;
const LABELS: Record<string, string> = {
  SCI: "Mức hoàn thành kế hoạch",
  MAS: "Động lực tự đánh giá",
  CSL: "Mức áp dụng chiến lược học",
  CRI: "Chỉ số tổng hợp",
  GVI: "Số lần thay đổi mục tiêu quy đổi",
  BDI: "Mức chênh lệch hoàn thành kế hoạch",
  FRI: "Tín hiệu bỏ dở và chuyển việc",
};

function signed(value: number) {
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}`;
}

function CoreIndicatorBars({ values }: { values: Array<{ code: string; value: number }> }) {
  return (
    <div className="cla-core-indicator-bars" aria-label="Ba dữ liệu nền tảng lấy từ hồ sơ ORIGO">
      {values.map(item => (
        <div className="cla-core-indicator-row" key={item.code}>
          <div className="cla-core-indicator-head">
            <span>{LABELS[item.code]} <small>{item.code}</small></span>
            <strong>{Math.round(item.value)}/100</strong>
          </div>
          <div className="cla-core-indicator-track">
            <i style={{ width: `${Math.max(0, Math.min(100, item.value))}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function CoverageRing({ coverage, observed }: { coverage: number; observed: number }) {
  const safe = Math.max(0, Math.min(100, coverage));
  const circumference = 2 * Math.PI * 43;
  return (
    <div className="cla-coverage-ring" aria-label={`Có dữ liệu cho ${observed} trên 7 chỉ báo, mức bao phủ ${safe} phần trăm`}>
      <svg viewBox="0 0 112 112" role="img" aria-hidden="true">
        <circle cx="56" cy="56" r="43" className="cla-ring-track" />
        <circle cx="56" cy="56" r="43" className="cla-ring-value" strokeDasharray={`${(safe / 100) * circumference} ${circumference}`} />
      </svg>
      <div><strong>{safe}%</strong><span>{observed}/7 chỉ báo</span></div>
    </div>
  );
}

export default function LumenSignalAtlas({ cognitive, growth, mode = "all" }: Props & { mode?: "all" | "indices" | "history" | "overview" }) {
  const dimensions = cognitive.dimensions ?? [];
  const coreValues = CORE_CODES.flatMap(code => {
    const item = dimensions.find(dimension => dimension.code === code);
    return item?.available === true && Number.isFinite(item.value)
      ? [{ code, value: item.value }]
      : [];
  });
  const composite = dimensions.find(dimension => dimension.code === "CRI");
  const signalValues = SIGNAL_CODES.flatMap(code => {
    const item = dimensions.find(dimension => dimension.code === code);
    return item?.available === true && Number.isFinite(item.value)
      ? [{ code, value: item.value }]
      : [];
  });
  const observed = cognitive.vector?.availableDimensions?.length ?? dimensions.filter(item => item.available === true).length;
  const coverage = cognitive.dataCoverageScore ?? cognitive.vector?.dataCoverageScore ?? 0;
  const hasGrowth = Boolean(growth && growth.overall.previous !== null && growth.dimensions.length > 0);
  const changes = hasGrowth ? growth!.dimensions : [];

  if (mode === "overview") {
    return (
      <section className="cla-signal-atlas cla-signal-atlas--overview" aria-labelledby="cla-signal-atlas-title">
        <div className="cla-signal-atlas-heading">
          <div>
            <span className="lumen-eyebrow">DỮ LIỆU TỪ HỒ SƠ ORIGO</span>
            <h2 id="cla-signal-atlas-title">Ba dữ liệu nền tảng</h2>
            <p>Đây là những thông tin bạn tự khai trong hồ sơ học tập.</p>
          </div>
        </div>
        <article className="cla-visual-card cla-visual-card--core">
          {coreValues.length > 0 ? <CoreIndicatorBars values={coreValues} /> : (
            <div className="cla-chart-empty">
              <strong>Chưa có dữ liệu nền tảng</strong>
              <p>Hãy kiểm tra các thông tin tự đánh giá trong hồ sơ ORIGO. Dữ liệu còn thiếu không được tự thay bằng 0.</p>
            </div>
          )}
          {coreValues.length < 3 && coreValues.length > 0 && (
            <p className="cla-core-indicator-note">Đang có {coreValues.length}/3 dữ liệu nền tảng. Các mục còn thiếu sẽ được để trống, không tự đổi thành 0.</p>
          )}
          <p className="cla-core-indicator-note">Các giá trị này là proxy từ thông tin tự khai, không phải điểm năng lực đã được kiểm định.</p>
        </article>
      </section>
    );
  }

  return (
    <section className="cla-signal-atlas" aria-labelledby="cla-signal-atlas-title">
      <div className="cla-signal-atlas-heading">
        <div>
          <span className="lumen-eyebrow">NOESIS · GIẢI THÍCH CÁC CHỈ SỐ</span>
          <h2 id="cla-signal-atlas-title">{mode === "history" ? "Thay đổi giữa các lần ghi nhận" : "Kết quả được tạo từ dữ liệu nào?"}</h2>
          <p>{mode === "history" ? "So sánh giữa các lần ghi nhận hợp lệ." : "Ba chỉ báo nền tảng lấy từ ORIGO; các tín hiệu còn lại được tính khi đủ dữ liệu. CRI là chỉ số tổng hợp, không phải phép đo độc lập."}</p>
        </div>
        <span className="cla-visual-stamp">DỰA TRÊN DỮ LIỆU ĐÃ CÓ</span>
      </div>

      {mode !== "history" && <div className="cla-signal-grid">
        <article className="cla-visual-card cla-radar-card">
          <div className="cla-visual-card-head">
            <div><span>01 / BA DỮ LIỆU NỀN TẢNG</span><h3>Thông tin bạn đã cung cấp</h3></div>
            <span className="cla-visual-tag">{coreValues.length}/3 chỉ báo</span>
          </div>
          {coreValues.length > 0 ? <CoreIndicatorBars values={coreValues} /> : (
            <div className="cla-chart-empty">
              <strong>Chưa có dữ liệu nền tảng</strong>
              <p>Dữ liệu thiếu không được thay bằng 0; NOESIS chỉ hiển thị chỉ báo khi có nguồn hợp lệ. Hãy kiểm tra các thông tin tự đánh giá trong ORIGO.</p>
            </div>
          )}
          <div className="noesis-composite-metric" role="note">
            <div>
              <strong>CRI · Chỉ số tổng hợp</strong>
              <p>CRI có thể được lưu trực tiếp hoặc suy ra từ SCI, MAS và CSL; không phải một trục độc lập.</p>
            </div>
            <span>{composite?.available === true && Number.isFinite(composite.value) ? `${Math.round(composite.value)}/100` : "Chưa có dữ liệu"}</span>
          </div>
        </article>

        <article className="cla-visual-card cla-signal-quality-card">
          <div className="cla-visual-card-head">
            <div><span>02 / CÓ DỮ LIỆU CHO BAO NHIÊU CHỈ BÁO?</span><h3>Mức độ đầy đủ của dữ liệu</h3></div>
            <span className="cla-visual-tag">{cognitive.mappingVersion ?? "UNVERSIONED"}</span>
          </div>
          <div className="cla-coverage-layout">
            <CoverageRing coverage={coverage} observed={observed} />
            <div className="cla-coverage-copy">
              <strong>{observed === 7 ? "Đã có dữ liệu ở cả 7 chỉ báo" : `Còn thiếu ${Math.max(0, 7 - observed)} chỉ báo`}</strong>
              <p>7/7 chỉ có nghĩa là cả bảy ô đều có giá trị, <strong>không phải AI chính xác 100%</strong>. Hãy xem nguồn của từng con số và kiểm tra dữ liệu tại ORIGO.</p>
            </div>
          </div>
          <div className="cla-signal-bars">
            <div className="cla-signal-bars-title"><span>03 / TÍN HIỆU CẦN ĐỌC THEO BỐI CẢNH</span><small>Không tự kết luận tốt hoặc xấu</small></div>
            {signalValues.length ? signalValues.map(item => (
              <div className="cla-signal-bar-row" key={item.code}>
                <span>{LABELS[item.code]}</span>
                <div className="cla-signal-track"><i style={{ width: `${Math.max(0, Math.min(100, item.value))}%` }} /></div>
                <strong>{Math.round(item.value)}</strong>
              </div>
            )) : <p className="cla-signal-muted">Chưa có đủ dữ liệu để tính GVI, BDI hoặc FRI.</p>}
          </div>
        </article>
      </div>}

      {mode !== "indices" && <article className="cla-visual-card cla-change-field">
        <div className="cla-visual-card-head">
          <div><span>04 / THAY ĐỔI QUA CÁC LẦN GHI NHẬN</span><h3>So sánh chỉ báo giữa hai lần</h3></div>
          <span className={`cla-visual-tag ${hasGrowth ? "is-observed" : ""}`}>{hasGrowth ? `${growth!.observationDays} ngày quan sát` : "Chưa có hai lần ghi nhận"}</span>
        </div>
        {hasGrowth ? (
          <div className="cla-delta-chart">
            {changes.map(item => {
              const width = Math.min(48, Math.abs(item.delta) / 50 * 48);
              const status = "neutral";
              return (
                <div className="cla-delta-row" key={item.code}>
                  <div className="cla-delta-label"><strong>{item.code}</strong><span>{LABELS[item.code] ?? item.code}</span></div>
                  <div className="cla-delta-axis"><i className="cla-delta-zero" /><i className={`cla-delta-fill is-${status}`} style={{ width: `${width}%`, left: item.delta >= 0 ? "50%" : `calc(50% - ${width}%)` }} /></div>
                  <strong className={`cla-delta-value is-${status}`}>{signed(item.delta)}</strong>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="cla-chart-empty cla-change-empty"><strong>Đang chờ lần đo tiếp theo</strong><p>Biểu đồ chỉ xuất hiện khi có hai lần ghi nhận hợp lệ theo cùng phiên bản quy tắc. Một lần ghi nhận không đủ để kết luận xu hướng.</p></div>
        )}
        <p className="cla-chart-footnote">GVI, BDI và FRI cần đọc theo bối cảnh; số tăng hay giảm không tự động là tốt hoặc xấu. So sánh này mô tả biến động quan sát, không chứng minh tác động của CLA.</p>
      </article>}

      {mode !== "history" && <div className="cla-evidence-path" aria-label="Trạng thái đường đi dữ liệu">
        <div className="cla-evidence-path-head"><span>04 / CÁC BƯỚC KIỂM CHỨNG</span><strong>Thông tin đang ở bước nào?</strong></div>
        <div className="cla-evidence-nodes">
          <div className="is-ready"><i>01</i><strong>Hồ sơ ORIGO</strong><small>Hồ sơ đã tải</small></div>
          <b aria-hidden="true">→</b>
          <div className={observed > 0 ? "is-ready" : "is-waiting"}><i>02</i><strong>Tính chỉ báo</strong><small>{observed}/7 có dữ liệu</small></div>
          <b aria-hidden="true">→</b>
          <div className={hasGrowth ? "is-ready" : "is-waiting"}><i>03</i><strong>Ghi nhận lại</strong><small>{hasGrowth ? "Đã có hai lần ghi nhận" : "Đang chờ lần đo 2"}</small></div>
          <b aria-hidden="true">→</b>
          <div className="is-limited"><i>04</i><strong>Kiểm định</strong><small>Chưa kiểm định thực nghiệm</small></div>
        </div>
      </div>}
    </section>
  );
}
