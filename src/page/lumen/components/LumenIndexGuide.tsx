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
    meaning: "Cho biết tỷ lệ nhiệm vụ học tập bạn tự ghi nhận là đã hoàn thành so với kế hoạch.",
    formula: "SCI = tỷ lệ hoàn thành kế hoạch (giữ nguyên trên thang 0–100).",
    limitation: "Code hiện tại dùng tỷ lệ hoàn thành kế hoạch làm proxy; chưa đối chiếu đầy đủ mục tiêu, kế hoạch và hành động. Biểu mẫu chưa khóa kỳ đo hoặc mốc chuẩn 0/50/100, nên đây chưa phải thang đo SCI chuẩn hóa.",
    next: "Nếu muốn cải thiện, hãy chia kế hoạch tuần thành các việc nhỏ và ghi nhận việc đã hoàn thành.",
    kind: "core",
  },
  {
    code: "MAS", name: "Động lực tự đánh giá", fullName: "Meaning Alignment Score",
    meaning: "Cho biết mức động lực học tập do chính bạn tự ước lượng trong hồ sơ.",
    formula: "MAS = mức động lực tự đánh giá (giữ nguyên trên thang 0–100).",
    limitation: "Đây là tự đánh giá; biểu mẫu chưa khóa kỳ đo hoặc mốc chuẩn 0/50/100. Chưa phải thang đo động lực đã chuẩn hóa và chưa đo đầy đủ sự kiên trì.",
    next: "Hãy xem lại mục tiêu gần nhất và lý do bạn muốn theo đuổi mục tiêu đó.",
    kind: "core",
  },
  {
    code: "CSL", name: "Mức áp dụng chiến lược học", fullName: "Cognitive Stability Level",
    meaning: "Cho biết mức độ bạn tự đánh giá mình thường áp dụng cách học có kế hoạch.",
    formula: "CSL = mức áp dụng chiến lược học tự đánh giá (giữ nguyên trên thang 0–100).",
    limitation: "Biến hiện tại chưa đo trực tiếp độ ổn định nhận thức, khả năng tập trung hoặc dao động quyết định; biểu mẫu cũng chưa có mốc chuẩn 0/50/100 và kỳ đo cố định.",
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
    meaning: "Phản ánh số lần bạn thay đổi mục tiêu học tập trong một tháng.",
    formula: "GVI = min(100, số lần đổi mục tiêu trong tháng × 20).",
    limitation: "Mục tiêu thay đổi không tự động là xấu; cần xem lý do và bối cảnh của từng lần đổi.",
    next: "Ghi lại lý do đổi mục tiêu và điều gì mới khiến bạn thay đổi lựa chọn.",
    kind: "signal",
  },
  {
    code: "BDI", name: "Mức chênh lệch hoàn thành kế hoạch", fullName: "Behavior Drift Index",
    meaning: "Cho biết tỷ lệ hoàn thành kế hoạch thay đổi bao nhiêu giữa hai lần ghi nhận hợp lệ.",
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

const GROUPS = [
  { label: "03 dữ liệu nền tảng", codes: "SCI · MAS · CSL", text: "Được lấy từ thông tin học tập và tự đánh giá trong ORIGO." },
  { label: "01 chỉ số tổng hợp", codes: "CRI", text: "Được tính từ các chỉ báo nền tảng, không độc lập với chúng." },
  { label: "03 tín hiệu biến động", codes: "GVI · BDI · FRI", text: "Được tính khi có đủ dữ liệu theo dõi; không phải điểm năng lực." },
] as const;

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

function SourceDetails({ detail, available }: { detail?: CognitiveSourceDetail; available: boolean }) {
  if (!available) return <p className="noesis-source-empty">Chưa có đủ dữ liệu nguồn hợp lệ để tính chỉ số này. Để trống nếu bạn chưa biết; không nhập 0 để thay thế dữ liệu thiếu.</p>;
  if (!detail) return <p className="noesis-source-empty">Bản ghi cũ chưa lưu chi tiết trường đầu vào. Hãy đối chiếu hồ sơ ORIGO; không suy đoán nguồn của giá trị đã lưu.</p>;
  return (
    <div className="noesis-source-details">
      <p><b>Nguồn:</b> {detail.sourceLabel}</p>
      {detail.fields.length > 0 && <ul>{detail.fields.map(field => <li key={field.key}>{field.label}: <strong>{formatValue(field.value, field.unit)}</strong></li>)}</ul>}
      <p><b>Cách tính:</b> {detail.formula}</p>
      <p><b>Ghi chú:</b> {detail.note}</p>
    </div>
  );
}

export default function LumenIndexGuide({ cognitive, profile, compact = false }: { cognitive: CognitiveResult; profile: StudentProfile; compact?: boolean }) {
  const actual = new Map((cognitive.dimensions ?? []).filter(
    item => item.available === true && Number.isFinite(item.value)
  ).map(item => [item.code, item.value] as const));
  const measured = INDICES.filter(item => actual.has(item.code)).length;
  const trace = explainCognitiveComposite(cognitive);

  return (
    <section className={`lumen-guide noesis-explainability ${compact ? "lumen-guide--compact" : ""}`} aria-labelledby="lumen-guide-title">
      <header className="lumen-guide-header">
        <div>
          <span className="lumen-eyebrow">NOESIS · GIẢI THÍCH NGUỒN DỮ LIỆU</span>
          <h2 id="lumen-guide-title">Những con số này đến từ đâu?</h2>
          <p><strong>NOESIS không tự đo trí thông minh.</strong> Hệ thống đọc thông tin bạn cung cấp trong ORIGO, áp dụng quy tắc tính thử nghiệm và hiển thị những gì có dữ liệu. Gemini chỉ hỗ trợ diễn giải; bộ tính nội bộ mới tạo ra các con số.</p>
          <small className="lumen-guide-version">Phiên bản ánh xạ: {cognitive.mappingVersion ?? cognitive.vector?.mappingVersion ?? "Chưa xác định"} · {measured}/7 chỉ báo có dữ liệu</small>
        </div>
      </header>

      <div className="lumen-guide-groups" aria-label="Ba nhóm chỉ số NOESIS">
        {GROUPS.map(group => <div className="lumen-guide-group" key={group.codes}>
          <span>{group.label}</span><strong>{group.codes}</strong><p>{group.text}</p>
        </div>)}
      </div>

      <div className="noesis-explainability-intro">
        <strong>Đọc kết quả theo thứ tự này</strong>
        <ol>
          <li>Xem dữ liệu gốc bạn đã nhập trong ORIGO.</li>
          <li>Xem NOESIS giữ nguyên hay tính toán lại dữ liệu đó.</li>
          <li>Đọc ý nghĩa và giới hạn trước khi quyết định làm gì tiếp theo.</li>
        </ol>
      </div>

      <h3 className="lumen-guide-subtitle">Bảy chỉ báo trong hồ sơ của bạn</h3>
      <div className="lumen-guide-glossary noesis-explainability-grid">
        {INDICES.map(item => {
          const value = actual.get(item.code);
          const available = value !== undefined;
          const detail = getSourceDetail(item.code, cognitive, profile);
          return <article key={item.code} className={`lumen-guide-metric lumen-guide-metric--${item.kind} noesis-explainability-card`}>
            <div className="lumen-guide-metric-top">
              <div>
                <strong>{item.name}</strong>
                <small>{item.code} · {item.fullName}</small>
              </div>
              <span className={available ? "has-data" : "no-data"}>{available ? `${Math.round(value!)}/100` : "Chưa có dữ liệu"}</span>
            </div>
            <p className="lumen-guide-explain">{item.meaning}</p>
            <div className="noesis-explainability-block">
              <strong>Con số lấy từ đâu?</strong>
              <SourceDetails detail={detail} available={available} />
            </div>
            <div className="noesis-explainability-block">
              <strong>Điều con số này không nói lên</strong>
              <p>{item.limitation}</p>
            </div>
            {!compact && <div className="noesis-explainability-next"><strong>Bạn có thể làm gì tiếp?</strong><p>{item.next}</p></div>}
          </article>;
        })}
      </div>

      {cognitive.scoreAvailable === true && <section className="noesis-composite-explainer" aria-labelledby="noesis-composite-title">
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
      </section>}

      <div className="lumen-guide-interpretation" role="note">
        <strong>Điều quan trọng:</strong> 7/7 chỉ có nghĩa là cả bảy ô đều có giá trị, không có nghĩa AI chính xác 100%. Giá trị 0 được ghi nhận khác với “Chưa có dữ liệu”. Các chỉ báo hiện là proxy/quy tắc thử nghiệm; chưa được xác nhận là thang đo tâm lý.
      </div>

      <details className="lumen-guide-details">
        <summary>Khi nào NOESIS so sánh được sự tiến bộ?</summary>
        <p>Cần tối thiểu hai lần ghi nhận hợp lệ và điều kiện so sánh tương thích. GVI hoặc BDI cao không đủ kết luận học tốt lên hay xấu đi; kết quả so sánh không chứng minh thay đổi do CLA gây ra.</p>
      </details>
      <div className="lumen-guide-footer">
        <p><strong>Muốn cập nhật dữ liệu?</strong> Mở ORIGO để kiểm tra thông tin bạn đã cung cấp. Không nhập số giả chỉ để đạt 7/7.</p>
        <a href="/origo/profile">Kiểm tra hồ sơ ORIGO <span aria-hidden="true">↗</span></a>
        <a href="/noesis/indices">Xem đầy đủ cách đọc chỉ số <span aria-hidden="true">↗</span></a>
      </div>
    </section>
  );
}
