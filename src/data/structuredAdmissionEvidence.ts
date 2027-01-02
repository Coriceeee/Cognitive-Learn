/** Source-scoped pilot. No automatic admission eligibility, tuition transfer or award. */
export const STRUCTURED_EVIDENCE_VERSION = 'cla-structured-admission-evidence-v1';
const uit = 'https://tuyensinh.uit.edu.vn/hoc-phi-hoc-bong';
const hvnh = 'https://hvnh.edu.vn/hvnh/vi/thong-tin-tuyen-sinh/thong-tin-tuyen-sinh-dai-hoc-chinh-quy-nam-2027-4201.html';
const qnu = 'https://tuyensinh.qnu.edu.vn/vi/tuyen-sinh-dai-hoc-chinh-quy-2027/tb-4395-thong-tin-tuyen-sinh-dai-hoc-chinh-quy-nam-2027-cua-truong-dai-hoc-quy-nhon-0622';
const reviewedOn = '2027-01-02';
export type TuitionEvidence = Readonly<{
  id: string; institutionId: 'uit'; cohortYear: 2025; academicStartYear: number;
  programme: 'STANDARD' | 'ADVANCED'; currency: 'VND'; unit: 'ACADEMIC_YEAR';
  amount: number; status: 'PUBLISHED_ESTIMATE'; sourceUrl: string; reviewedOn: string;
}>;
export const tuitionEvidence: readonly TuitionEvidence[] = (['STANDARD', 'ADVANCED'] as const).flatMap(programme =>
  (programme === 'STANDARD' ? [37000000,42000000,47000000,53000000] : [55000000,60000000,60000000,65000000])
    .map((amount, i) => ({id: `uit:2025:${programme}:${2025+i}`, institutionId: 'uit', cohortYear: 2025,
      academicStartYear: 2025+i, programme, currency: 'VND', unit: 'ACADEMIC_YEAR', amount,
      status: 'PUBLISHED_ESTIMATE', sourceUrl: uit, reviewedOn} as const)));
export type TuitionQuery = {institutionId:string;cohortYear:number;academicStartYear:number;programme:string};
/** Never substitute another cohort, programme or academic year. Estimates are not confirmed costs. */
export function findTuitionEvidence(q: TuitionQuery): TuitionEvidence | null {
  return tuitionEvidence.find(r => r.institutionId === q.institutionId && r.cohortYear === q.cohortYear &&
    r.academicStartYear === q.academicStartYear && r.programme === q.programme) ?? null;
}
export type EligibilityCriterion = Readonly<{
  id: string; institutionId: string; admissionYear: 2027; scope: string; method: string;
  field: 'graduationYear' | 'examYear' | 'wishRank';
  allowedValues: readonly number[]; label: string; sourceUrl: string; reviewedOn: string; locator: string;
}>;
export const eligibilityCriteria: readonly EligibilityCriterion[] = [
  {id:'hvnh:2027:ptxt2:graduation',institutionId:'hvnh',admissionYear:2027,scope:'REGULAR_UNDERGRAD',method:'PTXT2',field:'graduationYear',allowedValues:[2026,2027],label:'Năm tốt nghiệp THPT: 2026 hoặc 2027',sourceUrl:hvnh,reviewedOn,locator:'2.2(a)'},
  {id:'hvnh:2027:ptxt2:exam',institutionId:'hvnh',admissionYear:2027,scope:'REGULAR_UNDERGRAD',method:'PTXT2',field:'examYear',allowedValues:[2027],label:'Tham dự kỳ thi tốt nghiệp THPT năm 2027',sourceUrl:hvnh,reviewedOn,locator:'2.2(a)'},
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
