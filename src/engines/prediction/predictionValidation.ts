import type { PredictionInput, PredictionInputAudit } from "./predictionTypes";

const REQUIRED_DIMENSIONS = ["SCI", "MAS", "CSL", "CRI", "GVI", "BDI", "FRI"] as const;

type ValidationOptions = {
  cognitiveAvailable?: boolean;
  availableDimensions?: readonly string[];
};

function checkRange(label: string, value: unknown, min: number, max: number, errors: string[]): void {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    errors.push(`${label}: thiếu giá trị số hữu hạn.`);
    return;
  }
  if (value < min || value > max) errors.push(`${label}: ${value} nằm ngoài phạm vi ${min}–${max}.`);
}

/** Strict, non-imputing validation. A measured zero is valid; missing or invalid inputs block output. */
export function validatePredictionInput(
  input: PredictionInput | null | undefined,
  options: ValidationOptions = {},
): PredictionInputAudit {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!input || typeof input !== "object") {
    return { version: "cla-prediction-input-v1", status: "BLOCKED",
      errors: ["Không có dữ liệu đầu vào để tạo kịch bản."], warnings };
  }
  if (options.cognitiveAvailable === false) errors.push("NOESIS chưa xác nhận đủ dữ liệu Cognitive hợp lệ.");
  if (options.availableDimensions) {
    const available = new Set(options.availableDimensions);
    for (const code of REQUIRED_DIMENSIONS) {
      if (!available.has(code)) errors.push(`Thiếu phép đo ${code}; số 0 kỹ thuật không được xem là quan sát.`);
    }
  }
  checkRange("Điểm hiện tại", input.currentScore, 0, 10, errors);
  checkRange("Mốc tham chiếu", input.targetScore, 0, 10, errors);
  checkRange("Tỷ lệ hoàn thành kế hoạch", input.completionRate, 0, 100, errors);
  if (!input.cognitiveVector || typeof input.cognitiveVector !== "object") {
    errors.push("Thiếu Cognitive Vector.");
  } else {
    for (const code of REQUIRED_DIMENSIONS) checkRange(`Chỉ báo ${code}`, input.cognitiveVector[code], 0, 100, errors);
    // A full CognitiveVector can carry availability metadata even though the
    // legacy scenario input type only requires numeric fields. Never promote
    // its numeric missing-value placeholders to observations.
    const vector = input.cognitiveVector as PredictionInput["cognitiveVector"] & {
      availableDimensions?: unknown;
      missingDimensions?: unknown;
    };
    if ("availableDimensions" in vector) {
      const available = vector.availableDimensions;
      if (!Array.isArray(available)) {
        errors.push("Metadata chiều Cognitive khả dụng không hợp lệ.");
      } else {
        for (const code of REQUIRED_DIMENSIONS) {
          if (available.filter(value => value === code).length !== 1) {
            errors.push(`Thiếu hoặc trùng phép đo ${code} trong Cognitive Vector.`);
          }
        }
      }
    }
    if ("missingDimensions" in vector) {
      const missing = vector.missingDimensions;
      if (!Array.isArray(missing) || missing.length !== 0) {
        errors.push("Cognitive Vector còn chiều thiếu hoặc metadata thiếu không hợp lệ.");
      }
    }
  }
  if (typeof input.studyHoursPerWeek !== "number" || !Number.isFinite(input.studyHoursPerWeek)
    || input.studyHoursPerWeek < 0 || input.studyHoursPerWeek > 168) {
    warnings.push("Số giờ học/tuần chưa có giá trị hợp lệ; biến này không tham gia công thức dự báo hiện tại.");
  } else {
    warnings.push("Số giờ học/tuần được ghi nhận nhưng không tham gia công thức dự báo hiện tại.");
  }
  return { version: "cla-prediction-input-v1", status: errors.length === 0 ? "READY" : "BLOCKED", errors, warnings };
}
