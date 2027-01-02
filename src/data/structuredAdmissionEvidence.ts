/** Source-scoped pilot. No automatic admission eligibility, tuition transfer or award. */
export const STRUCTURED_EVIDENCE_VERSION = 'cla-structured-admission-evidence-v3';
const uit = 'https://tuyensinh.uit.edu.vn/hoc-phi-hoc-bong';
const hvnh = 'https://hvnh.edu.vn/hvnh/vi/thong-tin-tuyen-sinh/thong-tin-tuyen-sinh-dai-hoc-chinh-quy-nam-2027-4201.html';
const qnu = 'https://tuyensinh.qnu.edu.vn/vi/tuyen-sinh-dai-hoc-chinh-quy-2027/tb-4395-thong-tin-tuyen-sinh-dai-hoc-chinh-quy-nam-2027-cua-truong-dai-hoc-quy-nhon-0622';
const reviewedOn = '2027-01-02';
export type TuitionEvidence = Readonly<{
  id: string; institutionId: string; institutionLabel: string; cohortYear: number; academicStartYear: number;
  programme: string; programmeLabel: string; currency: 'VND'; unit: 'ACADEMIC_YEAR';
  amount: number; status: 'PUBLISHED_ESTIMATE' | 'PUBLISHED_AMOUNT' | 'PUBLISHED_ANNUAL_AVERAGE'; sourceUrl: string; reviewedOn: string;
}>;
const uitTuition: readonly TuitionEvidence[] = (['STANDARD', 'ADVANCED'] as const).flatMap(programme =>
  (programme === 'STANDARD' ? [37000000,42000000,47000000,53000000] : [55000000,60000000,60000000,65000000])
    .map((amount, i) => ({id: `uit:2025:${programme}:${2025+i}`, institutionId: 'uit', institutionLabel: 'UIT', cohortYear: 2025,
      academicStartYear: 2025+i, programme, programmeLabel: programme === 'STANDARD' ? 'Chương trình chuẩn' : 'Chương trình tiên tiến', currency: 'VND', unit: 'ACADEMIC_YEAR', amount,
      status: 'PUBLISHED_ESTIMATE', sourceUrl: uit, reviewedOn} as const)));

// HCMUS: fee-table programme codes, first academic year of the 2026 intake only.
// The anomalous source code 74240102 (Vật lý học) is withheld; no inferred replacement.
const hcmusSource = 'https://tuyensinh.hcmus.edu.vn/2026-thong-tin-tuyen-sinh/';
const hcmusTuition = [
  ['7420101', 'Sinh học', 38600000],
  ['7420101_DKD', 'Sinh học — tăng cường tiếng Anh', 54600000],
  ['7460108', 'Khoa học dữ liệu', 40500000],
  ['7460108_DKD', 'Khoa học dữ liệu — tăng cường tiếng Anh', 50800000],
  ['7480101_TT', 'Khoa học máy tính — tiên tiến', 70000000],
  ['7480201_DKD', 'Công nghệ thông tin — tăng cường tiếng Anh', 49500000],
  ['7480201_NN', 'Nhóm ngành Máy tính và CNTT', 40500000],
  ['7480107', 'Trí tuệ nhân tạo', 40500000],
  ['7520402', 'Kỹ thuật hạt nhân', 32600000],
  ['7140103', 'Công nghệ giáo dục', 35800000],
  ["7420201", "Công nghệ sinh học", 38600000],
  ["7420201_DKD", "Công nghệ sinh học — tăng cường tiếng Anh", 54600000],
  ["7440102_DKD", "Vật lý học — tăng cường tiếng Anh", 50800000],
  ["7440107", "Công nghệ vật lý điện tử và tin học", 38600000],
  ["7440107_DKD", "Công nghệ vật lý điện tử và tin học — tăng cường tiếng Anh", 50800000],
  ["74401a1", "Công nghệ bán dẫn", 38600000],
  ["7440112", "Hóa học", 38600000],
  ["7440112_DKD", "Hóa học — tăng cường tiếng Anh", 58900000],
  ["7440122", "Khoa học vật liệu", 38600000],
  ["7440122_DKD", "Khoa học vật liệu — tăng cường tiếng Anh", 54600000],
  ["7440201", "Địa chất học", 32600000],
  ["7440206", "Kinh tế đất đai", 38600000],
  ["7440228", "Hải dương học", 32600000],
  ["7440228_DKD", "Hải dương học — tăng cường tiếng Anh", 45000000],
  ["7440301", "Khoa học môi trường", 32600000],
  ["7440301_DKD", "Khoa học môi trường — tăng cường tiếng Anh", 54600000],
  ["7460101", "Toán học", 40500000],
  ["7460112", "Toán ứng dụng", 40500000],
  ["7460112_DKD", "Toán ứng dụng — tăng cường tiếng Anh", 50800000],
  ["7460117", "Toán tin", 40500000],
  ["7460117_DKD", "Toán tin — tăng cường tiếng Anh", 50800000],
  ["7460201", "Thống kê", 40500000],
  ["7510401_DKD", "Công nghệ kỹ thuật hóa học — tăng cường tiếng Anh", 59800000],
  ["7510402", "Công nghệ vật liệu", 40500000],
  ["7510402_DKD", "Công nghệ vật liệu — tăng cường tiếng Anh", 54600000],
  ["7510406", "Công nghệ kỹ thuật môi trường", 32600000],
  ["7520207", "Kỹ thuật điện tử – viễn thông", 40500000],
  ["75202a1", "Thiết kế vi mạch", 40500000],
  ["7520207_DKD", "Kỹ thuật điện tử – viễn thông — tăng cường tiếng Anh", 49000000],
  ["7520403", "Vật lý y khoa", 37000000],
  ["7520403_DKD", "Vật lý y khoa — tăng cường tiếng Anh", 50800000],
  ["7520501", "Kỹ thuật địa chất", 32600000],
  ["7850101", "Quản lý tài nguyên và môi trường", 32600000],
 ] as const;
const ctuSource = 'https://tuyensinh.ctu.edu.vn/dai-hoc-chinh-quy/944-hoc-phi.html';
// Annual averages for the 2026 intake; actual collection depends on credits.
const ctuTuition = [
  ["7220201", "Ngôn ngữ Anh", 28630000],
  ["7220201C", "Ngôn ngữ Anh — chất lượng cao", 44000000],
  ["7220201H", "Ngôn ngữ Anh — cơ sở Hậu Giang", 28630000],
  ["7340101", "Quản trị kinh doanh", 28630000],
  ["7340101C", "Quản trị kinh doanh — chất lượng cao", 44000000],
  ["7340101H", "Quản trị kinh doanh — cơ sở Hậu Giang", 28630000],
  ["7340301", "Kế toán", 28630000],
  ["7340301S", "Kế toán — khu Sóc Trăng", 28630000],
  ["7460108", "Khoa học dữ liệu", 32750000],
  ["7480101", "Khoa học máy tính", 33400000],
  ["7480103", "Kỹ thuật phần mềm", 33400000],
  ["7480107", "Trí tuệ nhân tạo", 33400000],
  ["7480201", "Công nghệ thông tin", 33400000],
  ["7480201C", "Công nghệ thông tin — chất lượng cao", 44000000],
  ["7480201H", "Công nghệ thông tin — cơ sở Hậu Giang", 33400000],
  ["7480202", "An toàn thông tin", 33400000],
  ["7510605", "Logistics và quản lý chuỗi cung ứng", 32750000],
  ["7510605S", "Logistics và quản lý chuỗi cung ứng — khu Sóc Trăng", 32750000],
] as const;
export const tuitionEvidence: readonly TuitionEvidence[] = [
  ...uitTuition,
  ...hcmusTuition.map(([programme, programmeLabel, amount]) => ({
    id: `hcmus:2026:${programme}:2026`, institutionId: 'hcmus', institutionLabel: 'ĐH Khoa học Tự nhiên – ĐHQG-HCM',
    cohortYear: 2026, academicStartYear: 2026, programme, programmeLabel,
    currency: 'VND', unit: 'ACADEMIC_YEAR', amount, status: 'PUBLISHED_AMOUNT',
    sourceUrl: hcmusSource, reviewedOn,
  } as const)),
  ...ctuTuition.map(([programme, programmeLabel, amount]) => ({
    id: `ctu:2026:${programme}:2026`, institutionId: 'ctu', institutionLabel: 'Đại học Cần Thơ',
    cohortYear: 2026, academicStartYear: 2026, programme, programmeLabel,
    currency: 'VND', unit: 'ACADEMIC_YEAR', amount, status: 'PUBLISHED_ANNUAL_AVERAGE',
    sourceUrl: ctuSource, reviewedOn,
  } as const)),
];
export function tuitionStatusLabel(status: TuitionEvidence['status']) {
  return status === 'PUBLISHED_ESTIMATE' ? 'Dự kiến' : status === 'PUBLISHED_ANNUAL_AVERAGE'
    ? 'Bình quân năm; thực thu theo tín chỉ' : 'Mức công bố trong nguồn';
}
export type TuitionQuery = {institutionId:string;cohortYear:number;academicStartYear:number;programme:string};
/** Never substitute another cohort, programme or academic year. Estimates are not confirmed costs. */
export function findTuitionEvidence(q: TuitionQuery): TuitionEvidence | null {
  return tuitionEvidence.find(r => r.institutionId === q.institutionId && r.cohortYear === q.cohortYear &&
    r.academicStartYear === q.academicStartYear && r.programme === q.programme) ?? null;
}
export type EligibilityCriterion = Readonly<{
  id: string; institutionId: string; admissionYear: 2027; scope: string; method: string;
  field: 'graduationYear' | 'examYear' | 'vsatYear' | 'wishRank';
  allowedValues: readonly number[]; label: string; sourceUrl: string; reviewedOn: string; locator: string;
}>;
export const eligibilityCriteria: readonly EligibilityCriterion[] = [
  {id:'hvnh:2027:ptxt2:graduation',institutionId:'hvnh',admissionYear:2027,scope:'REGULAR_UNDERGRAD',method:'PTXT2',field:'graduationYear',allowedValues:[2026,2027],label:'Năm tốt nghiệp THPT: 2026 hoặc 2027',sourceUrl:hvnh,reviewedOn,locator:'2.2(a)'},
  {id:'hvnh:2027:ptxt2:exam',institutionId:'hvnh',admissionYear:2027,scope:'REGULAR_UNDERGRAD',method:'PTXT2',field:'examYear',allowedValues:[2027],label:'Tham dự kỳ thi tốt nghiệp THPT năm 2027',sourceUrl:hvnh,reviewedOn,locator:'2.2(a)'},
  {id:'hvnh:2027:ptxt1:exam',institutionId:'hvnh',admissionYear:2027,scope:'REGULAR_UNDERGRAD',method:'PTXT1',field:'examYear',allowedValues:[2027],label:'Sử dụng kết quả thi tốt nghiệp THPT năm 2027',sourceUrl:hvnh,reviewedOn,locator:'2.1(a)'},
  {id:'hvnh:2027:ptxt3:vsat',institutionId:'hvnh',admissionYear:2027,scope:'REGULAR_UNDERGRAD',method:'PTXT3',field:'vsatYear',allowedValues:[2027],label:'Sử dụng kết quả kỳ thi V-SAT năm 2027',sourceUrl:hvnh,reviewedOn,locator:'2.3(a)'},
  {id:'qnu:2027:teacher:rank',institutionId:'qnu',admissionYear:2027,scope:'TEACHER_TRAINING',method:'PROGRAMME_WIDE',field:'wishRank',allowedValues:[1,2,3,4,5],label:'Ngành đào tạo giáo viên: thứ tự nguyện vọng 1–5',sourceUrl:qnu,reviewedOn,locator:'Mục 4'},
];
export type CriterionContext = {institutionId:string;admissionYear:number;scope:string;method:string};
export type CriterionInputs = Partial<Record<EligibilityCriterion['field'], unknown>>;
/** Only the named condition is checked. A match is never an admission decision. */
export function checkCriterion(id:string, context:CriterionContext, values:CriterionInputs) {
  const rule = eligibilityCriteria.find(r=>r.id===id);
  if (!rule || rule.institutionId!==context.institutionId || rule.admissionYear!==context.admissionYear ||
      rule.scope!==context.scope || rule.method!==context.method) return {status:'NOT_APPLICABLE' as const, rule:null};
  const value = values[rule.field];
  const valid = typeof value === 'number' && Number.isSafeInteger(value) &&
    (rule.field==='wishRank' ? value>=1 && value<=1000 : value>=1900 && value<=2100);
  const status = !valid ? 'UNKNOWN' as const : rule.allowedValues.includes(value as number)
    ? 'MATCHES_CHECKED_CONDITION' as const : 'DOES_NOT_MATCH_CHECKED_CONDITION' as const;
  return {status,rule};
}
/** Historical award evidence, deliberately not part of the active scholarship checklist. */
export const historicalAwardEvidence = [
  {id:'uit:2025:advanced:subject-top',institutionId:'uit',cohortYear:2025,programme:'ADVANCED',criterion:'Điểm tổ hợp môn cao nhất',slots:1,coveragePercent:100,unit:'FIRST_SEMESTER_TUITION',academicStartYear:2025,sourceUrl:uit,reviewedOn},
  {id:'uit:2025:advanced:aptitude-top',institutionId:'uit',cohortYear:2025,programme:'ADVANCED',criterion:'Điểm đánh giá năng lực cao nhất',slots:1,coveragePercent:100,unit:'FIRST_SEMESTER_TUITION',academicStartYear:2025,sourceUrl:uit,reviewedOn},
] as const;
export function structuredEvidenceSummary() {
  return {version:STRUCTURED_EVIDENCE_VERSION,scope:'PILOT_ONLY',tuitionRows:tuitionEvidence.length,
    eligibilityCriteria:eligibilityCriteria.length,historicalAwardRows:historicalAwardEvidence.length,
    autoPromotedEligibility:0,autoAppliedTuition:0,autoAppliedAid:0,nationalDenominator:null};
}
