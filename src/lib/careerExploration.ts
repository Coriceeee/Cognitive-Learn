import { interestDomains, type InterestDomainId, type SchoolEvidence } from "./atlasPersonalMatching.ts";
import type { SubjectCode } from "./admissionTypes.ts";

export const CAREER_EXPLORATION_VERSION = "career-exploration-rubric-v2";

type CareerGuide = {
  subjects: readonly SubjectCode[];
  action: string;
  careerAreas: readonly string[];
  skillsToExplore: readonly string[];
  conditionChecks: readonly string[];
};

// These are exploration examples and reflection prompts, not occupational standards.
const rubric: Record<InterestDomainId, CareerGuide> = {
  technology: {
    subjects: ["math", "informatics"],
    action: "Thử xây một chương trình nhỏ và giải thích cách hoạt động.",
    careerAreas: ["Phát triển phần mềm", "Khoa học dữ liệu", "Trí tuệ nhân tạo", "An toàn thông tin"],
    skillsToExplore: ["Tư duy logic", "Lập trình cơ bản", "Phân tích dữ liệu", "Giải quyết vấn đề"],
    conditionChecks: ["Bạn có thích dành thời gian tìm và sửa lỗi?", "Bạn có sẵn sàng học công nghệ mới liên tục?"],
  },
  engineering: {
    subjects: ["math", "physics"],
    action: "Thử thiết kế và kiểm tra một mô hình kỹ thuật.",
    careerAreas: ["Cơ khí", "Điện – điện tử", "Tự động hóa", "Kỹ thuật xây dựng"],
    skillsToExplore: ["Tư duy không gian", "Đọc bản vẽ", "Đo lường", "Thiết kế và thử nghiệm"],
    conditionChecks: ["Bạn thích làm việc với thiết bị, mô hình hoặc hệ thống thực tế?", "Bạn có phù hợp với môi trường thực hành và quy trình an toàn?"],
  },
  health: {
    subjects: ["biology", "chemistry"],
    action: "Tìm hiểu một chủ đề sinh học và một nghề trong lĩnh vực chăm sóc sức khỏe.",
    careerAreas: ["Y khoa", "Dược học", "Điều dưỡng", "Kỹ thuật xét nghiệm", "Khoa học sự sống"],
    skillsToExplore: ["Quan sát", "Tính cẩn trọng", "Giao tiếp", "Đọc hiểu kiến thức khoa học"],
    conditionChecks: ["Bạn có sẵn sàng học tập và thực hành trong thời gian dài?", "Bạn có thoải mái với môi trường cần trách nhiệm cao và tiếp xúc người bệnh?"],
  },
  business: {
    subjects: ["math", "civicEducation"],
    action: "Lập ngân sách và phân tích một tình huống kinh doanh.",
    careerAreas: ["Quản trị kinh doanh", "Marketing", "Tài chính – kế toán", "Logistics"],
    skillsToExplore: ["Giao tiếp", "Phân tích số liệu", "Lập kế hoạch", "Làm việc nhóm"],
    conditionChecks: ["Bạn thích làm việc với khách hàng, nhóm hoặc mục tiêu kinh doanh?", "Bạn có thoải mái với môi trường thay đổi và áp lực kết quả?"],
  },
  humanities: {
    subjects: ["literature", "history"],
    action: "Thử viết bài phân tích hoặc thực hiện một dự án ngôn ngữ.",
    careerAreas: ["Ngôn ngữ", "Báo chí – truyền thông", "Quan hệ quốc tế", "Khoa học xã hội"],
    skillsToExplore: ["Đọc hiểu", "Viết", "Nghiên cứu", "Trình bày quan điểm"],
    conditionChecks: ["Bạn có hứng thú đọc, viết và tìm hiểu con người – xã hội?", "Bạn có sẵn sàng kiểm chứng thông tin và làm việc với nhiều góc nhìn?"],
  },
  education: {
    subjects: [],
    action: "Thử soạn một bài giảng nhỏ về môn bạn yêu thích.",
    careerAreas: ["Sư phạm", "Giáo dục học", "Thiết kế học liệu", "Quản lý giáo dục"],
    skillsToExplore: ["Diễn đạt", "Lắng nghe", "Thiết kế hoạt động", "Hướng dẫn người khác"],
    conditionChecks: ["Bạn có kiên nhẫn giải thích một vấn đề nhiều lần?", "Bạn có thích hỗ trợ người khác học và tiến bộ?"],
  },
  science: {
    subjects: ["math", "physics", "chemistry"],
    action: "Đặt giả thuyết và thiết kế một thí nghiệm an toàn.",
    careerAreas: ["Toán – thống kê", "Vật lý", "Hóa học", "Sinh học", "Khoa học môi trường"],
    skillsToExplore: ["Đặt giả thuyết", "Thực nghiệm", "Phân tích dữ liệu", "Đọc tài liệu khoa học"],
    conditionChecks: ["Bạn có kiên nhẫn kiểm tra giả thuyết và chấp nhận kết quả không như dự đoán?", "Bạn có hứng thú với nghiên cứu và học tập chuyên sâu?"],
  },
  law: {
    subjects: ["literature", "civicEducation"],
    action: "Đọc một tình huống pháp lý và trình bày các lập luận.",
    careerAreas: ["Luật", "Chính sách công", "Quản lý nhà nước", "Pháp chế"],
    skillsToExplore: ["Lập luận", "Đọc văn bản", "Nghiên cứu", "Trình bày và tranh biện"],
    conditionChecks: ["Bạn có sẵn sàng đọc kỹ văn bản và làm việc với chi tiết?", "Bạn có thể xem xét nhiều phía trước khi đưa ra lập luận?"],
  },
  creative: {
    subjects: [],
    action: "Phát triển một sản phẩm sáng tạo hoặc hồ sơ tác phẩm nhỏ.",
    careerAreas: ["Thiết kế", "Kiến trúc", "Mỹ thuật", "Thiết kế đa phương tiện"],
    skillsToExplore: ["Tư duy sáng tạo", "Phác thảo", "Kể chuyện bằng hình ảnh", "Xây dựng portfolio"],
    conditionChecks: ["Bạn có thích tạo sản phẩm và tiếp nhận phản hồi để chỉnh sửa?", "Bạn có sẵn sàng xây dựng hồ sơ tác phẩm và luyện tập thường xuyên?"],
  },
};

export const careerSubjectLabels: Record<SubjectCode, string> = {
  math: "Toán",
  literature: "Ngữ văn",
  english: "Tiếng Anh",
  physics: "Vật lý",
  chemistry: "Hóa học",
  biology: "Sinh học",
  history: "Lịch sử",
  geography: "Địa lý",
  civicEducation: "Giáo dục kinh tế và pháp luật",
  informatics: "Tin học",
  technology: "Công nghệ",
};

export type InterestRatings = Partial<Record<InterestDomainId, number>>;
export type CareerConditionAnswer = "YES" | "NO" | "UNSURE";
export type CareerConditionSlot = "first" | "second";
export type CareerConditionAnswers = Partial<Record<InterestDomainId, Partial<Record<CareerConditionSlot, CareerConditionAnswer>>>>;

export const careerActivityOptions = [
  { id: "analyze", label: "Phân tích dữ liệu và tìm quy luật" },
  { id: "build", label: "Xây dựng sản phẩm, công cụ hoặc hệ thống" },
  { id: "help", label: "Hỗ trợ, chăm sóc hoặc giải quyết vấn đề cho người khác" },
  { id: "create", label: "Thiết kế, sáng tạo nội dung hoặc nghệ thuật" },
  { id: "organize", label: "Tổ chức công việc, sự kiện hoặc dự án" },
  { id: "research", label: "Tìm hiểu, nghiên cứu và kiểm chứng thông tin" },
  { id: "communicate", label: "Giao tiếp, thuyết trình hoặc thuyết phục" },
  { id: "teach", label: "Hướng dẫn, chia sẻ kiến thức và giúp người khác học" },
  { id: "handsOn", label: "Thực hành với thiết bị, vật liệu hoặc môi trường thực tế" },
  { id: "lead", label: "Điều phối nhóm và đưa ra quyết định" },
] as const;
export type CareerActivityId = typeof careerActivityOptions[number]["id"];

export const careerSkillOptions = [
  { id: "problemSolving", label: "Giải quyết vấn đề" },
  { id: "communication", label: "Giao tiếp" },
  { id: "teamwork", label: "Làm việc nhóm" },
  { id: "creativity", label: "Sáng tạo" },
  { id: "dataAnalysis", label: "Phân tích dữ liệu" },
  { id: "selfLearning", label: "Tự học" },
  { id: "organization", label: "Tổ chức công việc" },
  { id: "empathy", label: "Lắng nghe và thấu hiểu" },
  { id: "digitalTools", label: "Sử dụng công cụ số" },
  { id: "presentation", label: "Trình bày và diễn đạt" },
] as const;
export type CareerSkillId = typeof careerSkillOptions[number]["id"];
export type CareerSkillRatings = Partial<Record<CareerSkillId, number>>;

export const careerValueOptions = [
  { id: "learning", label: "Cơ hội học hỏi và phát triển" },
  { id: "stability", label: "Sự ổn định" },
  { id: "creativity", label: "Không gian sáng tạo" },
  { id: "impact", label: "Tạo tác động tích cực cho xã hội" },
  { id: "autonomy", label: "Tính chủ động và tự chủ" },
  { id: "income", label: "Thu nhập và khả năng tự chủ tài chính" },
  { id: "balance", label: "Cân bằng công việc và cuộc sống" },
  { id: "recognition", label: "Được ghi nhận thành quả" },
] as const;
export type CareerValueId = typeof careerValueOptions[number]["id"];

export const careerWorkPreferenceOptions = [
  { id: "teamwork", label: "Làm việc cùng đội nhóm" },
  { id: "independent", label: "Làm việc độc lập" },
  { id: "people", label: "Thường xuyên tương tác với con người" },
  { id: "data", label: "Làm việc với dữ liệu và thông tin" },
  { id: "technology", label: "Làm việc với công nghệ và hệ thống" },
  { id: "handsOn", label: "Thực hành, thao tác hoặc di chuyển" },
  { id: "office", label: "Môi trường văn phòng" },
  { id: "lab", label: "Phòng thí nghiệm hoặc không gian chuyên môn" },
  { id: "field", label: "Hiện trường hoặc môi trường bên ngoài" },
  { id: "flexible", label: "Lịch làm việc linh hoạt" },
] as const;
export type CareerWorkPreferenceId = typeof careerWorkPreferenceOptions[number]["id"];

export type CareerExplorationProfile = {
  ratings: InterestRatings;
  conditionAnswers: CareerConditionAnswers;
  combineWithAcademic: boolean;
  interestWeight: number;
  activities: CareerActivityId[];
  skills: CareerSkillRatings;
  values: CareerValueId[];
  workPreferences: CareerWorkPreferenceId[];
  experienceSummary: string;
  evidenceSummary: string;
};

const careerDomainIds = new Set<InterestDomainId>(interestDomains.map(domain => domain.id));
const careerActivityIds = new Set<string>(careerActivityOptions.map(item => item.id));
const careerSkillIds = new Set<string>(careerSkillOptions.map(item => item.id));
const careerValueIds = new Set<string>(careerValueOptions.map(item => item.id));
const careerWorkPreferenceIds = new Set<string>(careerWorkPreferenceOptions.map(item => item.id));
export const DEFAULT_CAREER_EXPLORATION_PROFILE: CareerExplorationProfile = {
  ratings: {},
  conditionAnswers: {},
  combineWithAcademic: false,
  interestWeight: 50,
  activities: [],
  skills: {},
  values: [],
  workPreferences: [],
  experienceSummary: "",
  evidenceSummary: "",
};
function validCareerSelection(value: unknown, allowed: Set<string>, max: number): value is string[] {
  return Array.isArray(value) && value.length <= max
    && value.every(item => typeof item === "string" && allowed.has(item))
    && new Set(value).size === value.length;
}
export function isCareerExplorationProfile(value: unknown): value is CareerExplorationProfile {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  const required = [
    "ratings", "conditionAnswers", "combineWithAcademic", "interestWeight",
    "activities", "skills", "values", "workPreferences", "experienceSummary", "evidenceSummary",
  ];
  if (Object.keys(record).some(key => !required.includes(key)) || !required.every(key => key in record)) return false;
  if (!record.ratings || typeof record.ratings !== "object" || Array.isArray(record.ratings)
    || !record.conditionAnswers || typeof record.conditionAnswers !== "object" || Array.isArray(record.conditionAnswers)
    || !record.skills || typeof record.skills !== "object" || Array.isArray(record.skills)) return false;
  const ratings = record.ratings as Record<string, unknown>;
  if (Object.entries(ratings).some(([key, score]) => !careerDomainIds.has(key as InterestDomainId)
    || !Number.isInteger(score) || Number(score) < 0 || Number(score) > 4)) return false;
  const answers = record.conditionAnswers as Record<string, unknown>;
  if (Object.entries(answers).some(([key, pair]) => {
    if (!careerDomainIds.has(key as InterestDomainId) || !pair || typeof pair !== "object" || Array.isArray(pair)) return true;
    const values = pair as Record<string, unknown>;
    return Object.keys(values).some(slot => !["first", "second"].includes(slot))
      || Object.values(values).some(answer => !["YES", "NO", "UNSURE"].includes(String(answer)));
  })) return false;
  const skills = record.skills as Record<string, unknown>;
  if (Object.entries(skills).some(([key, score]) => !careerSkillIds.has(key)
    || !Number.isInteger(score) || Number(score) < 0 || Number(score) > 4)) return false;
  return typeof record.combineWithAcademic === "boolean"
    && Number.isInteger(record.interestWeight) && Number(record.interestWeight) >= 0 && Number(record.interestWeight) <= 100
    && validCareerSelection(record.activities, careerActivityIds, 6)
    && validCareerSelection(record.values, careerValueIds, 5)
    && validCareerSelection(record.workPreferences, careerWorkPreferenceIds, 5)
    && typeof record.experienceSummary === "string" && record.experienceSummary.length <= 1200
    && typeof record.evidenceSummary === "string" && record.evidenceSummary.length <= 800;
}
export function copyCareerExplorationProfile(value: CareerExplorationProfile): CareerExplorationProfile {
  const conditionAnswers: CareerConditionAnswers = {};
  for (const [domain, pair] of Object.entries(value.conditionAnswers)) conditionAnswers[domain as InterestDomainId] = { ...(pair ?? {}) };
  return {
    ratings: { ...value.ratings },
    conditionAnswers,
    combineWithAcademic: value.combineWithAcademic,
    interestWeight: value.interestWeight,
    activities: [...value.activities],
    skills: { ...value.skills },
    values: [...value.values],
    workPreferences: [...value.workPreferences],
    experienceSummary: value.experienceSummary,
    evidenceSummary: value.evidenceSummary,
  };
}
const valid = (x: unknown, max: number): x is number =>
  typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= max;
const round = (n: number) => Math.round(n * 100) / 100;

/**
 * A transparent exploration aid. Interest, same-term school evidence and
 * personal-condition prompts remain separate; no career-fit probability is produced.
 */
export function exploreCareer(
  ratings: InterestRatings,
  evidence: SchoolEvidence | null,
  interestWeight: number | null
) {
  const weight = valid(interestWeight, 100) ? interestWeight : null;
  const verified = !!evidence
    && !!evidence.termId.trim()
    && !!evidence.termLabel.trim()
    && ["student_transcripts", "legacy"].includes(evidence.source);

  const rows = interestDomains.map(domain => {
    const guide = rubric[domain.id];
    const rawRating = ratings[domain.id];
    const interest = valid(rawRating, 4) && Number.isInteger(rawRating) ? rawRating * 25 : null;
    const subjects = guide.subjects.map(code => ({
      code,
      score: verified && valid(evidence?.scores[code], 10) ? evidence!.scores[code]! : null,
    }));
    const academic = subjects.length && subjects.every(subject => subject.score !== null)
      ? round(subjects.reduce((sum, subject) => sum + subject.score!, 0) / subjects.length * 10)
      : null;
    const status = subjects.length === 0
      ? "NOT_APPLICABLE"
      : academic !== null ? "COMPLETE" : "INSUFFICIENT_DATA";
    const preferenceIndex = weight !== null && interest !== null && academic !== null
      ? round(interest * weight / 100 + academic * (100 - weight) / 100)
      : null;

    return {
      id: domain.id,
      label: domain.label,
      interest,
      academic,
      subjects,
      status,
      preferenceIndex,
      interestContribution: preferenceIndex === null ? null : round(interest! * weight! / 100),
      academicContribution: preferenceIndex === null ? null : round(academic! * (100 - weight!) / 100),
      interestExplanation: interest === null
        ? "Bạn chưa tự đánh giá sở thích ở nhóm này."
        : `Bạn tự đánh giá mức yêu thích ${rawRating}/4; đây là tự báo cáo, không phải trắc nghiệm tâm lý.`,
      academicExplanation: status === "COMPLETE"
        ? `Điểm tham khảo là trung bình các môn liên quan trong cùng học kỳ ${evidence!.termLabel}; không phải năng lực nghề nghiệp.`
        : status === "NOT_APPLICABLE"
          ? "Không gán môn học cố định cho nhóm này để tránh suy diễn."
          : "Chưa đủ điểm các môn liên quan trong cùng học kỳ; không thay dữ liệu thiếu bằng 0.",
      careerAreas: guide.careerAreas,
      skillsToExplore: guide.skillsToExplore,
      conditionChecks: guide.conditionChecks,
      action: guide.action,
      termLabel: verified ? evidence!.termLabel : null,
      source: verified ? evidence!.source : null,
    };
  });

  const comparable = rows.filter(row => row.preferenceIndex !== null);
  const highest = comparable.length ? Math.max(...comparable.map(row => row.preferenceIndex!)) : null;

  return {
    version: CAREER_EXPLORATION_VERSION,
    weight,
    rows,
    comparableCount: comparable.length,
    highestPreferenceIds: comparable.filter(row => row.preferenceIndex === highest).map(row => row.id),
    probability: null,
    limitations: [
      "Mức sở thích là tự báo cáo của học sinh; không phải trắc nghiệm tâm lý hoặc đo lường khách quan.",
      "Rubric khám phá do CLA đề xuất; chưa kiểm định tâm trắc hoặc dự báo thành công nghề nghiệp.",
      "Điểm học kỳ chỉ là bằng chứng học tập tham khảo, không phải năng lực nghề, điều kiện tuyển sinh hay điểm thi.",
      "Các nhóm nghề là ví dụ để khám phá, không phải danh mục nghề đầy đủ hoặc chuẩn đầu ra nghề nghiệp.",
      "Điều kiện cá nhân được trình bày dưới dạng câu hỏi tự đối chiếu, không được dùng để tự động loại ngành.",
      "Không dùng SCI/MAS/CSL, tài chính hoặc thuộc tính nhạy cảm để xếp hạng nghề.",
    ],
  };
}
