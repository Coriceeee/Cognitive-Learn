import { computeCognitiveComposite } from "../../lib/cognitiveCompositeFormula.ts";
import { createCognitiveVector, type CognitiveVector, type CognitiveCode } from "../../lib/cognitiveAdapter.ts";
import { NOESIS_PRODUCTION_THRESHOLDS } from "../../lib/noesisIndexSpecification.ts";

export type CognitiveRisk = "LOW" | "MEDIUM" | "HIGH" | "UNKNOWN";
export type CognitiveTrend = "IMPROVING" | "STABLE" | "DECLINING" | "UNKNOWN";

export type CognitiveDimension = {
  code: CognitiveCode;
  name: string;
  value: number;
  description: string;
  level?: "GOOD" | "NORMAL" | "RISK";
  available?: boolean;
};

export type CognitiveResult = {
  summary: string;
  trendLabel: string;
  SCI: number; MAS: number; CSL: number; GVI: number; BDI: number; FRI: number; CRI: number;
  overallScore: number;
  riskLevel: CognitiveRisk;
  trend: CognitiveTrend;
  confidenceScore: number;
  vector: CognitiveVector;
  dimensions: CognitiveDimension[];
  insights: string[];
  warnings: string[];
  nextActions: string[];

  dataCoverageScore?: number;
  scoreAvailable?: boolean;
  missingDimensions?: CognitiveCode[];
  mappingVersion?: string;
};

const DESCRIPTIONS: Record<CognitiveCode, { name: string; description: string }> = {
  SCI: { name: "Self Coherence Index (proxy thử nghiệm)", description: "Chỉ báo thay thế từ nhất quán hành động/hoàn thành kế hoạch; chưa đo đầy đủ mục tiêu–kế hoạch–hành động hoặc kiểm định tâm trắc." },
  MAS: { name: "Meaning Alignment Score (proxy thử nghiệm)", description: "Tên và ý tưởng gốc là căn chỉnh ý nghĩa; production hiện chủ yếu dùng động lực tự báo cáo, chưa đo đầy đủ ý nghĩa học tập, sự kiên trì hoặc hành vi bỏ dở; không phải thang tâm lý đã chuẩn hóa." },
  CSL: { name: "Cognitive Stability Level (proxy thử nghiệm)", description: "Biến hiện tại phản ánh chiến lược học tập, chưa đủ đo ổn định hành vi/ra quyết định; cần bổ sung đo lường và kiểm định." },
  GVI: { name: "Goal Volatility Index (proxy)", description: "Tần suất đổi mục tiêu; giá trị lớn là tín hiệu cần xem xét." },
  BDI: { name: "Behavior Drift Index (proxy)", description: "Biến động giữa hai lần đo có dữ liệu hợp lệ." },
  FRI: { name: "Fatigue Risk Index (proxy)", description: "Tín hiệu nguy cơ dựa trên hành vi, không dùng để chẩn đoán." },
  CRI: { name: "Cognitive Reliability Index (proxy)", description: "Chỉ dấu tổng hợp từ các thang đo cơ sở." },
};

const CODES: CognitiveCode[] = ["SCI", "MAS", "CSL", "GVI", "BDI", "FRI", "CRI"];

function level(value: number, riskDirection: boolean): "GOOD" | "NORMAL" | "RISK" {
  if (riskDirection) {
    const thresholds = NOESIS_PRODUCTION_THRESHOLDS.riskDirectionDimensions;
    return value >= thresholds.riskAtLeast ? "RISK" : value >= thresholds.normalAtLeast ? "NORMAL" : "GOOD";
  }
  const thresholds = NOESIS_PRODUCTION_THRESHOLDS.ordinaryDimensions;
  return value >= thresholds.goodAtLeast ? "GOOD" : value >= thresholds.normalAtLeast ? "NORMAL" : "RISK";
}

export function calculateCognitive(profile: unknown): CognitiveResult {
  const vector = createCognitiveVector(profile);
  const { SCI, MAS, CSL, GVI, BDI, FRI, CRI } = vector;
  const available = new Set(vector.availableDimensions ?? []);
  const has = (code: CognitiveCode) => available.has(code);
  const scoreAvailable = ["SCI", "MAS", "CSL", "CRI"].every(code => has(code as CognitiveCode));

  const overallScore = scoreAvailable
    ? computeCognitiveComposite({ SCI, MAS, CSL, CRI })
    : 0;

  let riskLevel: CognitiveRisk = "UNKNOWN";
  if ((has("FRI") && FRI >= NOESIS_PRODUCTION_THRESHOLDS.overallRisk.highAtLeast)
    || (has("BDI") && BDI >= NOESIS_PRODUCTION_THRESHOLDS.overallRisk.highAtLeast)) {
    riskLevel = "HIGH";
  } else if ((has("FRI") && FRI >= NOESIS_PRODUCTION_THRESHOLDS.overallRisk.mediumAtLeast)
    || (has("BDI") && BDI >= NOESIS_PRODUCTION_THRESHOLDS.overallRisk.mediumAtLeast)) {
    riskLevel = "MEDIUM";
  } else if (NOESIS_PRODUCTION_THRESHOLDS.overallRisk.lowRequiresBothFRIAndBDI && has("FRI") && has("BDI")) {
    riskLevel = "LOW";
  }

  // A current snapshot is not evidence of improvement/decline over time.
  const trend: CognitiveTrend = "UNKNOWN";
  const trendLabel = "Cần ít nhất hai lần đo hợp lệ";
  const dimensions: CognitiveDimension[] = CODES.map(code => ({
    code,
    ...DESCRIPTIONS[code],
    value: vector[code],
    available: has(code),
    level: has(code) ? level(vector[code], ["GVI", "BDI", "FRI"].includes(code)) : undefined,
  }));

  const insights: string[] = [];
  const warnings: string[] = [];
  const nextActions: string[] = [];
  if (has("SCI") && SCI >= 75) insights.push("Chỉ dấu hoàn thành/nhất quán kế hoạch hiện ở mức cao.");
  if (has("MAS") && MAS >= 75) insights.push("Học sinh tự báo cáo động lực học tập ở mức cao.");
  if (has("GVI") && GVI >= 60) {
    warnings.push("Số lần điều chỉnh mục tiêu tương đối nhiều theo ngưỡng thử nghiệm.");
    nextActions.push("Trao đổi về tính ổn định của mục tiêu và kiểm tra nguyên nhân thay đổi.");
  }
  if (has("BDI") && BDI >= 60) warnings.push("Có chênh lệch hành vi lớn giữa hai lần ghi nhận.");
  if (has("FRI") && FRI >= 60) warnings.push("Các chỉ báo hành vi cho thấy nguy cơ quá tải cần được đánh giá thêm.");
  if (!has("CSL")) nextActions.push("Bổ sung phép đo chiến lược học tập để có CSL, CRI và điểm tổng hợp.");
  if (!has("BDI")) nextActions.push("Cần hai lần đo hành vi để đánh giá biến động BDI.");
  if (!has("FRI")) nextActions.push("Cần thêm phép đo chuyển ngữ cảnh trước khi diễn giải FRI.");
  if (vector.missingDimensions?.length) {
    warnings.push(`Thiếu dữ liệu cho ${vector.missingDimensions.join(", ")}; số 0 kỹ thuật không phải điểm đã đo.`);
  }
  if (!insights.length) insights.push("Chưa đủ dữ liệu để đưa ra nhận định tích cực hoặc tiêu cực.");

  const confidenceScore = 0;
  const summary = scoreAvailable
    ? `Điểm tổng hợp theo quy tắc thử nghiệm: ${overallScore}/100. Chưa được kiểm định tâm trắc hoặc hiệu chuẩn. Mức rủi ro: ${riskLevel}.`
    : `Chưa đủ phép đo hợp lệ để tính điểm Cognitive tổng hợp. Hiện có ${available.size}/7 chiều theo quy tắc thử nghiệm; không diễn giải dữ liệu thiếu thành điểm 0.`;

  return {
    summary, trendLabel, SCI, MAS, CSL, GVI, BDI, FRI, CRI,
    overallScore, riskLevel, trend, confidenceScore,
    vector, dimensions, insights, warnings, nextActions,
    dataCoverageScore: vector.dataCoverageScore ?? 0,
    scoreAvailable,
    missingDimensions: vector.missingDimensions ?? [],
    mappingVersion: vector.mappingVersion,
  };
}
