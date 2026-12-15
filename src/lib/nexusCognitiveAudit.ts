import { cognitiveResearchReadiness } from "./cognitiveResearchReadiness.ts";

export type CognitiveAuditCheck = {
  name: string;
  status: "PASS" | "WARN" | "FAIL" | "NOT TESTED";
  detail: string;
};

type RecordValue = Record<string, unknown>;

function record(value: unknown): RecordValue {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as RecordValue : {};
}

function displayText(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 500) : fallback;
}

/**
 * Read-only trace for the Admin's own cognitiveMeasurement snapshot.
 * A structurally available proxy is WARN, never scientific PASS.
 */
export function auditCognitiveSnapshot(raw: unknown): CognitiveAuditCheck[] {
  const snapshot = record(raw);
  if (!Object.keys(snapshot).length) {
    return [
      { name: "Snapshot nhận thức", status: "WARN", detail: "Chưa có cognitiveMeasurement của UID Admin hiện tại; không tự tạo điểm hoặc giá trị thay thế." },
      { name: "Kiểm định tâm trắc SCI/MAS/CSL", status: "NOT TESTED", detail: "Chưa có bằng chứng reliability/validity phù hợp; dữ liệu demo và golden case không thay thế nghiên cứu." },
    ];
  }

  const readiness = cognitiveResearchReadiness(raw);
  const vector = record(snapshot.vector);
  const sourceDetails = record(vector.sourceDetails);
  const mappingVersion = displayText(snapshot.mappingVersion, "không ghi");
  const checks: CognitiveAuditCheck[] = [
    {
      name: "Phiên bản mapping",
      status: readiness.mappingVersion ? "WARN" : "FAIL",
      detail: readiness.mappingVersion
        ? `mappingVersion=${mappingVersion}; vectorVersion=${displayText(vector.mappingVersion, "không ghi")}. Phiên bản hợp lệ về cấu trúc, chưa phải xác nhận giá trị khoa học.`
        : `Mapping không hợp lệ hoặc không đồng nhất (snapshot=${mappingVersion}; vector=${displayText(vector.mappingVersion, "không ghi")}); từ chối diễn giải các điểm.`,
    },
    {
      name: "Độ phủ SCI/MAS/CSL",
      status: readiness.availableCount === 3 ? "WARN" : "NOT TESTED",
      detail: `${readiness.availableCount}/3 chỉ số có dữ liệu proxy hợp lệ theo mapping hiện tại. Thiếu dữ liệu không được chuyển thành điểm 0.`,
    },
  ];

  for (const row of readiness.rows) {
    const detail = record(sourceDetails[row.code]);
    const fields = Array.isArray(detail.fields)
      ? detail.fields.map(rawField => {
          const field = record(rawField);
          const label = displayText(field.label ?? field.key, "Trường nguồn");
          const value = typeof field.value === "number" && Number.isFinite(field.value) ? String(field.value) : "không hợp lệ";
          const unit = displayText(field.unit, "");
          return `${label}: ${value}${unit}`;
        }).join("; ")
      : "";
    const source = displayText(detail.sourceLabel, "Chưa xác định nguồn");
    const formula = displayText(detail.formula, "Không có công thức được lưu trong snapshot.");
    const limitation = displayText(detail.note, row.production);
    checks.push({
      name: `${row.code} · ${row.label}`,
      status: row.status === "PROXY_AVAILABLE" ? "WARN" : "NOT TESTED",
      detail: row.value === null
        ? `Chưa có giá trị hợp lệ. ${row.production} Nguồn: ${source}. ${limitation}`
        : `Giá trị proxy: ${row.value}/100. Nguồn: ${source}. Đầu vào: ${fields || "không có trường nguồn"}. Công thức: ${formula} Giới hạn: ${limitation}`,
    });
  }

  checks.push({
    name: "Kiểm định tâm trắc SCI/MAS/CSL",
    status: "NOT TESTED",
    detail: "Chưa có bằng chứng reliability/validity độc lập trên quần thể học sinh phù hợp. Không coi proxy, mapping hay tính xác định của code là thang đo đã kiểm định.",
  });
  checks.push({
    name: "Dự báo cá nhân và hiệu quả can thiệp",
    status: "NOT TESTED",
    detail: "Các chỉ số này không tự tạo xác suất trúng tuyển, kết quả thi hoặc hiệu quả nhân quả của can thiệp.",
  });
  return checks;
}
