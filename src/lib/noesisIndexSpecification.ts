import type { CognitiveCode } from "./cognitiveAdapter.ts";
import {
  COGNITIVE_CRI_WEIGHTS,
  COGNITIVE_FRI_WEIGHTS,
  COGNITIVE_GVI_MULTIPLIER,
  COGNITIVE_MAPPING_VERSION,
} from "./cognitiveAdapter.ts";
import { COGNITIVE_COMPOSITE_WEIGHTS } from "./cognitiveCompositeFormula.ts";

/**
 * CP138 makes the distinction explicit between the original design construct,
 * the proxy currently calculated by the production website, and research-only
 * fields proposed by the validation protocol.
 *
 * This is documentation/provenance metadata. It does not alter a score.
 */
export const NOESIS_SPEC_VERSION = "cla-noesis-transparency-v1" as const;
export const NOESIS_VALIDATION_STATUS = "EXPERIMENTAL_PROXY_NOT_VALIDATED" as const;
export const NOESIS_PRODUCTION_MAPPING_VERSION = COGNITIVE_MAPPING_VERSION;
export const NOESIS_COMPOSITE_TRACE_VERSION = "cla-composite-explain-v1" as const;

export type NoesisIndexSpecification = {
  canonicalName: string;
  designDefinition: string;
  productionProxy: string;
  productionInputs: readonly string[];
  researchOnlyInputs: readonly string[];
  codeReference: string;
  validationStatus: typeof NOESIS_VALIDATION_STATUS;
};

export const NOESIS_INDEX_SPEC = {
  SCI: {
    canonicalName: "Self Coherence Index",
    designDefinition: "Mức độ nhất quán giữa mục tiêu học tập, kế hoạch đã lập và hành động thực tế.",
    productionProxy: "Ưu tiên giá trị SCI/sci được lưu trực tiếp; nếu không có, lấy một trường hợp lệ đầu tiên theo thứ tự actionConsistency → studyConsistency → planCompletionRate. Đây là một tín hiệu đại diện, chưa phải phép đối chiếu đầy đủ cả ba thành phần.",
    productionInputs: ["SCI", "sci", "actionConsistency", "studyConsistency", "planCompletionRate"],
    researchOnlyInputs: ["plan_completion_rate", "action_consistency", "goal_action_alignment"],
    codeReference: "src/lib/cognitiveAdapter.ts",
    validationStatus: NOESIS_VALIDATION_STATUS,
  },
  MAS: {
    canonicalName: "Meaning Alignment Score",
    designDefinition: "Chỉ số căn chỉnh ý nghĩa; đề xuất ban đầu mô tả các tín hiệu về động lực học tập, khả năng kiên trì và xu hướng bỏ dở mục tiêu.",
    productionProxy: "Ưu tiên giá trị MAS/mas được lưu trực tiếp; nếu không có, lấy motivationLevel hoặc motivation. Bản production hiện chủ yếu dùng một tín hiệu động lực tự báo cáo; chưa đo đầy đủ ý nghĩa học tập, sự kiên trì và hành vi bỏ dở.",
    productionInputs: ["MAS", "mas", "motivationLevel", "motivation"],
    researchOnlyInputs: ["motivation_self_report", "task_persistence_rate", "task_abandonment_rate"],
    codeReference: "src/lib/cognitiveAdapter.ts",
    validationStatus: NOESIS_VALIDATION_STATUS,
  },
  CSL: {
    canonicalName: "Cognitive Stability Level",
    designDefinition: "Chỉ số dự kiến phản ánh độ ổn định hành vi, mức độ tập trung và độ dao động trong quyết định học tập.",
    productionProxy: "Ưu tiên giá trị CSL/csl được lưu trực tiếp; nếu không có, lấy learningStrategy. Bản production hiện dùng mức áp dụng chiến lược học tự báo cáo, chưa đo trực tiếp độ ổn định hành vi, tập trung hoặc dao động quyết định.",
    productionInputs: ["CSL", "csl", "learningStrategy"],
    researchOnlyInputs: ["behavior_consistency", "goal_switch_rate", "context_switch_rate"],
    codeReference: "src/lib/cognitiveAdapter.ts",
    validationStatus: NOESIS_VALIDATION_STATUS,
  },
  CRI: {
    canonicalName: "Cognitive Reliability Index",
    designDefinition: "Chỉ số tổng hợp phụ thuộc vào SCI, MAS và CSL; không phải một phép đo độc lập về độ tin cậy tâm trắc.",
    productionProxy: "Ưu tiên CRI/cri được lưu trực tiếp; nếu không có và cả SCI, MAS, CSL đều hợp lệ, tính CRI = 0,5 × SCI + 0,3 × MAS + 0,2 × CSL.",
    productionInputs: ["CRI", "cri", "SCI", "MAS", "CSL"],
    researchOnlyInputs: [],
    codeReference: "src/lib/cognitiveAdapter.ts",
    validationStatus: NOESIS_VALIDATION_STATUS,
  },
  GVI: {
    canonicalName: "Goal Volatility Index",
    designDefinition: "Tín hiệu mô tả tần suất thay đổi mục tiêu học tập trong một khoảng thời gian.",
    productionProxy: `Ưu tiên GVI/gvi được lưu trực tiếp; nếu không có, tính số lần đổi mục tiêu trong tháng × ${COGNITIVE_GVI_MULTIPLIER}, sau đó giới hạn trong khoảng 0–100 và làm tròn.`,
    productionInputs: ["GVI", "gvi", "goalSwitchFrequency"],
    researchOnlyInputs: [],
    codeReference: "src/lib/cognitiveAdapter.ts",
    validationStatus: NOESIS_VALIDATION_STATUS,
  },
  BDI: {
    canonicalName: "Behavior Drift Index",
    designDefinition: "Tín hiệu mô tả mức chênh lệch hành vi giữa hai lần ghi nhận tương thích.",
    productionProxy: "Ưu tiên BDI/bdi được lưu trực tiếp; nếu không có, tính giá trị tuyệt đối của chênh lệch tỷ lệ hoàn thành kế hoạch hiện tại và lần ghi nhận trước.",
    productionInputs: ["BDI", "bdi", "planCompletionRate", "previousPlanCompletionRate"],
    researchOnlyInputs: [],
    codeReference: "src/lib/cognitiveAdapter.ts",
    validationStatus: NOESIS_VALIDATION_STATUS,
  },
  FRI: {
    canonicalName: "Fatigue Risk Index",
    designDefinition: "Tín hiệu hành vi thử nghiệm liên quan đến nhiệm vụ bỏ dở và chuyển đổi ngữ cảnh; không phải phép đo sức khỏe hoặc chẩn đoán mệt mỏi.",
    productionProxy: `Ưu tiên FRI/fri được lưu trực tiếp; nếu không có, tính ${COGNITIVE_FRI_WEIGHTS.taskAbandonmentRate} × tỷ lệ nhiệm vụ bỏ dở + ${COGNITIVE_FRI_WEIGHTS.contextSwitchRate} × tỷ lệ chuyển ngữ cảnh.`,
    productionInputs: ["FRI", "fri", "taskAbandonmentRate", "contextSwitchRate"],
    researchOnlyInputs: [],
    codeReference: "src/lib/cognitiveAdapter.ts",
    validationStatus: NOESIS_VALIDATION_STATUS,
  },
} as const satisfies Record<CognitiveCode, NoesisIndexSpecification>;

export const NOESIS_COMPOSITE_SPEC = {
  overallWeights: COGNITIVE_COMPOSITE_WEIGHTS,
  criWeights: COGNITIVE_CRI_WEIGHTS,
  overallFormulaCodeReference: "src/lib/cognitiveCompositeFormula.ts",
  criFormulaCodeReference: "src/lib/cognitiveAdapter.ts",
  traceVersion: NOESIS_COMPOSITE_TRACE_VERSION,
  effectiveWeightsWhenCriIsDerived: {
    SCI: COGNITIVE_COMPOSITE_WEIGHTS.SCI + COGNITIVE_COMPOSITE_WEIGHTS.CRI * COGNITIVE_CRI_WEIGHTS.SCI,
    MAS: COGNITIVE_COMPOSITE_WEIGHTS.MAS + COGNITIVE_COMPOSITE_WEIGHTS.CRI * COGNITIVE_CRI_WEIGHTS.MAS,
    CSL: COGNITIVE_COMPOSITE_WEIGHTS.CSL + COGNITIVE_COMPOSITE_WEIGHTS.CRI * COGNITIVE_CRI_WEIGHTS.CSL,
  },
} as const;

export const NOESIS_PRODUCTION_THRESHOLDS = {
  ordinaryDimensions: { goodAtLeast: 75, normalAtLeast: 45, riskBelow: 45 },
  riskDirectionDimensions: { goodBelow: 40, normalAtLeast: 40, riskAtLeast: 60 },
  overallRisk: { highAtLeast: 70, mediumAtLeast: 40, lowRequiresBothFRIAndBDI: true },
} as const;
