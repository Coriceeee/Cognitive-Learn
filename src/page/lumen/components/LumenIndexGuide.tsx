import type { CognitiveResult } from "../../../engines/cognitive/cognitiveEngine";
import type { CognitiveCode, CognitiveSourceDetail, CognitiveSourceField } from "../../../lib/cognitiveAdapter";
import type { StudentProfile } from "../../seed/types";
import { explainCognitiveComposite } from "../../../lib/cognitiveExplanation";

type IndexInfo = {
  code: CognitiveCode;
  name: string;
  fullName: string;
  meaning: string;
  formula: string;
  limitation: string;
  next: string;
  kind: "core" | "combined" | "signal";
};

const INDICES: IndexInfo[] = [
  {
    code: "SCI", name: "Mức hoàn thành kế hoạch", fullName: "Self Coherence Index",
    meaning: "Tỷ lệ nhiệm vụ học tập bạn tự ghi nhận đã hoàn thành so với kế hoạch.",
    formula: "SCI = tỷ lệ hoàn thành kế hoạch (giữ nguyên trên thang 0–100).",
    limitation: "Đây là proxy từ tỷ lệ hoàn thành; chưa đối chiếu đầy đủ mục tiêu, kế hoạch và hành động. Biểu mẫu chưa khóa kỳ đo hoặc mốc chuẩn 0/50/100, nên chưa phải thang đo chuẩn hóa.",
    next: "Chia kế hoạch tuần thành việc nhỏ và ghi nhận việc đã hoàn thành.",
    kind: "core",
  },
  {
    code: "MAS", name: "Động lực tự đánh giá", fullName: "Meaning Alignment Score",
    meaning: "Mức động lực học tập do chính bạn tự ước lượng trong hồ sơ.",
    formula: "MAS = mức động lực tự đánh giá (giữ nguyên trên thang 0–100).",
    limitation: "Đây là tự đánh giá; biểu mẫu chưa khóa kỳ đo hoặc mốc chuẩn 0/50/100. Chưa phải thang đo động lực đã chuẩn hóa và chưa đo đầy đủ sự kiên trì.",
    next: "Xem lại mục tiêu gần nhất và lý do bạn muốn theo đuổi mục tiêu đó.",
    kind: "core",
  },
  {
    code: "CSL", name: "Mức áp dụng chiến lược học", fullName: "Cognitive Stability Level",
    meaning: "Mức độ bạn tự đánh giá mình thường áp dụng cách học có kế hoạch.",
    formula: "CSL = mức áp dụng chiến lược học tự đánh giá (giữ nguyên trên thang 0–100).",
    limitation: "Biến hiện tại chưa đo trực tiếp độ ổn định nhận thức, khả năng tập trung hoặc dao động quyết định; biểu mẫu chưa có mốc chuẩn 0/50/100 và kỳ đo cố định.",
    next: "Chọn một phương pháp ôn tập cụ thể, thử trong một giai đoạn rồi ghi nhận kết quả.",
    kind: "core",
  },
  {
    code: "CRI", name: "Chỉ số tổng hợp", fullName: "Cognitive Reliability Index",
    meaning: "Tóm tắt ba chỉ báo nền tảng; không phải một phép đo độc lập hay chỉ số trí thông minh.",
    formula: "Nếu không có CRI lưu trực tiếp: CRI = 0,5 × SCI + 0,3 × MAS + 0,2 × CSL.",
    limitation: "CRI phụ thuộc SCI/MAS/CSL. Tên gọi không có nghĩa đây là độ tin cậy tâm trắc đã được kiểm định.",
    next: "Luôn xem SCI, MAS và CSL cùng CRI để biết con số tổng hợp đến từ đâu.",
    kind: "combined",
  },
  {
    code: "GVI", name: "Số lần thay đổi mục tiêu quy đổi", fullName: "Goal Volatility Index",
    meaning: "Số lần bạn thay đổi mục tiêu học tập trong một tháng, được quy đổi về thang 0–100.",
    formula: "GVI = min(100, số lần đổi mục tiêu trong tháng × 20).",
    limitation: "Mục tiêu thay đổi không tự động là xấu; cần xem lý do và bối cảnh của từng lần đổi.",
    next: "Ghi lại lý do đổi mục tiêu và điều gì mới khiến bạn thay đổi lựa chọn.",
    kind: "signal",
  },
  {
    code: "BDI", name: "Mức chênh lệch hoàn thành kế hoạch", fullName: "Behavior Drift Index",
    meaning: "Mức chênh lệch tỷ lệ hoàn thành kế hoạch giữa hai lần ghi nhận hợp lệ.",
    formula: "BDI = |tỷ lệ hoàn thành hiện tại − tỷ lệ ở lần ghi nhận trước|.",
    limitation: "BDI cao chỉ nói rằng có thay đổi; không cho biết bạn tiến bộ hay sa sút. Cần hai lần ghi nhận tương thích; hiện chưa khóa khoảng thời gian giữa hai lần đo.",
    next: "Đối chiếu cả hai tỷ lệ và xem điều gì đã thay đổi trong lịch học.",
    kind: "signal",
  },
  {
    code: "FRI", name: "Tín hiệu bỏ dở và chuyển việc", fullName: "Fatigue Risk Index",
    meaning: "Kết hợp tỷ lệ nhiệm vụ bỏ dở và mức chuyển sang việc khác trong lúc học.",
    formula: "FRI = 0,6 × tỷ lệ nhiệm vụ bỏ dở + 0,4 × tỷ lệ chuyển ngữ cảnh.",
    limitation: "Đây là proxy hành vi thử nghiệm. Hai tỷ lệ đầu vào là tự ước lượng và chưa có kỳ đo/denominator chuẩn hóa; không chẩn đoán mệt mỏi, căng thẳng hay tình trạng sức khỏe.",
    next: "Xem lại khối lượng nhiệm vụ, thời gian nghỉ và các yếu tố khiến bạn phải chuyển việc.",
    kind: "signal",
  },
];

const PROFILE_FALLBACK: Partial<Record<CognitiveCode, (profile: StudentProfile) => CognitiveSourceField[]>> = {
  SCI: profile => [{ key: "planCompletionRate", label: "Mức hoàn thành kế hoạch", value: profile.planCompletionRate, unit: "%" }],
  MAS: profile => [{ key: "motivationLevel", label: "Động lực tự đánh giá", value: profile.motivationLevel, unit: "%" }],
  CSL: profile => typeof profile.learningStrategy === "number"
    ? [{ key: "learningStrategy", label: "Mức áp dụng chiến lược học", value: profile.learningStrategy, unit: "%" }]
    : [],
  GVI: profile => typeof profile.goalSwitchFrequency === "number"
    ? [{ key: "goalSwitchFrequency", label: "Số lần đổi mục tiêu trong tháng", value: profile.goalSwitchFrequency, unit: "lần/tháng" }]
    : [],
  FRI: profile => [
    ...(typeof profile.taskAbandonmentRate === "number" ? [{ key: "taskAbandonmentRate", label: "Tỷ lệ nhiệm vụ bỏ dở", value: profile.taskAbandonmentRate, unit: "%" as const }] : []),
    ...(typeof profile.contextSwitchRate === "number" ? [{ key: "contextSwitchRate", label: "Tỷ lệ chuyển ngữ cảnh", value: profile.contextSwitchRate, unit: "%" as const }] : []),
  ],
};

function getSourceDetail(code: CognitiveCode, cognitive: CognitiveResult, profile: StudentProfile): CognitiveSourceDetail | undefined {
  const saved = cognitive.vector?.sourceDetails?.[code];
  if (saved) return saved;
  const fields = PROFILE_FALLBACK[code]?.(profile) ?? [];
  if (!fields.length) return undefined;
  const formula = INDICES.find(item => item.code === code)?.formula ?? "Đối chiếu dữ liệu nguồn.";
  return {
    status: code === "GVI" || code === "FRI" ? "DERIVED" : "OBSERVED_INPUT",
    sourceLabel: "ORIGO · Hồ sơ học tập (đối chiếu từ bản ghi hiện có)",
    fields,
    formula,
    note: "Bản ghi chỉ số cũ chưa lưu đầy đủ metadata nguồn; các giá trị trên được đối chiếu từ hồ sơ ORIGO hiện tại."
  };
}

function formatValue(value: number, unit: string) {
  return `${Number.isInteger(value) ? value : Number(value.toFixed(1))}${unit === "lần/tháng" ? " lần/tháng" : unit === "%" ? "%" : ""}`;
}

function SourceDetails({ detail, available, formula }: { detail?: CognitiveSourceDetail; available: boolean; formula: string }) {
  const usableDetail = available ? detail : undefined;
  const sourceLabel = usableDetail?.sourceLabel ?? (available
    ? "Bản ghi cũ chưa lưu chi tiết nguồn; hãy đối chiếu ORIGO."
    : "Chưa có dữ liệu nguồn hợp lệ để tính chỉ báo này.");
  return (
    <div className="noesis-source-details">
      <p><b>Nguồn:</b> {sourceLabel}</p>
      {usableDetail && usableDetail.fields.length > 0 && <ul>{usableDetail.fields.map(field => <li key={field.key}>{field.label}: <strong>{formatValue(field.value, field.unit)}</strong></li>)}</ul>}
      <p><b>Cách tính theo quy tắc hiện hành:</b> {usableDetail?.formula ?? formula}</p>
      {usableDetail?.note && <p><b>Ghi chú:</b> {usableDetail.note}</p>}
      {!available && <p>Để trống nếu bạn chưa biết; không nhập 0 để thay thế dữ liệu thiếu.</p>}
    </div>
  );
}

export default function LumenIndexGuide({ cognitive, profile }: { cognitive: CognitiveResult; profile: StudentProfile }) {
  const actual = new Map((cognitive.dimensions ?? []).filter(
    item => item.available === true && Number.isFinite(item.value)
  ).map(item => [item.code, item.value] as const));
  const measured = INDICES.filter(item => actual.has(item.code)).length;
  const trace = explainCognitiveComposite(cognitive);

  return (
    <section className="lumen-guide noesis-explainability" aria-labelledby="lumen-guide-title">
      <header className="lumen-guide-header">
        <div>
          <span className="lumen-eyebrow">NOESIS · GIẢI THÍCH 7 CHỈ BÁO</span>
          <h2 id="lumen-guide-title">Hiểu từng chỉ số của bạn</h2>
          <p>Những con số này đến từ đâu? NOESIS dùng dữ liệu bạn nhập trong ORIGO; bộ tính nội bộ tạo ra chỉ báo, Gemini chỉ hỗ trợ diễn giải. Mở từng mục để xem nguồn, cách tính và giới hạn.</p>
          <div className="noesis-guide-summary" aria-label="Tình trạng dữ liệu chỉ báo">
            <strong>{measured}/7</strong><span>chỉ báo có dữ liệu</span>
            <i aria-hidden="true" />
            <span>3 nền tảng · 1 tổng hợp · 3 theo dõi</span>
          </div>
        </div>
      </header>

      <h3 className="lumen-guide-subtitle">Bảy chỉ báo trong hồ sơ</h3>
      <div className="lumen-guide-glossary noesis-explainability-grid">
        {INDICES.map(item => {
          const value = actual.get(item.code);
          const available = value !== undefined;
          const detail = getSourceDetail(item.code, cognitive, profile);
          return (
            <article key={item.code} className={`lumen-guide-metric lumen-guide-metric--${item.kind} noesis-explainability-card`}>
              <div className="lumen-guide-metric-top">
                <div>
                  <strong>{item.name}</strong>
                  <small>{item.code} · {item.fullName}</small>
                </div>
                <span className={available ? "has-data" : "no-data"}>{available ? `${Math.round(value!)}/100` : "Chưa có dữ liệu"}</span>
              </div>
              <p className="lumen-guide-explain">{item.meaning}</p>
              <details className="noesis-metric-details">
                <summary>Xem nguồn, cách tính và giới hạn</summary>
                <div className="noesis-metric-detail-grid">
                  <section>
                    <strong>Con số lấy từ đâu?</strong>
                    <SourceDetails detail={detail} available={available} formula={item.formula} />
                  </section>
                  <section>
                    <strong>Điều con số này không nói lên</strong>
                    <p>{item.limitation}</p>
                  </section>
                  <section>
                    <strong>Bạn có thể làm gì tiếp?</strong>
                    <p>{item.next}</p>
                  </section>
                </div>
              </details>
            </article>
          );
        })}
      </div>

      {cognitive.scoreAvailable === true && (
        <details className="noesis-composite-details">
          <summary>Kiểm tra cách tính chỉ số tổng hợp</summary>
          <section className="noesis-composite-explainer" aria-labelledby="noesis-composite-title">
            <div>
              <span className="lumen-eyebrow">ĐIỂM TỔNG HỢP THỬ NGHIỆM</span>
              <h3 id="noesis-composite-title">{Math.round(cognitive.overallScore)}/100</h3>
              <p>Đây là kết quả của công thức tổng hợp hiện hành, không phải điểm IQ, xác suất đỗ hay thước đo năng lực đã kiểm định.</p>
            </div>
            <div className="noesis-composite-formula">
              <strong>Công thức đang chạy</strong>
              <p>0,30 × SCI + 0,25 × MAS + 0,20 × CSL + 0,25 × CRI</p>
              {trace.status === "TRACE_MATCH" && <ul>{trace.factors.map(factor => <li key={factor.code}>{factor.code}: {factor.value} × {factor.weight} = {factor.contribution}</li>)}</ul>}
              <p className="noesis-composite-caveat">CRI có thể đã được tính từ SCI, MAS và CSL. Vì vậy các thành phần không độc lập và có phần đóng góp lặp lại trong điểm tổng hợp.</p>
            </div>
          </section>
        </details>
      )}

      <div className="lumen-guide-interpretation" role="note">
        <strong>Nhớ:</strong> 7/7 là đủ ô dữ liệu, không phải AI chính xác 100%. Các chỉ báo hiện là proxy/quy tắc thử nghiệm, chưa phải thang đo tâm lý đã kiểm định.
      </div>

      <div className="lumen-guide-footer">
        <p><strong>Muốn cập nhật con số?</strong> Kiểm tra lại dữ liệu bạn đã nhập trong ORIGO.</p>
        <a href="/origo/profile">Mở hồ sơ ORIGO <span aria-hidden="true">↗</span></a>
      </div>
    </section>
  );
}
