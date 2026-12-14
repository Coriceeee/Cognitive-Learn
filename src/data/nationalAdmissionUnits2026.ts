/**
 * Official admission-unit directory snapshot from the Ministry of Education and Training.
 *
 * Source: https://tuyensinh.moet.gov.vn/ts/thong-tin
 * The source page reported 405 units on 2026-11-25. This checked-in snapshot contains
 * only the first 20 rows available in the reviewed source excerpt. It is intentionally
 * marked PARTIAL and must never be used as a national institution denominator.
 *
 * Codes and names are copied as published. Classification is explicit and conservative:
 * ambiguous units remain UNKNOWN; no institution, campus, or parent relationship is
 * inferred from a shared name or acronym.
 */
export type NationalEducationLevel =
  | "HIGHER_EDUCATION"
  | "COLLEGE"
  | "UNKNOWN";

export type NationalUnitKind =
  | "INSTITUTION"
  | "CAMPUS"
  | "UNKNOWN";

export type NationalAdmissionSourceCompleteness = "PARTIAL" | "SOURCE_COMPLETE";

export type NationalAdmissionUnitSeed = {
  sourceRow: number;
  code: string;
  name: string;
  educationLevel: NationalEducationLevel;
  unitKind: NationalUnitKind;
  parentCode: string | null;
};

export const nationalAdmissionUnitSource = {
  id: "moet-admission-portal",
  label: "Cổng thông tin tuyển sinh - Bộ Giáo dục và Đào tạo",
  url: "https://tuyensinh.moet.gov.vn/ts/thong-tin",
  sourceAsOf: "2026-11-25",
  retrievedAt: "2026-12-13",
  sourceReportedTotal: 405,
  snapshotEntries: 20,
  scope: "OFFICIAL_ADMISSION_PORTAL_UNITS",
  completeness: "PARTIAL" as NationalAdmissionSourceCompleteness,
  nationalDenominator: null,
  notes: [
    "405 là tổng số đơn vị được cổng tuyển sinh hiển thị tại ngày nguồn, không phải số trường độc lập đã xác minh.",
    "Danh mục có thể chứa trường, học viện, phân hiệu hoặc đơn vị trực thuộc.",
    "Snapshot hiện tại chỉ chứa 20 dòng đầu đã đối chiếu; không đại diện toàn bộ 405 đơn vị.",
    "Danh mục này không thay thế danh mục cơ sở giáo dục nghề nghiệp và trường cao đẳng ngoài phạm vi cổng tuyển sinh.",
    "Có tên/mã trong danh mục không chứng minh trường đang tuyển sinh một ngành cụ thể trong năm hiện tại.",
  ],
};

export const nationalAdmissionUnits2026: readonly NationalAdmissionUnitSeed[] = [
  { sourceRow: 1, code: "AIS", name: "HỌC VIỆN QUỐC TẾ", educationLevel: "UNKNOWN", unitKind: "INSTITUTION", parentCode: null },
  { sourceRow: 2, code: "ANH", name: "HỌC VIỆN AN NINH NHÂN DÂN", educationLevel: "HIGHER_EDUCATION", unitKind: "INSTITUTION", parentCode: null },
  { sourceRow: 3, code: "ANS", name: "TRƯỜNG ĐẠI HỌC AN NINH NHÂN DÂN", educationLevel: "HIGHER_EDUCATION", unitKind: "INSTITUTION", parentCode: null },
  { sourceRow: 4, code: "AUV", name: "TRƯỜNG ĐẠI HỌC MỸ TẠI VIỆT NAM", educationLevel: "HIGHER_EDUCATION", unitKind: "INSTITUTION", parentCode: null },
  { sourceRow: 5, code: "BKA", name: "ĐẠI HỌC BÁCH KHOA HÀ NỘI", educationLevel: "HIGHER_EDUCATION", unitKind: "INSTITUTION", parentCode: null },
  { sourceRow: 6, code: "BMU", name: "TRƯỜNG ĐẠI HỌC Y DƯỢC BUÔN MA THUỘT", educationLevel: "HIGHER_EDUCATION", unitKind: "INSTITUTION", parentCode: null },
  { sourceRow: 7, code: "BPH", name: "HỌC VIỆN BIÊN PHÒNG", educationLevel: "HIGHER_EDUCATION", unitKind: "INSTITUTION", parentCode: null },
  { sourceRow: 8, code: "BUV", name: "TRƯỜNG ĐẠI HỌC ANH QUỐC - VIỆT NAM", educationLevel: "HIGHER_EDUCATION", unitKind: "INSTITUTION", parentCode: null },
  { sourceRow: 9, code: "BVH", name: "HỌC VIỆN CÔNG NGHỆ BƯU CHÍNH VIỄN THÔNG", educationLevel: "HIGHER_EDUCATION", unitKind: "INSTITUTION", parentCode: null },
  { sourceRow: 10, code: "BVS", name: "Học viện Công nghệ Bưu chính viễn thông - Cơ sở tại TP. Hồ Chí Minh", educationLevel: "HIGHER_EDUCATION", unitKind: "CAMPUS", parentCode: "BVH" },
  { sourceRow: 11, code: "BVU", name: "TRƯỜNG ĐẠI HỌC BÀ RỊA - VŨNG TÀU", educationLevel: "HIGHER_EDUCATION", unitKind: "INSTITUTION", parentCode: null },
  { sourceRow: 12, code: "C05", name: "TRƯỜNG CAO ĐẲNG SƯ PHẠM HÀ GIANG", educationLevel: "COLLEGE", unitKind: "INSTITUTION", parentCode: null },
  { sourceRow: 13, code: "C06", name: "TRƯỜNG CAO ĐẲNG CAO BẰNG", educationLevel: "COLLEGE", unitKind: "INSTITUTION", parentCode: null },
  { sourceRow: 14, code: "C10", name: "TRƯỜNG CAO ĐẲNG LẠNG SƠN", educationLevel: "COLLEGE", unitKind: "INSTITUTION", parentCode: null },
  { sourceRow: 15, code: "C11", name: "TRƯỜNG CAO ĐẲNG BẮC KẠN", educationLevel: "COLLEGE", unitKind: "INSTITUTION", parentCode: null },
  { sourceRow: 16, code: "C12", name: "TRƯỜNG CAO ĐẲNG THÁI NGUYÊN", educationLevel: "COLLEGE", unitKind: "INSTITUTION", parentCode: null },
  { sourceRow: 17, code: "C13", name: "TRƯỜNG CAO ĐẲNG SƯ PHẠM YÊN BÁI", educationLevel: "COLLEGE", unitKind: "INSTITUTION", parentCode: null },
  { sourceRow: 18, code: "C14", name: "TRƯỜNG CAO ĐẲNG SƠN LA", educationLevel: "COLLEGE", unitKind: "INSTITUTION", parentCode: null },
  { sourceRow: 19, code: "C16", name: "TRƯỜNG CAO ĐẲNG VĨNH PHÚC", educationLevel: "COLLEGE", unitKind: "INSTITUTION", parentCode: null },
  { sourceRow: 20, code: "C18", name: "TRƯỜNG CAO ĐẲNG BẮC GIANG", educationLevel: "COLLEGE", unitKind: "INSTITUTION", parentCode: null },
] as const;
