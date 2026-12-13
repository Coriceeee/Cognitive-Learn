import type { CognitiveResult } from "../../../engines/cognitive/cognitiveEngine";
import type { CognitiveCode, CognitiveSourceDetail, CognitiveSourceField } from "../../../lib/cognitiveAdapter";
import type { StudentProfile } from "../../seed/types";
import { explainCognitiveComposite } from "../../../lib/cognitiveExplanation";
import { NOESIS_COMPOSITE_SPEC, NOESIS_INDEX_SPEC, NOESIS_PRODUCTION_MAPPING_VERSION, NOESIS_PRODUCTION_THRESHOLDS, NOESIS_SPEC_VERSION, NOESIS_VALIDATION_STATUS } from "../../../lib/noesisIndexSpecification";

type IndexInfo = {
  code: CognitiveCode;
  name: string;
  fullName: string;
  meaning: string;
  basis: string;
  formula: string;
  limitation: string;
  next: string;
  kind: "core" | "combined" | "signal";
};

const INDICES: IndexInfo[] = [
  {
    code: "SCI", name: "Mức hoàn thành kế hoạch", fullName: "Self Coherence Index",
    meaning: "Tỷ lệ nhiệm vụ học tập bạn tự ghi nhận đã hoàn thành so với kế hoạch.",
    basis: "Căn cứ thiết kế: học tập tự điều chỉnh (SRL), gồm đặt mục tiêu, lập kế hoạch, theo dõi và tự điều chỉnh. Định nghĩa nghiên cứu rộng hơn còn xét độ rõ mục tiêu, duy trì học tập và mức khớp giữa mục tiêu với hành động; bản hiện tại chỉ dùng một tín hiệu đại diện có sẵn.",
    formula: NOESIS_INDEX_SPEC.SCI.productionProxy,
    limitation: "Đây là proxy từ tỷ lệ hoàn thành; chưa đối chiếu đầy đủ mục tiêu, kế hoạch và hành động. Biểu mẫu chưa khóa kỳ đo hoặc mốc chuẩn 0/50/100, nên chưa phải thang đo chuẩn hóa.",
    next: "Chia kế hoạch tuần thành việc nhỏ và ghi nhận việc đã hoàn thành.",
    kind: "core",
  },
  {
    code: "MAS", name: "Động lực tự đánh giá (proxy hiện tại)", fullName: "Meaning Alignment Score",
    meaning: "Tên thiết kế gốc là Meaning Alignment Score. Tuy nhiên, giá trị production hiện chủ yếu phản ánh mức động lực học tập do bạn tự ước lượng; chưa đo đầy đủ mức căn chỉnh ý nghĩa với mục tiêu và hành động.",
    basis: "Căn cứ thiết kế trong đề xuất CLA: MAS liên quan đến động lực học tập, khả năng kiên trì và xu hướng bỏ dở mục tiêu. Đây là định hướng cấu trúc cần được operationalize và kiểm định; không được đổi tên thành Motivation & Action Stability hoặc coi một câu tự đánh giá là đã đo đủ Meaning Alignment.",
    formula: NOESIS_INDEX_SPEC.MAS.productionProxy,
    limitation: "Bản production hiện chỉ dùng một tín hiệu động lực tự báo cáo. Các biến kiên trì và bỏ dở nằm trong đặc tả nghiên cứu riêng, chưa được dùng để tính MAS production. Chưa có bằng chứng validity/reliability để gọi đây là thang đo đã kiểm định.",
    next: "Xem lại mục tiêu gần nhất, lý do bạn theo đuổi mục tiêu đó và điều gì giúp bạn duy trì hành động.",
    kind: "core",
  },
  {
    code: "CSL", name: "Mức áp dụng chiến lược học (proxy hiện tại)", fullName: "Cognitive Stability Level",
    meaning: "Giá trị production hiện phản ánh mức độ bạn tự đánh giá mình áp dụng chiến lược học; đây chưa phải phép đo trực tiếp sự ổn định hành vi hoặc nhận thức.",
    basis: "Căn cứ thiết kế trong đề xuất CLA: độ ổn định hành vi, mức độ tập trung và độ dao động quyết định. Bản production hiện chỉ dùng learningStrategy tự báo cáo; các biến behavior consistency, goal switching và context switching thuộc đặc tả nghiên cứu riêng.",
    formula: NOESIS_INDEX_SPEC.CSL.productionProxy,
    limitation: "Chưa đo trực tiếp độ ổn định hành vi, khả năng tập trung hoặc dao động quyết định; chưa có kỳ đo và chuẩn hóa phù hợp, cũng chưa có bằng chứng validity/reliability.",
    next: "Chọn một phương pháp ôn tập cụ thể, thử trong một giai đoạn rồi ghi nhận kết quả.",
    kind: "core",
  },
  {
    code: "CRI", name: "Chỉ số tổng hợp", fullName: "Cognitive Reliability Index",
    meaning: "Tóm tắt ba chỉ báo nền tảng; không phải một phép đo độc lập hay chỉ số trí thông minh.",
    basis: "Đây là composite index do CLA thiết kế để tóm tắt ba proxy nền tảng. Trọng số là quy tắc kỹ thuật hiện tại, chưa được ước lượng hoặc xác nhận bằng kiểm định tâm trắc.",
    formula: NOESIS_INDEX_SPEC.CRI.productionProxy,
    limitation: "CRI phụ thuộc SCI/MAS/CSL. Tên gọi không có nghĩa đây là độ tin cậy tâm trắc đã được kiểm định.",
    next: "Luôn xem SCI, MAS và CSL cùng CRI để biết con số tổng hợp đến từ đâu.",
    kind: "combined",
  },
  {
    code: "GVI", name: "Số lần thay đổi mục tiêu quy đổi", fullName: "Goal Volatility Index",
    meaning: "Số lần bạn thay đổi mục tiêu học tập trong một tháng, được quy đổi về thang 0–100.",
    basis: "Căn cứ thiết kế: biến động mục tiêu là một tín hiệu hành vi cần đặt trong bối cảnh. Việc đổi mục tiêu có thể hợp lý khi sở thích, thông tin hoặc điều kiện thay đổi; chỉ số không tự kết luận đó là hành vi tiêu cực.",
    formula: NOESIS_INDEX_SPEC.GVI.productionProxy,
    limitation: "Mục tiêu thay đổi không tự động là xấu; cần xem lý do và bối cảnh của từng lần đổi.",
    next: "Ghi lại lý do đổi mục tiêu và điều gì mới khiến bạn thay đổi lựa chọn.",
    kind: "signal",
  },
  {
    code: "BDI", name: "Mức chênh lệch hoàn thành kế hoạch", fullName: "Behavior Drift Index",
    meaning: "Mức chênh lệch tỷ lệ hoàn thành kế hoạch giữa hai lần ghi nhận hợp lệ.",
    basis: "Căn cứ thiết kế: theo dõi thay đổi theo thời gian. Chỉ so sánh hai quan sát có cùng định nghĩa và cách ghi nhận; chênh lệch lớn không tự nói lên hướng tốt hay xấu.",
    formula: NOESIS_INDEX_SPEC.BDI.productionProxy,
    limitation: "BDI cao chỉ nói rằng có thay đổi; không cho biết bạn tiến bộ hay sa sút. Cần hai lần ghi nhận tương thích; hiện chưa khóa khoảng thời gian giữa hai lần đo.",
    next: "Đối chiếu cả hai tỷ lệ và xem điều gì đã thay đổi trong lịch học.",
    kind: "signal",
  },
  {
    code: "FRI", name: "Tín hiệu bỏ dở và chuyển việc", fullName: "Fatigue Risk Index",
    meaning: "Kết hợp tỷ lệ nhiệm vụ bỏ dở và mức chuyển sang việc khác trong lúc học.",
    basis: "Căn cứ thiết kế: các tín hiệu hành vi về bỏ dở nhiệm vụ và chuyển đổi ngữ cảnh. Đây chỉ là proxy để xem xét khối lượng và môi trường học; không đo trực tiếp mệt mỏi, sức khỏe hay trạng thái tâm lý.",
    formula: NOESIS_INDEX_SPEC.FRI.productionProxy,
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
  const criDerived = cognitive.vector?.sourceDetails?.CRI?.status === "DERIVED";
  const mappingVersion = cognitive.mappingVersion ?? cognitive.vector?.mappingVersion ?? NOESIS_PRODUCTION_MAPPING_VERSION;

  return (
    <section className="lumen-guide noesis-explainability" aria-labelledby="lumen-guide-title">
      <header className="lumen-guide-header">
        <div>
          <span className="lumen-eyebrow">NOESIS · GIẢI THÍCH 7 CHỈ BÁO</span>
          <h2 id="lumen-guide-title">Hiểu từng chỉ số của bạn</h2>
          <p>Những con số này đến từ đâu? NOESIS dùng dữ liệu bạn nhập trong ORIGO; bộ tính nội bộ tạo ra chỉ báo, Gemini chỉ hỗ trợ diễn giải. Mở từng mục để xem nguồn, cách tính và giới hạn.</p>
          <p className="noesis-spec-version">Đặc tả {NOESIS_SPEC_VERSION} · ánh xạ production {mappingVersion} · {NOESIS_VALIDATION_STATUS}</p>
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
          const specification = NOESIS_INDEX_SPEC[item.code];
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
                    <strong>Căn cứ thiết kế và phép đo hiện tại</strong>
                    <p>{item.basis}</p>
                    <p><b>Định nghĩa trong thiết kế:</b> {specification.designDefinition}</p>
                    <p><b>Proxy đang chạy trên website:</b> {specification.productionProxy}</p>
                    <p><b>Trường production được xét:</b> {specification.productionInputs.join(" → ")}</p>
                    <p><b>Biến chỉ dành cho pipeline nghiên cứu:</b> {specification.researchOnlyInputs.length ? specification.researchOnlyInputs.join(", ") : "Không có trường nghiên cứu riêng được khai báo cho chỉ báo này."}</p>
                    <p><b>Mã nguồn triển khai:</b> <code>{specification.codeReference}</code></p>
                  </section>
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
              <p>{NOESIS_COMPOSITE_SPEC.overallWeights.SCI.toFixed(2).replace(".", ",")} × SCI + {NOESIS_COMPOSITE_SPEC.overallWeights.MAS.toFixed(2).replace(".", ",")} × MAS + {NOESIS_COMPOSITE_SPEC.overallWeights.CSL.toFixed(2).replace(".", ",")} × CSL + {NOESIS_COMPOSITE_SPEC.overallWeights.CRI.toFixed(2).replace(".", ",")} × CRI</p>
              {trace.status === "TRACE_MATCH" && <ul>{trace.factors.map(factor => <li key={factor.code}>{factor.code}: {factor.value} × {factor.weight} = {factor.contribution}</li>)}</ul>}
              <p><b>CRI trong hồ sơ này:</b> {criDerived ? `Được suy ra từ SCI, MAS và CSL theo công thức ${NOESIS_COMPOSITE_SPEC.criWeights.SCI.toFixed(1).replace(".", ",")} / ${NOESIS_COMPOSITE_SPEC.criWeights.MAS.toFixed(1).replace(".", ",")} / ${NOESIS_COMPOSITE_SPEC.criWeights.CSL.toFixed(1).replace(".", ",")}.` : "Không được đánh dấu là giá trị suy ra trong snapshot hiện tại; có thể là giá trị CRI lưu trực tiếp hoặc dữ liệu lịch sử."}</p>
              {criDerived && <p>Vì CRI đã chứa ba chỉ số nền tảng, trọng số hiệu dụng trước bước làm tròn CRI xấp xỉ: SCI {NOESIS_COMPOSITE_SPEC.effectiveWeightsWhenCriIsDerived.SCI.toFixed(3).replace(".", ",")}; MAS {NOESIS_COMPOSITE_SPEC.effectiveWeightsWhenCriIsDerived.MAS.toFixed(3).replace(".", ",")}; CSL {NOESIS_COMPOSITE_SPEC.effectiveWeightsWhenCriIsDerived.CSL.toFixed(3).replace(".", ",")}.</p>}
              <p><b>Mã nguồn:</b> <code>{NOESIS_COMPOSITE_SPEC.overallFormulaCodeReference}</code> · CRI: <code>{NOESIS_COMPOSITE_SPEC.criFormulaCodeReference}</code>.</p>
              <p className="noesis-composite-caveat">CRI có thể đã được tính từ SCI, MAS và CSL. Vì vậy các thành phần không độc lập và có phần đóng góp lặp lại trong điểm tổng hợp. Đây là trọng số kỹ thuật hiện hành, chưa được kiểm định.</p>
            </div>
          </section>
        </details>
      )}

      <details className="noesis-composite-details">
        <summary>Quy tắc dữ liệu, ngưỡng và trạng thái diễn giải</summary>
        <div className="noesis-composite-explainer">
          <div>
            <strong>Dữ liệu đầu vào và dữ liệu thiếu</strong>
            <p>Adapter nhận giá trị số trong khoảng 0–100, giới hạn về khoảng này và làm tròn để hiển thị. Đây không phải chuẩn hóa tâm trắc hoặc percentile theo một quần thể tham chiếu.</p>
            <p>Ô dữ liệu thiếu có thể mang số 0 kỹ thuật để tương thích dữ liệu cũ, nhưng không được xem là quan sát hợp lệ: trạng thái thật nằm ở availableDimensions/missingDimensions. Số 0 chỉ là điểm quan sát khi trường đó được đánh dấu available.</p>
            <p>Phiên bản ánh xạ: <strong>{mappingVersion}</strong>. Đặc tả giải thích: <strong>{NOESIS_SPEC_VERSION}</strong>.</p>
          </div>
          <div>
            <strong>Ngưỡng đang có trong mã nguồn</strong>
            <p>SCI/MAS/CSL/CRI: GOOD từ {NOESIS_PRODUCTION_THRESHOLDS.ordinaryDimensions.goodAtLeast}; NORMAL từ {NOESIS_PRODUCTION_THRESHOLDS.ordinaryDimensions.normalAtLeast} đến dưới {NOESIS_PRODUCTION_THRESHOLDS.ordinaryDimensions.goodAtLeast}; RISK dưới {NOESIS_PRODUCTION_THRESHOLDS.ordinaryDimensions.riskBelow}.</p>
            <p>GVI/BDI/FRI: GOOD dưới {NOESIS_PRODUCTION_THRESHOLDS.riskDirectionDimensions.goodBelow}; NORMAL từ {NOESIS_PRODUCTION_THRESHOLDS.riskDirectionDimensions.normalAtLeast} đến dưới {NOESIS_PRODUCTION_THRESHOLDS.riskDirectionDimensions.riskAtLeast}; RISK từ {NOESIS_PRODUCTION_THRESHOLDS.riskDirectionDimensions.riskAtLeast}.</p>
            <p>Mức tổng hợp HIGH từ {NOESIS_PRODUCTION_THRESHOLDS.overallRisk.highAtLeast}; MEDIUM từ {NOESIS_PRODUCTION_THRESHOLDS.overallRisk.mediumAtLeast}; LOW chỉ khi có đủ cả FRI và BDI. Đây là ngưỡng quy tắc hiện hành, chưa được hiệu chuẩn hay xác nhận là ngưỡng quyết định.</p>
            <p>Xu hướng vẫn UNKNOWN nếu chưa có chuỗi quan sát hợp lệ; confidenceScore hiện không phải ước lượng xác suất hay độ tin cậy đã hiệu chuẩn.</p>
          </div>
        </div>
        <p className="noesis-composite-caveat">Không dùng nhãn GOOD/NORMAL/RISK hoặc HIGH/MEDIUM/LOW để chẩn đoán, tuyển sinh tự động hay quyết định có hệ quả cao. Ngưỡng đang được công khai để minh bạch, không phải xác nhận khoa học.</p>
      </details>

      <details className="noesis-composite-details">
        <summary>Căn cứ nghiên cứu và trạng thái kiểm định</summary>
        <div className="noesis-composite-explainer">
          <div>
            <strong>Vì sao CLA thiết kế các chỉ báo này?</strong>
            <p>SCI, MAS và CSL được thiết kế như các chỉ báo tổng hợp thử nghiệm, tham chiếu nghiên cứu về học tập tự điều chỉnh (SRL), động lực/điều tiết nỗ lực và ổn định hành vi. Đây là cơ sở hình thành giả thuyết và biến quan sát, không phải bằng chứng rằng các chỉ số đã được công nhận hoặc kiểm định.</p>
            <p>Phiên bản ánh xạ đang dùng: <strong>{cognitive.mappingVersion ?? cognitive.vector?.mappingVersion ?? "chưa xác định"}</strong>.</p>
          </div>
          <div>
            <strong>Tài liệu tham chiếu</strong>
            <ul>
              <li><a href="https://www.testingstandards.net/open-access-files.html" target="_blank" rel="noopener noreferrer">AERA, APA &amp; NCME · Standards for Educational and Psychological Testing (2014)</a> — tham chiếu nguyên tắc diễn giải và sử dụng điểm.</li>
              <li><a href="https://www.cosmin.nl/" target="_blank" rel="noopener noreferrer">COSMIN · Measurement properties</a> — tham chiếu taxonomy về độ tin cậy và giá trị đo lường; không phải chứng nhận cho CLA.</li>
              <li><a href="https://doi.org/10.1016/j.edurev.2019.100292" target="_blank" rel="noopener noreferrer">Jansen et al. (2019)</a> — tổng quan phân tích về can thiệp học tập tự điều chỉnh.</li>
              <li><a href="https://doi.org/10.1016/j.cedpsych.2021.101976" target="_blank" rel="noopener noreferrer">Theobald et al. (2021)</a> — tổng quan phân tích về chương trình SRL, thành tích, chiến lược và động lực.</li>
            </ul>
          </div>
        </div>
        <p className="noesis-composite-caveat">Các tài liệu trên là nền tảng tham khảo phương pháp. Chúng không xác nhận SCI/MAS/CSL/CRI của CLA đã đạt độ tin cậy, giá trị đo lường hoặc hiệu quả dự báo. Muốn đưa ra claim đó phải có dữ liệu phù hợp, protocol được duyệt và kiểm định độc lập.</p>
      </details>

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
