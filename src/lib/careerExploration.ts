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
  { id: "analyze", label: "Tìm số liệu, so sánh và rút ra kết luận", hint: "Ví dụ: đọc biểu đồ, làm khảo sát hoặc tìm quy luật trong dữ liệu." },
  { id: "build", label: "Lắp ráp, tạo thử hoặc cải tiến một sản phẩm", hint: "Ví dụ: làm mô hình, thử một công cụ hoặc sửa sản phẩm." },
  { id: "help", label: "Hỗ trợ, chăm sóc hoặc giải quyết việc cho người khác", hint: "Ví dụ: hướng dẫn bạn học hoặc tham gia hoạt động cộng đồng." },
  { id: "create", label: "Thiết kế hình ảnh, video hoặc nội dung sáng tạo", hint: "Ví dụ: làm poster, video, bài viết hoặc sản phẩm mỹ thuật." },
  { id: "organize", label: "Lên kế hoạch và sắp xếp công việc cho một hoạt động", hint: "Ví dụ: phân công nhóm, tổ chức sự kiện hoặc theo dõi tiến độ." },
  { id: "research", label: "Đặt câu hỏi, tìm tài liệu và kiểm chứng thông tin", hint: "Ví dụ: đọc tài liệu, làm thí nghiệm hoặc kiểm tra nguồn." },
  { id: "communicate", label: "Trình bày ý tưởng, thảo luận hoặc thuyết phục", hint: "Ví dụ: thuyết trình, tranh biện hoặc giới thiệu sản phẩm." },
  { id: "teach", label: "Giải thích bài học hoặc hướng dẫn người khác thực hành", hint: "Ví dụ: kèm bạn học hoặc làm tài liệu hướng dẫn." },
  { id: "handsOn", label: "Thực hành thí nghiệm, dùng dụng cụ hoặc làm mô hình", hint: "Ví dụ: thao tác thiết bị, thử vật liệu hoặc ghi lại kết quả." },
  { id: "lead", label: "Điều phối một nhóm để cùng hoàn thành mục tiêu", hint: "Ví dụ: chia nhiệm vụ, hỗ trợ phối hợp và theo dõi kết quả." },
] as const;
export type CareerActivityId = typeof careerActivityOptions[number]["id"];

export const careerActivityDomainMap: Record<CareerActivityId, readonly InterestDomainId[]> = {
  analyze: ["technology", "business", "science"],
  build: ["engineering", "technology", "creative"],
  help: ["health", "education", "humanities"],
  create: ["creative", "humanities"],
  organize: ["business", "education"],
  research: ["science", "technology", "health", "law"],
  communicate: ["humanities", "business", "law"],
  teach: ["education", "humanities"],
  handsOn: ["engineering", "science", "health"],
  lead: ["business", "education", "law"],
};

/** Converts selected actions into transparent keyword-search groups; it does not score career fit. */
export function domainsForCareerActivities(activities: readonly CareerActivityId[]): InterestDomainId[] {
  const selected = new Set<InterestDomainId>();
  for (const activity of activities) {
    for (const domain of careerActivityDomainMap[activity]) selected.add(domain);
  }
  return interestDomains.filter(domain => selected.has(domain.id)).map(domain => domain.id);
}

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

export type CareerExplorationReflection = {
  activities: Array<{ id: CareerActivityId; label: string }>;
  skills: Array<{ id: CareerSkillId; label: string; selfRating: number }>;
  values: Array<{ id: CareerValueId; label: string }>;
  workPreferences: Array<{ id: CareerWorkPreferenceId; label: string }>;
  experienceProvided: boolean;
  evidenceProvided: boolean;
  conditionAnswerCounts: { yes: number; no: number; unsure: number };
  validationActions: string[];
  reflectionPrompts: string[];
};

const careerActivityValidationActions: Record<CareerActivityId, string> = {
  analyze: "Chọn một câu hỏi nhỏ, phân tích dữ liệu mẫu và ghi rõ nguồn.",
  build: "Tạo một bản mẫu nhỏ và mô tả phần bạn trực tiếp thực hiện.",
  help: "Tham gia hoạt động hỗ trợ phù hợp và xin phản hồi từ người hướng dẫn.",
  create: "Tạo một sản phẩm sáng tạo và lưu lại các phiên bản chỉnh sửa.",
  organize: "Tổ chức một nhiệm vụ nhỏ và ghi lại cách bạn lập kế hoạch, phân công.",
  research: "So sánh ít nhất hai nguồn đáng tin cậy và ghi rõ điểm khác biệt.",
  communicate: "Thử trình bày trong ba phút và ghi nhận câu hỏi, phản hồi.",
  teach: "Hướng dẫn một bạn học nội dung nhỏ rồi kiểm tra xem bạn ấy đã hiểu chưa.",
  handsOn: "Thực hiện một mô hình an toàn và ghi lại quy trình thử nghiệm.",
  lead: "Điều phối một nhóm nhỏ và ghi nhận cách ra quyết định, phối hợp.",
};

const careerValueReflectionPrompts: Record<CareerValueId, string> = {
  learning: "Trong hoạt động gần đây, bạn đã học thêm điều gì và chủ động tìm hiểu ra sao?",
  stability: "Bạn cần biết những điều kiện hoặc lộ trình nào để cảm thấy an tâm khi theo đuổi lựa chọn?",
  creativity: "Bạn có thể tạo một sản phẩm nhỏ để thể hiện cách nghĩ riêng của mình không?",
  impact: "Ai có thể nhận được lợi ích từ sản phẩm hoặc công việc bạn muốn làm?",
  autonomy: "Bạn muốn tự quyết phần nào và khi nào bạn cần phối hợp với người khác?",
  income: "Bạn sẽ tìm nguồn chính thức nào để hiểu về thu nhập, chi phí đào tạo và lộ trình nghề?",
  balance: "Lịch học và làm việc nào giúp bạn duy trì sức khỏe cùng những trách nhiệm khác?",
  recognition: "Bạn muốn nhận phản hồi dựa trên sản phẩm hoặc kết quả cụ thể nào?",
};

const careerWorkReflectionPrompts: Record<CareerWorkPreferenceId, string> = {
  teamwork: "Thử một nhiệm vụ nhóm và ghi lại vai trò bạn thấy phù hợp.",
  independent: "Thử hoàn thành một phần việc độc lập rồi tự đánh giá cách bạn xử lý.",
  people: "Thử một hoạt động có tương tác và ghi lại điều khiến bạn thấy thoải mái hoặc khó khăn.",
  data: "Thử phân tích một bộ dữ liệu nhỏ và giải thích cách bạn đi đến nhận xét.",
  technology: "Thử một công cụ số mới và ghi lại vấn đề bạn đã giải quyết.",
  handsOn: "Thử một hoạt động thực hành an toàn và ghi lại trải nghiệm thực tế.",
  office: "Tìm hiểu một ngày làm việc điển hình của nghề bạn quan tâm từ nguồn đáng tin cậy.",
  lab: "Tìm hiểu quy trình và yêu cầu an toàn của một môi trường phòng thí nghiệm.",
  field: "Tìm hiểu hoặc tham gia một hoạt động hiện trường an toàn, có người hướng dẫn.",
  flexible: "Quan sát cách bạn tự sắp xếp lịch và mức độ hoàn thành khi có quyền chủ động.",
};

/**
 * Organizes self-reported career inputs into reflection prompts and small validation
 * actions. It deliberately does not rank occupations or calculate a career-fit score.
 */
export function buildCareerExplorationReflection(profile: CareerExplorationProfile): CareerExplorationReflection {
  const activities = profile.activities.map(id => ({
    id,
    label: careerActivityOptions.find(option => option.id === id)!.label,
  }));
  const skills = careerSkillOptions.flatMap(option => {
    const selfRating = profile.skills[option.id];
    return selfRating === undefined ? [] : [{ id: option.id, label: option.label, selfRating }];
  });
  const values = profile.values.map(id => ({
    id,
    label: careerValueOptions.find(option => option.id === id)!.label,
  }));
  const workPreferences = profile.workPreferences.map(id => ({
    id,
    label: careerWorkPreferenceOptions.find(option => option.id === id)!.label,
  }));
  const answers = Object.values(profile.conditionAnswers).flatMap(pair => Object.values(pair ?? {}));
  const conditionAnswerCounts = {
    yes: answers.filter(answer => answer === "YES").length,
    no: answers.filter(answer => answer === "NO").length,
    unsure: answers.filter(answer => answer === "UNSURE").length,
  };
  const validationActions = profile.activities
    .map(id => careerActivityValidationActions[id])
    .slice(0, 3);
  const reflectionPrompts = [
    ...profile.values.slice(0, 2).map(id => careerValueReflectionPrompts[id]),
    ...profile.workPreferences.slice(0, 2).map(id => careerWorkReflectionPrompts[id]),
  ];
  if (skills.length) {
    reflectionPrompts.push("Chọn một kỹ năng bạn tự đánh giá và đối chiếu bằng sản phẩm, quá trình thực hiện hoặc phản hồi cụ thể; mức tự đánh giá chưa phải minh chứng năng lực.");
  }
  const experienceProvided = profile.experienceSummary.trim().length > 0;
  const evidenceProvided = profile.evidenceSummary.trim().length > 0;
  if (experienceProvided && !evidenceProvided) {
    reflectionPrompts.push("Bạn đã mô tả trải nghiệm; hãy ghi thêm sản phẩm, kết quả hoặc phản hồi có thể đối chiếu nếu có.");
  } else if (evidenceProvided && !experienceProvided) {
    reflectionPrompts.push("Bạn đã ghi minh chứng; hãy mô tả vai trò và phần việc bạn trực tiếp thực hiện.");
  }
  return {
    activities,
    skills,
    values,
    workPreferences,
    experienceProvided,
    evidenceProvided,
    conditionAnswerCounts,
    validationActions,
    reflectionPrompts,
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
