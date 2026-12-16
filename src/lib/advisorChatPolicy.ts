import { answerDomesticAdmission, isDomesticAdmissionQuestion } from "./advisorAdmissionAnswers.ts";
/** Shared bounded/PII-minimising chat payload normalisation. No persistent history. */
export type AdvisorTurn = { role: "user" | "model"; text: string };
export function trimAdvisorText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}
export function normaliseAdvisorHistory(value: unknown): AdvisorTurn[] {
  if (!Array.isArray(value)) return [];
  return value.slice(-8).flatMap((item): AdvisorTurn[] => {
    if (!item || typeof item !== "object" || !["user", "model"].includes(item.role)) return [];
    const text = trimAdvisorText(item.text, 900);
    return text ? [{ role: item.role as AdvisorTurn["role"], text }] : [];
  });
}
export function prepareAdvisorMessage(value: unknown): string {
  const message = trimAdvisorText(value, 1500);
  if (message.length < 2) throw new Error("Nhập câu hỏi từ 2 đến 1.500 ký tự.");
  return message;
}


/**
 * CLA's floating chatbot answers domestic admissions directly and supports general website help.
 * Domestic admissions facts use evidence-backed answers; other specialist modules
 * retain navigation. Open-ended domestic guidance can use the authenticated API.
 */
export type AdvisorRoute = { destination: "/atlas/vietnam" | "/atlas/joint" | "/atlas/study-abroad" | "/atlas/scholarships"; label: string; answer: string; source?: string };
export const ADVISOR_ALLOWED_DESTINATIONS = ["/atlas/vietnam", "/atlas/joint", "/atlas/study-abroad", "/atlas/scholarships"] as const;

function normalisedForRouting(value: string): string {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
}

/**
 * Apply admission evidence restrictions to the current intent, not the open page
 * or every prior model reply. Only genuinely dependent follow-ups inherit a topic.
 * Also conservatively block unsolicited numeric admission claims in generated text.
 */
export function shouldAbstainFromGeneratedAdmissionAnswer(question: string, history: readonly AdvisorTurn[], answer: string): boolean {
  const cleanAnswer = answer.replace(/^\s*\d+[.)]\s+/gm, "");
  if (!/[0-9]|https?:\/\/|www\./i.test(cleanAnswer)) return false;
  const current = normalisedForRouting(question).trim().replace(/[?!.]+$/g, "").trim();
  const isDependent = (value: string) => /^(?:(?:con|vay|the)\s+)?(?:bao nhieu|la bao nhieu|nam nao|nam nay|nam sau|truong do|nganh do|cu the hon|noi ro hon|tai sao|vi sao|the nao|nhu the nao|co khong|thi sao|con nam\s+20\d{2}|nam\s+20\d{2})(?:\s+thi sao)?$/.test(value);
  // Only requests for specific, current admission facts should abstain.
  // Open-ended career exploration (e.g. "Tôi nên chọn ngành học như thế nào?")
  // is guidance, not a request for a verified cutoff or admission record.
  const isSpecificAdmissionFactQuestion = (value: string) =>
    /\b(diem chuan|diem trung tuyen|chi tieu|hoc phi|le phi|han nop|deadline|ngay nop|ma nganh|ma truong|to hop xet tuyen|phuong thuc xet tuyen|dieu kien xet tuyen|nguong nhan ho so|lich thi|ngay thi)\b/.test(normalisedForRouting(value));

  if (isSpecificAdmissionFactQuestion(question)) return true;

  if (isDependent(current)) {
    for (const turn of [...history].reverse()) {
      if (turn.role !== "user") continue;

      const prior = normalisedForRouting(turn.text)
        .trim().replace(/[?!.]+$/g, "").trim();

      if (isDependent(prior)) continue;

      // Once the learner asks a dependent numeric follow-up after a domestic
      // admission/career-selection topic, keep the evidence gate for the follow-up.
      if (isDomesticAdmissionQuestion(turn.text)) return true;
      break;
    }
  }
  // The response itself may introduce admissions facts despite a general prompt.
  // Do not treat a model version, ordinary arithmetic or a page label as a fact claim.
  const factualTerms = /\b(diem chuan|diem trung tuyen|chi tieu|hoc phi|le phi|ma nganh|ma truong|han nop|ngay nop|nguong nhan ho so|ty le trung tuyen|xac suat trung tuyen|to hop xet tuyen)\b/;
  return cleanAnswer.split(/[\n;]+/).some(part => factualTerms.test(normalisedForRouting(part)) && /[0-9]|https?:\/\/|www\./i.test(part));
}

export function routeAdvisorQuestion(value: string): AdvisorRoute | null {
  const text = normalisedForRouting(value);
  // Scholarship questions take precedence over general study-abroad routes.
  if (/hoc bong|scholarship|tro cap|tai tro|mien hoc phi/.test(text)) return {
    destination: "/atlas/scholarships", label: "Mở học bổng có nguồn tại ATLAS",
    answer: "Thông tin học bổng và điều kiện từng chương trình nằm trong ATLAS. Hãy mở mục Học bổng để xem nguồn, hạn và checklist; trợ lý nổi không tự cung cấp thông tin tuyển chọn.",
  };
  if (/lien ket quoc te|chuong trinh lien ket|dao tao lien ket|hoc tai viet nam lien ket/.test(text)) return {
    destination: "/atlas/joint", label: "Mở chương trình liên kết tại Atlas",
    answer: "Các chương trình liên kết tuyển sinh tại Việt Nam nằm trong Atlas Admission. Hãy mở đúng mục chương trình để kiểm tra phương thức xét tuyển và thông báo từ trường.",
  };
  if (/du hoc|truong quoc te|nus\b|mit\b|harvard|educationusa|nhap hoc quoc te|visa du hoc|jlpt|topik|eju|studienkolleg/.test(text) || (!isDomesticAdmissionQuestion(value) && /ielts|toefl|sat\b|act\b/.test(text))) return {
    destination: "/atlas/study-abroad", label: "Mở lộ trình du học",
    answer: "Atlas phụ trách tra cứu trường, ngành và điều kiện du học theo từng quốc gia. Học bổng có nguồn được tra cứu tại ATLAS; mô phỏng ngân sách và khả năng chi trả nằm ở PRONOIA; trợ lý chỉ giúp mở đúng chức năng.",
  };
  const admission = answerDomesticAdmission(value);
  if (admission) return { destination: "/atlas/vietnam", label: "Xem dữ liệu tuyển sinh tại Atlas (tùy chọn)", ...admission };
  return null;
}

export function safeAdvisorDestination(value: unknown): AdvisorRoute["destination"] | undefined {
  return typeof value === "string" && (ADVISOR_ALLOWED_DESTINATIONS as readonly string[]).includes(value)
    ? value as AdvisorRoute["destination"] : undefined;
}

/** Safe, non-personal page context for the assistant's context-aware guidance. */
export const ADVISOR_PAGE_CONTEXTS = {
  general: "Trang chung",
  "student-dashboard": "Dashboard học sinh",
  "student-profile": "Seed Profile · Hồ sơ học tập",
  "student-transcript": "Seed Profile · Bảng điểm THPT",
  "student-storage": "Seed Profile · Trạng thái dữ liệu",
  "student-modules": "Cognitive Path · Danh sách phân hệ",
  origo: "ORIGO · Hồ sơ và bản sắc học tập",
  noesis: "NOESIS · Phân tích nhận thức",
  lumen: "NOESIS (đường dẫn cũ) · Phân tích nhận thức",
  atlas: "Atlas Admission · Tuyển sinh và ngành học",
  "study-abroad": "Atlas Admission · Du học toàn cầu",
  pronoia: "PRONOIA · Phòng thí nghiệm quyết định",
  orion: "PRONOIA (đường dẫn cũ) · Phòng thí nghiệm quyết định",
  evidentia: "EVIDENTIA · Hộ chiếu quyết định",
  praxis: "PRAXIS · Hành động và thích ứng",
  pulse: "PRAXIS (đường dẫn cũ) · Hành động và thích ứng",
  haven: "Haven legacy · Công cụ tài chính quản trị",
  admin: "Nexus Console · Quản trị hệ thống",
  "admin-diagnostics": "Nexus Console · Chẩn đoán hệ thống",
} as const;

export type AdvisorPageContext = keyof typeof ADVISOR_PAGE_CONTEXTS;

export function safeAdvisorPageContext(value: unknown): AdvisorPageContext {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(ADVISOR_PAGE_CONTEXTS, value)
    ? value as AdvisorPageContext
    : "general";
}

export function advisorPageContextFromPath(pathname: string): AdvisorPageContext {
  if (typeof pathname !== "string") return "general";
  const path = pathname.replace(/\/$/, "") || "/";
  const inWorkspace = (base: string) =>
    path === base || path.startsWith(base + "/");
  if (path === "/student/profile") return "student-profile";
  if (path === "/student/transcript") return "student-transcript";
  if (path === "/student/storage") return "student-storage";
  if (path === "/student/modules") return "student-modules";
  if (path === "/student" || path === "/student/exams") return "student-dashboard";
  if (path === "/admin/diagnostics") return "admin-diagnostics";
  if (path === "/admin" || path === "/admin/audit") return "admin";
  if (inWorkspace("/atlas/study-abroad") || path === "/study-abroad" || path === "/haven/study-abroad") return "study-abroad";
  if (inWorkspace("/atlas")) return "atlas";
  if (inWorkspace("/origo")) return "origo";
  if (inWorkspace("/noesis")) return "noesis";
  if (inWorkspace("/lumen")) return "lumen";
  if (inWorkspace("/pronoia")) return "pronoia";
  if (inWorkspace("/orion")) return "orion";
  if (inWorkspace("/evidentia")) return "evidentia";
  if (inWorkspace("/praxis")) return "praxis";
  if (inWorkspace("/pulse")) return "pulse";
  if (inWorkspace("/haven")) return "haven";
  return "general";
}

export function advisorSuggestionsFor(context: AdvisorPageContext): string[] {
  const suggestions: Record<AdvisorPageContext, string[]> = {
    general: ["Tôi nên chọn ngành học như thế nào?", "Điểm chuẩn là gì?", "Hướng dẫn sử dụng CLA"],
    "student-dashboard": ["Em cần cải thiện điều gì?", "Lập kế hoạch học tập theo dữ liệu của tôi", "Tôi nên chọn ngành học như thế nào?"],
    "student-profile": ["Điểm mạnh và điểm cần cải thiện của em?", "Cách cập nhật mục tiêu học tập?", "Tại sao dữ liệu chưa đồng bộ?"],
    "student-transcript": ["Dựa vào bảng điểm, em nên ưu tiên môn nào?", "Điểm mạnh của em là gì?", "Em cần cải thiện điều gì?"],
    "student-storage": ["Trạng thái đồng bộ có ý nghĩa gì?", "Khi nào cần thử đồng bộ lại?", "Báo lỗi lưu dữ liệu ở đâu?"],
    "student-modules": ["Mỗi phân hệ dùng để làm gì?", "Tìm chức năng bảng điểm ở đâu?", "Phân hệ nào chứa kế hoạch học tập?"],
    origo: ["Hồ sơ của tôi còn thiếu dữ liệu gì?", "Tôi có thể đổi hai môn thi dự kiến không?", "Cách kiểm tra đồng bộ học bạ?"],
    noesis: ["SCI, MAS và CSL là gì?", "Vì sao dự báo có giới hạn?", "Xem lịch sử phân tích ở đâu?"],
    lumen: ["SCI, MAS và CSL là gì?", "Xem lịch sử đo ở đâu?", "Vì sao chưa có phân tích?"],
    atlas: ["Điểm kịch bản của tôi?", "Điểm chuẩn là gì?", "Cách sắp xếp nguyện vọng?"],
    "study-abroad": ["Bắt đầu tra cứu quốc gia thế nào?", "Xem checklist hồ sơ ở đâu?", "Chuyển sang mục học bổng thế nào?"],
    pronoia: ["So sánh các kịch bản tương lai thế nào?", "Còn thiếu bao nhiêu điểm theo mục tiêu?", "Thử thay đổi ngân sách ở đâu?"],
    orion: ["Lập kế hoạch học tập theo dữ liệu của tôi", "Còn thiếu bao nhiêu điểm?", "Nguyện vọng của tôi?"],
    evidentia: ["Hộ chiếu quyết định lưu những bằng chứng nào?", "Phân biệt tự báo cáo và xác minh thế nào?", "Xem lịch sử chu kỳ ở đâu?"],
    praxis: ["Ghi check-in cho chu kỳ hiện tại ở đâu?", "Khi nào nên đánh giá lại T0/T1?", "Bước hành động tiếp theo là gì?"],
    pulse: ["Đọc báo cáo tiến độ thế nào?", "Vì sao chưa có dữ liệu tăng trưởng?", "Tìm việc cần làm tiếp theo ở đâu?"],
    haven: ["Cách dùng công cụ tài chính quản trị?", "Kiểm tra trạng thái công cụ cũ ở đâu?", "Vì sao chi phí đang để trống?"],
    admin: ["Tìm công cụ kiểm tra hệ thống ở đâu?", "Phân biệt Admin và Student thế nào?", "Xem trạng thái kiểm thử ở đâu?"],
    "admin-diagnostics": ["Ý nghĩa PASS và NOT TESTED?", "Xem lỗi chẩn đoán thế nào?", "Làm sao quay lại Nexus Console?"],
  };
  return suggestions[context];
}
