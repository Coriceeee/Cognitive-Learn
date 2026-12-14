import type { CognitiveResult } from "../engines/cognitive/cognitiveEngine.ts";
import type { CognitiveCode, CognitiveSourceDetail, CognitiveSourceField } from "./cognitiveAdapter.ts";
import { explainCognitiveComposite } from "./cognitiveExplanation.ts";
import { NOESIS_INDEX_SPEC, NOESIS_SPEC_VERSION, NOESIS_VALIDATION_STATUS } from "./noesisIndexSpecification.ts";

export const NOESIS_EVIDENCE_VIEW_VERSION = "cla-noesis-evidence-view-v1" as const;
const INDEX_ORDER: readonly CognitiveCode[] = ["SCI", "MAS", "CSL", "CRI", "GVI", "BDI", "FRI"];

export type NoesisEvidenceIndexStatus =
  | "OBSERVED_INPUT"
  | "DIRECT_VALUE"
  | "DERIVED"
  | "MISSING"
  | "SOURCE_METADATA_UNAVAILABLE"
  | "INCONSISTENT_METADATA";

export type NoesisEvidenceIndex = {
  code: CognitiveCode;
  canonicalName: string;
  value: number | null;
  status: NoesisEvidenceIndexStatus;
  statusLabel: string;
  sourceLabel: string;
  fields: readonly CognitiveSourceField[];
  formula: string;
  note: string;
  designDefinition: string;
  codeReference: string;
  researchOnlyInputs: readonly string[];
  sourceVerification: "NOT_INDEPENDENTLY_VERIFIED";
};

export type NoesisEvidenceRecordView = {
  schemaVersion: typeof NOESIS_EVIDENCE_VIEW_VERSION;
  recordKind: "LIVE_SESSION_VIEW";
  persistence: "NOT_PERSISTED";
  recordId: null;
  inputSnapshotId: null;
  generatedAt: string | null;
  generatedAtMeaning: string;
  engine: {
    name: "CognitiveEngine";
    mappingVersion: string;
    specificationVersion: string;
    validationStatus: typeof NOESIS_VALIDATION_STATUS;
    datasetVersion: null;
    codeCommitHash: null;
  };
  output: {
    type: "cognitive-composite-proxy";
    label: "Điểm tổng hợp NOESIS";
    value: number | null;
    unit: "điểm trên thang 0–100";
    status: "AVAILABLE" | "INSUFFICIENT_DATA";
    traceStatus: "TRACE_MATCH" | "INCONSISTENT" | "INSUFFICIENT_DATA";
  };
  coverage: {
    available: number;
    total: 7;
    percent: number;
    meaning: string;
  };
  factors: readonly {
    code: string;
    value: number;
    weight: number;
    contribution: number;
  }[];
  indices: readonly NoesisEvidenceIndex[];
  uncertainty: {
    status: "NOT_CALIBRATED";
    displayValue: null;
    enginePlaceholderValue: number;
    explanation: string;
    trend: "UNKNOWN";
  };
  limitations: readonly string[];
};

function isValidTimestamp(value: unknown): value is string {
  return typeof value === "string"
    && value.length > 0
    && Number.isFinite(Date.parse(value));
}

function statusFor(detail: CognitiveSourceDetail | undefined, available: boolean): {
  status: NoesisEvidenceIndexStatus;
  label: string;
} {
  if (!available) return { status: "MISSING", label: "Chưa có dữ liệu hợp lệ" };
  if (!detail) return { status: "SOURCE_METADATA_UNAVAILABLE", label: "Có giá trị, thiếu metadata nguồn" };
  if (detail.status === "MISSING") return { status: "INCONSISTENT_METADATA", label: "Metadata không khớp trạng thái dữ liệu" };
  if (detail.status === "DIRECT_VALUE") return { status: "DIRECT_VALUE", label: "Giá trị proxy lưu trực tiếp" };
  if (detail.status === "DERIVED") return { status: "DERIVED", label: "Được tính từ đầu vào" };
  return { status: "OBSERVED_INPUT", label: "Tín hiệu đầu vào được ghi nhận" };
}

/**
 * Builds a read-only explanation from the current CognitiveResult.
 * It deliberately does not mint a snapshot ID, participant ID, dataset version,
 * commit hash, calibrated confidence, or persisted/immutable evidence claim.
 */
export function buildNoesisEvidenceRecord(cognitive: CognitiveResult): NoesisEvidenceRecordView {
  const vector = cognitive.vector;
  const available = new Set(vector?.availableDimensions ?? []);
  const indices = INDEX_ORDER.map(code => {
    const observed = available.has(code)
      && cognitive.dimensions?.filter(item => item.code === code && item.available === true && Number.isFinite(item.value)).length === 1
      && Number.isFinite(cognitive[code]);
    const detail = vector?.sourceDetails?.[code];
    const state = statusFor(detail, observed);
    const spec = NOESIS_INDEX_SPEC[code];
    const fields = observed && detail && detail.status !== "MISSING" ? detail.fields : [];
    const sourceLabel = !observed
      ? "Không có đầu vào hợp lệ trong vector hiện tại."
      : detail?.sourceLabel ?? "Bản ghi hiện tại không lưu metadata để xác định nguồn đầu vào cụ thể.";
    const formula = !observed
      ? detail?.formula ?? "Chưa thể tính do thiếu đầu vào hợp lệ."
      : detail?.formula ?? `Không lưu công thức thực tế của bản ghi này. Đặc tả production hiện hành: ${spec.productionProxy}`;
    const note = !observed
      ? detail?.note ?? "Không diễn giải ô số 0 kỹ thuật thành quan sát."
      : detail?.note ?? "Bản ghi có giá trị nhưng thiếu metadata nguồn; không thể tái dựng chính xác trường đầu vào lịch sử.";

    return {
      code,
      canonicalName: spec.canonicalName,
      value: observed ? cognitive[code] : null,
      status: state.status,
      statusLabel: state.label,
      sourceLabel,
      fields,
      formula,
      note,
      designDefinition: spec.designDefinition,
      codeReference: spec.codeReference,
      researchOnlyInputs: spec.researchOnlyInputs,
      sourceVerification: "NOT_INDEPENDENTLY_VERIFIED" as const,
    };
  });

  const trace = explainCognitiveComposite(cognitive);
  const scoreAvailable = cognitive.scoreAvailable === true && Number.isFinite(cognitive.overallScore);
  const mappingVersion = cognitive.mappingVersion ?? vector?.mappingVersion ?? "UNKNOWN";
  const generatedAt = isValidTimestamp(vector?.timestamp) ? vector.timestamp : null;
  const availableCount = indices.filter(item => item.value !== null).length;

  return {
    schemaVersion: NOESIS_EVIDENCE_VIEW_VERSION,
    recordKind: "LIVE_SESSION_VIEW",
    persistence: "NOT_PERSISTED",
    recordId: null,
    inputSnapshotId: null,
    generatedAt,
    generatedAtMeaning: "Thời điểm bộ tính tạo vector đang hiển thị; không phải thời điểm gốc của từng dữ liệu đầu vào.",
    engine: {
      name: "CognitiveEngine",
      mappingVersion,
      specificationVersion: NOESIS_SPEC_VERSION,
      validationStatus: NOESIS_VALIDATION_STATUS,
      datasetVersion: null,
      codeCommitHash: null,
    },
    output: {
      type: "cognitive-composite-proxy",
      label: "Điểm tổng hợp NOESIS",
      value: scoreAvailable ? cognitive.overallScore : null,
      unit: "điểm trên thang 0–100",
      status: scoreAvailable ? "AVAILABLE" : "INSUFFICIENT_DATA",
      traceStatus: trace.status,
    },
    coverage: {
      available: availableCount,
      total: 7,
      percent: Math.round((availableCount / 7) * 100),
      meaning: "Độ phủ cho biết số chiều có dữ liệu hợp lệ, không phải độ chính xác, độ tin cậy hoặc mức xác minh.",
    },
    factors: trace.status === "TRACE_MATCH"
      ? trace.factors.flatMap(factor => factor.value !== null && factor.contribution !== null
        ? [{ code: factor.code, value: factor.value, weight: factor.weight, contribution: factor.contribution }]
        : [])
      : [],
    indices,
    uncertainty: {
      status: "NOT_CALIBRATED",
      displayValue: null,
      enginePlaceholderValue: cognitive.confidenceScore,
      explanation: "Engine hiện gán confidenceScore = 0 làm giá trị placeholder. Không hiển thị thành 0% và không diễn giải là xác suất hay mức tin cậy.",
      trend: "UNKNOWN",
    },
    limitations: [
      "Đây là bản xem giải thích theo phiên hiện tại, không phải Evidence Record bất biến đã lưu trên máy chủ.",
      "Không có snapshot ID, dataset version hoặc code commit hash được gắn với kết quả hiện tại; hệ thống không tự tạo giá trị thay thế.",
      "Nguồn đầu vào có thể là dữ liệu tự khai báo hoặc bản ghi chỉ số đã lưu. Metadata hiện tại không chứng minh dữ liệu đã được xác minh độc lập.",
      "SCI, MAS, CSL, CRI và các chỉ báo liên quan vẫn là proxy/quy tắc thử nghiệm, chưa có bằng chứng validity/reliability đủ để gọi là thang đo đã kiểm định.",
      "Không suy ra quan hệ nhân quả, chẩn đoán tâm lý/sức khỏe, xác suất tuyển sinh hoặc quyết định có hệ quả cao từ các chỉ số này.",
      ...trace.limitations,
    ],
  };
}
