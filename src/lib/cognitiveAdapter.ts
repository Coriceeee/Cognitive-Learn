export type CognitiveCode = "SCI" | "MAS" | "CSL" | "GVI" | "BDI" | "FRI" | "CRI";

export type CognitiveSourceField = {
  key: string;
  label: string;
  value: number;
  unit: "%" | "lần/tháng" | "điểm";
};

export type CognitiveSourceDetail = {
  status: "OBSERVED_INPUT" | "DERIVED" | "DIRECT_VALUE" | "MISSING";
  sourceLabel: string;
  fields: CognitiveSourceField[];
  formula: string;
  note: string;
};

export type CognitiveVector = Record<CognitiveCode, number> & {
  timestamp: string;
  availableDimensions?: CognitiveCode[];
  missingDimensions?: CognitiveCode[];
  derivationNotes?: Partial<Record<CognitiveCode, string>>;
  sourceDetails?: Partial<Record<CognitiveCode, CognitiveSourceDetail>>;
  mappingVersion?: string;
  dataCoverageScore?: number;
};

const CODES: CognitiveCode[] = ["SCI", "MAS", "CSL", "GVI", "BDI", "FRI", "CRI"];

export const COGNITIVE_MAPPING_VERSION = "cla-cognitive-proxy-v2" as const;
export const COGNITIVE_CRI_WEIGHTS = { SCI: 0.5, MAS: 0.3, CSL: 0.2 } as const;
export const COGNITIVE_GVI_MULTIPLIER = 20;
export const COGNITIVE_FRI_WEIGHTS = { taskAbandonmentRate: 0.6, contextSwitchRate: 0.4 } as const;

export const NOESIS_PRODUCTION_THRESHOLDS = {
  ordinaryDimensions: { goodAtLeast: 75, normalAtLeast: 45, riskBelow: 45 },
  riskDirectionDimensions: { goodBelow: 40, normalAtLeast: 40, riskAtLeast: 60 },
  overallRisk: { highAtLeast: 70, mediumAtLeast: 40, lowRequiresBothFRIAndBDI: true },
} as const;

type NumberEntry = { value: number; key: string; scope: "profile" | "behavior" | "cognitiveMetrics" };

function asObject(input: unknown): Record<string, unknown> {
  return input !== null && typeof input === "object" && !Array.isArray(input)
    ? input as Record<string, unknown>
    : {};
}

function validNumber(value: unknown, min = 0, max = 100): number | undefined {
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value !== "number" && typeof value !== "string") return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
}

function firstNumberEntry(source: Record<string, unknown>, names: string[], min = 0, max = 100): NumberEntry | undefined {
  const behavior = asObject(source.behavior);
  const metrics = asObject(source.cognitiveMetrics);
  const scopes: Array<{ value: Record<string, unknown>; scope: NumberEntry["scope"] }> = [
    { value: source, scope: "profile" },
    { value: behavior, scope: "behavior" },
    { value: metrics, scope: "cognitiveMetrics" },
  ];
  for (const name of names) {
    for (const item of scopes) {
      const n = validNumber(item.value[name], min, max);
      if (n !== undefined) return { value: n, key: name, scope: item.scope };
    }
  }
  return undefined;
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

const FIELD_LABELS: Record<string, { label: string; unit: CognitiveSourceField["unit"] }> = {
  planCompletionRate: { label: "Mức hoàn thành kế hoạch", unit: "%" },
  actionConsistency: { label: "Mức nhất quán hành động", unit: "%" },
  studyConsistency: { label: "Mức duy trì học tập", unit: "%" },
  motivationLevel: { label: "Động lực tự đánh giá", unit: "%" },
  learningStrategy: { label: "Mức áp dụng chiến lược học", unit: "%" },
  goalSwitchFrequency: { label: "Số lần đổi mục tiêu trong tháng", unit: "lần/tháng" },
  taskAbandonmentRate: { label: "Tỷ lệ nhiệm vụ bỏ dở", unit: "%" },
  contextSwitchRate: { label: "Tỷ lệ chuyển ngữ cảnh", unit: "%" },
  previousPlanCompletionRate: { label: "Mức hoàn thành ở lần ghi nhận trước", unit: "%" },
};

function sourceField(entry: NumberEntry): CognitiveSourceField {
  const meta = FIELD_LABELS[entry.key] ?? { label: entry.key, unit: "điểm" as const };
  return { key: entry.key, label: meta.label, value: entry.value, unit: meta.unit };
}

function sourceLabel(entries: NumberEntry[]): string {
  if (entries.some(entry => entry.scope === "cognitiveMetrics")) return "Bản ghi chỉ số Cognitive đã lưu";
  if (entries.some(entry => entry.scope === "behavior")) return "ORIGO · Thông tin hành vi học tập";
  return "ORIGO · Hồ sơ học tập";
}

function missingDetail(formula: string, note: string): CognitiveSourceDetail {
  return { status: "MISSING", sourceLabel: "Chưa có dữ liệu nguồn hợp lệ", fields: [], formula, note };
}

export function createCognitiveVector(state: unknown): CognitiveVector {
  const input = asObject(state);
  const availableDimensions: CognitiveCode[] = [];
  const derivationNotes: Partial<Record<CognitiveCode, string>> = {};
  const sourceDetails: Partial<Record<CognitiveCode, CognitiveSourceDetail>> = {};
  const values = {} as Record<CognitiveCode, number>;

  function set(code: CognitiveCode, value: number | undefined, note: string, detail: CognitiveSourceDetail) {
    if (value === undefined) {
      values[code] = 0; // Legacy numeric contract; marked missing below.
      sourceDetails[code] = detail;
    } else {
      values[code] = clamp(value);
      availableDimensions.push(code);
      derivationNotes[code] = note;
      sourceDetails[code] = detail;
    }
  }

  const consistencyEntry = firstNumberEntry(input, ["SCI", "sci", "actionConsistency", "studyConsistency", "planCompletionRate"]);
  const motivationEntry = firstNumberEntry(input, ["MAS", "mas", "motivationLevel", "motivation"]);
  const strategyEntry = firstNumberEntry(input, ["CSL", "csl", "learningStrategy"]);
  const goalFrequencyEntry = firstNumberEntry(input, ["goalSwitchFrequency"], 0, 10000);
  const completionEntry = firstNumberEntry(input, ["planCompletionRate"]);
  const previousCompletionEntry = firstNumberEntry(input, ["previousPlanCompletionRate"]);
  const abandonmentEntry = firstNumberEntry(input, ["taskAbandonmentRate"]);
  const switchingEntry = firstNumberEntry(input, ["contextSwitchRate"]);

  set("SCI", consistencyEntry?.value,
    "Proxy từ độ hoàn thành/nhất quán hành động; chưa kiểm định thang đo SCI.",
    consistencyEntry ? {
      status: ["SCI", "sci"].includes(consistencyEntry.key) ? "DIRECT_VALUE" : "OBSERVED_INPUT",
      sourceLabel: sourceLabel([consistencyEntry]),
      fields: [sourceField(consistencyEntry)],
      formula: ["SCI", "sci"].includes(consistencyEntry.key)
        ? "Dùng giá trị SCI được lưu trực tiếp."
        : "SCI = lấy tín hiệu hợp lệ đầu tiên theo thứ tự SCI/sci → actionConsistency → studyConsistency → planCompletionRate; sau đó giới hạn 0–100 và làm tròn.",
      note: "Trong bản code hiện tại, SCI chủ yếu dùng một biến đại diện; chưa tính đầy đủ mục tiêu + kế hoạch + hành động."
    } : missingDetail("Chưa tính SCI.", "Cần có mức hoàn thành kế hoạch hoặc chỉ báo nhất quán hành động trong ORIGO."));

  set("MAS", motivationEntry?.value,
    "Proxy tự báo cáo động lực; chưa kiểm định thang đo MAS.",
    motivationEntry ? {
      status: ["MAS", "mas"].includes(motivationEntry.key) ? "DIRECT_VALUE" : "OBSERVED_INPUT",
      sourceLabel: sourceLabel([motivationEntry]),
      fields: [sourceField(motivationEntry)],
      formula: ["MAS", "mas"].includes(motivationEntry.key)
        ? "Dùng giá trị MAS được lưu trực tiếp."
        : "MAS = lấy tín hiệu hợp lệ đầu tiên theo thứ tự MAS/mas → motivationLevel → motivation; sau đó giới hạn 0–100 và làm tròn.",
      note: "Đây là tự đánh giá động lực; chưa đo đầy đủ ý nghĩa học tập, sự kiên trì hoặc hành vi bỏ dở."
    } : missingDetail("Chưa tính MAS.", "Cần có mức động lực tự đánh giá trong ORIGO."));

  set("CSL", strategyEntry?.value,
    "Chỉ số chiến lược được nhập/cung cấp; chưa kiểm định CSL.",
    strategyEntry ? {
      status: ["CSL", "csl"].includes(strategyEntry.key) ? "DIRECT_VALUE" : "OBSERVED_INPUT",
      sourceLabel: sourceLabel([strategyEntry]),
      fields: [sourceField(strategyEntry)],
      formula: ["CSL", "csl"].includes(strategyEntry.key)
        ? "Dùng giá trị CSL được lưu trực tiếp."
        : "CSL = lấy tín hiệu hợp lệ đầu tiên theo thứ tự CSL/csl → learningStrategy; sau đó giới hạn 0–100 và làm tròn.",
      note: "Biến hiện tại phản ánh chiến lược học được cung cấp; chưa đo trực tiếp độ ổn định nhận thức, tập trung hay dao động quyết định."
    } : missingDetail("Chưa tính CSL.", "Cần có mức áp dụng chiến lược học trong ORIGO."));

  const directGviEntry = firstNumberEntry(input, ["GVI", "gvi"]);
  const gviValue = directGviEntry?.value ?? (goalFrequencyEntry !== undefined ? goalFrequencyEntry.value * COGNITIVE_GVI_MULTIPLIER : undefined);
  const gviFields = directGviEntry ? [directGviEntry] : goalFrequencyEntry ? [goalFrequencyEntry] : [];
  set("GVI", gviValue,
    "Quy tắc thử nghiệm: số lần đổi mục tiêu mỗi tháng × 20; không phải hiệu ứng đã đo.",
    gviValue !== undefined ? {
      status: directGviEntry ? "DIRECT_VALUE" : "DERIVED",
      sourceLabel: sourceLabel(gviFields),
      fields: gviFields.map(sourceField),
      formula: directGviEntry ? "Dùng giá trị GVI được lưu trực tiếp." : `GVI = min(100, số lần đổi mục tiêu trong tháng × ${COGNITIVE_GVI_MULTIPLIER}).`,
      note: "Giá trị cao hơn nghĩa là mục tiêu thay đổi nhiều hơn; không tự động có nghĩa là lựa chọn sai."
    } : missingDetail(`GVI = số lần đổi mục tiêu/tháng × ${COGNITIVE_GVI_MULTIPLIER}.`, "Cần ghi nhận số lần thay đổi mục tiêu trong một tháng."));

  const directBdiEntry = firstNumberEntry(input, ["BDI", "bdi"]);
  const bdiValue = directBdiEntry?.value ?? (
    completionEntry !== undefined && previousCompletionEntry !== undefined
      ? Math.abs(completionEntry.value - previousCompletionEntry.value) : undefined
  );
  const bdiFields = directBdiEntry ? [directBdiEntry] : [completionEntry, previousCompletionEntry].filter((entry): entry is NumberEntry => Boolean(entry));
  set("BDI", bdiValue,
    "Chênh lệch hành vi giữa hai quan sát; không dùng 100 − completion để giả lập biến động.",
    bdiValue !== undefined ? {
      status: directBdiEntry ? "DIRECT_VALUE" : "DERIVED",
      sourceLabel: sourceLabel(bdiFields),
      fields: bdiFields.map(sourceField),
      formula: directBdiEntry ? "Dùng giá trị BDI được lưu trực tiếp." : "BDI = |mức hoàn thành hiện tại − mức hoàn thành ở lần ghi nhận trước|.",
      note: "BDI cho biết mức thay đổi, không cho biết thay đổi đó tốt lên hay xấu đi. Cần so sánh hai lần ghi nhận tương thích."
    } : missingDetail("BDI = |lần hiện tại − lần trước|.", "Cần ít nhất hai lần ghi nhận tỷ lệ hoàn thành kế hoạch hợp lệ."));

  const directFriEntry = firstNumberEntry(input, ["FRI", "fri"]);
  const friValue = directFriEntry?.value ?? (
    abandonmentEntry !== undefined && switchingEntry !== undefined
      ? abandonmentEntry.value * COGNITIVE_FRI_WEIGHTS.taskAbandonmentRate + switchingEntry.value * COGNITIVE_FRI_WEIGHTS.contextSwitchRate : undefined
  );
  const friFields = directFriEntry ? [directFriEntry] : [abandonmentEntry, switchingEntry].filter((entry): entry is NumberEntry => Boolean(entry));
  set("FRI", friValue,
    "Proxy quy tắc từ bỏ dở nhiệm vụ và chuyển ngữ cảnh; chưa xác nhận mệt mỏi thực tế.",
    friValue !== undefined ? {
      status: directFriEntry ? "DIRECT_VALUE" : "DERIVED",
      sourceLabel: sourceLabel(friFields),
      fields: friFields.map(sourceField),
      formula: directFriEntry ? "Dùng giá trị FRI được lưu trực tiếp." : `FRI = ${COGNITIVE_FRI_WEIGHTS.taskAbandonmentRate.toString().replace(".", ",")} × tỷ lệ nhiệm vụ bỏ dở + ${COGNITIVE_FRI_WEIGHTS.contextSwitchRate.toString().replace(".", ",")} × tỷ lệ chuyển ngữ cảnh.`,
      note: "Đây chỉ là tín hiệu hành vi cần xem xét thêm; không phải chẩn đoán mệt mỏi hoặc sức khỏe."
    } : missingDetail(`FRI = ${COGNITIVE_FRI_WEIGHTS.taskAbandonmentRate.toString().replace(".", ",")} × bỏ dở + ${COGNITIVE_FRI_WEIGHTS.contextSwitchRate.toString().replace(".", ",")} × chuyển ngữ cảnh.`, "Cần cả hai tỷ lệ: nhiệm vụ bỏ dở và chuyển ngữ cảnh."));

  const directCriEntry = firstNumberEntry(input, ["CRI", "cri"]);
  const allCore = ["SCI", "MAS", "CSL"].every(code => availableDimensions.includes(code as CognitiveCode));
  const criValue = directCriEntry?.value ?? (allCore
    ? values.SCI * COGNITIVE_CRI_WEIGHTS.SCI + values.MAS * COGNITIVE_CRI_WEIGHTS.MAS + values.CSL * COGNITIVE_CRI_WEIGHTS.CSL : undefined);
  const criFields = directCriEntry
    ? [directCriEntry]
    : allCore
      ? [
          { value: values.SCI, key: "SCI", scope: "cognitiveMetrics" as const },
          { value: values.MAS, key: "MAS", scope: "cognitiveMetrics" as const },
          { value: values.CSL, key: "CSL", scope: "cognitiveMetrics" as const },
        ]
      : [];
  set("CRI", criValue,
    "Tổng hợp quy tắc từ SCI/MAS/CSL; chưa kiểm định CRI.",
    criValue !== undefined ? {
      status: directCriEntry ? "DIRECT_VALUE" : "DERIVED",
      sourceLabel: directCriEntry ? sourceLabel(criFields) : "Tính từ ba chỉ báo nền tảng NOESIS",
      fields: directCriEntry ? [sourceField(directCriEntry)] : [
        { key: "SCI", label: "SCI", value: values.SCI, unit: "điểm" },
        { key: "MAS", label: "MAS", value: values.MAS, unit: "điểm" },
        { key: "CSL", label: "CSL", value: values.CSL, unit: "điểm" },
      ],
      formula: directCriEntry ? "Dùng giá trị CRI được lưu trực tiếp." : `CRI = ${COGNITIVE_CRI_WEIGHTS.SCI.toString().replace(".", ",")} × SCI + ${COGNITIVE_CRI_WEIGHTS.MAS.toString().replace(".", ",")} × MAS + ${COGNITIVE_CRI_WEIGHTS.CSL.toString().replace(".", ",")} × CSL.`,
      note: "CRI phụ thuộc SCI/MAS/CSL; không phải phép đo độc lập về độ tin cậy hay trí thông minh."
    } : missingDetail(`CRI = ${COGNITIVE_CRI_WEIGHTS.SCI.toString().replace(".", ",")} × SCI + ${COGNITIVE_CRI_WEIGHTS.MAS.toString().replace(".", ",")} × MAS + ${COGNITIVE_CRI_WEIGHTS.CSL.toString().replace(".", ",")} × CSL.`, "Cần đủ SCI, MAS và CSL nếu chưa có CRI được lưu trực tiếp."));

  const missingDimensions = CODES.filter(code => !availableDimensions.includes(code));
  return {
    ...values,
    timestamp: new Date().toISOString(),
    availableDimensions,
    missingDimensions,
    derivationNotes,
    sourceDetails,
    mappingVersion: COGNITIVE_MAPPING_VERSION,
    dataCoverageScore: Math.round((availableDimensions.length / CODES.length) * 100),
  };
}
