/**
 * CP25/V6: Role-specific navigation; student and admin catalogs are separate.
 * A link is provided only when the corresponding page/section exists.
 * This registry is navigation metadata, NOT evidence that a feature is validated.
 */
import type { ModuleKey } from "./moduleClusters";

export type SubmoduleStatus = "available" | "partial" | "planned";

export type ModuleSubmodule = {
  id: string;
  title: string;
  description: string;
  group: string;
  href?: string;
  status: SubmoduleStatus;
};

export type ModuleSubmoduleDirectory = {
  title: string;
  description: string;
  submodules: ModuleSubmodule[];
};

/** Admin/Research directory, never the student navigation source. */
export const moduleSubmoduleDirectory: Record<ModuleKey, ModuleSubmoduleDirectory> = {
  nexus: {
    title: "Nexus · Điều phối & quản trị",
    description: "Các khu vực điều hành và kiểm tra độc lập; quyền dữ liệu vẫn do backend/Firestore Rules quyết định.",
    submodules: [
      { id: "console", title: "Bảng điều khiển", description: "Điều hướng và tình trạng các module hệ thống.", group: "Vận hành", href: "/admin", status: "partial" },
      { id: "diagnostics", title: "Chẩn đoán hệ thống", description: "Kiểm tra dữ liệu, nguồn và trạng thái kỹ thuật theo quyền.", group: "Kiểm thử", href: "/admin/diagnostics", status: "partial" },
      { id: "role-preview", title: "Kiểm thử vai trò", description: "Mở các góc nhìn trong chế độ kiểm thử, không cấp quyền đọc hồ sơ người khác.", group: "Kiểm thử", href: "/admin#nexus-role-preview", status: "partial" },
      { id: "user-audit", title: "Quản lý tài khoản", description: "Chỉ triển khai qua backend đặc quyền có nhật ký kiểm toán.", group: "Quản trị", status: "planned" },
    ],
  },
  seed: {
    title: "ORIGO · Hồ sơ và bản sắc học tập",
    description: "Dữ liệu học sinh được nhập, tính toán và lưu ở đây; các module khác sử dụng kết quả đã đồng bộ.",
    submodules: [
      { id: "overview", title: "Tổng quan học sinh", description: "Hồ sơ, mức độ đầy đủ và việc cần làm tiếp theo.", group: "Hồ sơ", href: "/origo", status: "available" },
      { id: "profile", title: "Hồ sơ & mục tiêu", description: "Thông tin học tập, mục tiêu, bốn môn lựa chọn và dữ liệu đầu vào.", group: "Hồ sơ", href: "/origo/profile", status: "available" },
      { id: "transcript", title: "Bảng điểm & GPA", description: "Điểm theo năm/học kỳ và kết quả học bạ, không tự điền điểm thiếu.", group: "Học lực", href: "/origo/transcript", status: "partial" },
      { id: "storage", title: "Kho dữ liệu & đồng bộ", description: "Kiểm tra trạng thái lưu trữ Firestore và lịch sử dữ liệu.", group: "Dữ liệu", href: "/origo/data", status: "partial" },
    ],
  },
  lumen: {
    title: "NOESIS · Trí tuệ & phân tích nhận thức",
    description: "Phân tích bảy chỉ báo học tập, diễn giải dữ liệu và thể hiện rõ giới hạn của từng kịch bản.",
    submodules: [
      { id: "indices", title: "Chỉ số SCI / MAS / CSL", description: "Xem các chỉ số thử nghiệm và giới hạn của phép tính.", group: "Đánh giá", href: "/noesis/indices", status: "partial" },
      { id: "growth", title: "Lịch sử & biến động", description: "So sánh phép đo theo thời gian khi có dữ liệu hợp lệ.", group: "Theo dõi", href: "/noesis/history", status: "partial" },
      { id: "insight", title: "Phân tích & giải thích", description: "Yếu tố đóng góp, bằng chứng và gợi ý theo dữ liệu.", group: "Phân tích", href: "/noesis/insights", status: "partial" },
      { id: "assistant", title: "Diễn giải Gemini", description: "AI giải thích từ context có cấu trúc; không tự tính điểm hay xác suất.", group: "Phân tích", href: "/noesis/assistant", status: "partial" },
      { id: "ml-readiness", title: "Sẵn sàng dữ liệu ML (Research)", description: "Kiểm tra nhãn outcome, consent, missingness và leakage trước khi train.", group: "Nghiên cứu", href: "/admin/diagnostics?view=ml", status: "partial" },
    ],
  },
  atlas: {
    title: "ATLAS · Đại học, ngành học và học bổng",
    description: "Tra cứu đại học, chương trình, tuyển sinh, nghề nghiệp và học bổng có nguồn; kịch bản ngân sách được tích hợp trong PRONOIA.",
    submodules: [
      { id: "vietnam", title: "Tuyển sinh Việt Nam", description: "Ngành, trường, phương thức và điểm chuẩn 2024–2026 theo nguồn; độ phủ dữ liệu vẫn cần mở rộng.", group: "Trong nước", href: "/atlas#atlas-official-admissions", status: "partial" },
      { id: "abroad", title: "Du học toàn cầu", description: "Chọn quốc gia/vùng lãnh thổ, đối chiếu trường, ngành và điều kiện khi có nguồn.", group: "Quốc tế", href: "/atlas/study-abroad", status: "partial" },
      { id: "joint", title: "Liên kết quốc tế tại Việt Nam", description: "Chương trình do trường tại Việt Nam tiếp nhận hồ sơ, không trộn với du học trực tiếp.", group: "Trong nước", href: "/atlas#atlas-joint-programs", status: "partial" },
      { id: "fit", title: "Gợi ý ngành & trường", description: "Phân tích mức phù hợp theo hồ sơ và dữ liệu có nguồn; không bịa xác suất đậu.", group: "Cá nhân hóa", href: "/atlas#atlas-engine", status: "partial" },
      { id: "scholarships", title: "Học bổng có nguồn", description: "Tra điều kiện, đơn vị cấp, kỳ tuyển và nguồn gốc; không suy ra xác suất nhận học bổng.", group: "Cơ hội", href: "/atlas/scholarships", status: "partial" },
      { id: "sources", title: "Kiểm toán Knowledge Base (Admin)", description: "Tra chứng cứ, năm áp dụng, ngày cập nhật và các bản nháp cần kiểm chứng.", group: "Dữ liệu", href: "/atlas#atlas-programs", status: "partial" },
      { id: "reader", title: "Nhập / kiểm tra đề án (Admin)", description: "Hỗ trợ nhập và kiểm tra thông tin từ nguồn tuyển sinh.", group: "Dữ liệu", href: "/atlas#atlas-gemini-reader", status: "partial" },
    ],
  },
  orion: {
    title: "PRONOIA · Phòng thí nghiệm quyết định",
    description: "So sánh kịch bản học tập, ràng buộc thời gian/áp lực và ngân sách; mọi kết quả đều có giả định và giới hạn.",
    submodules: [
      { id: "input", title: "Dữ liệu & mục tiêu", description: "Điểm, ngành mục tiêu, thời gian và các giả định mô phỏng.", group: "Lập kế hoạch", href: "/pronoia/inputs", status: "partial" },
      { id: "scenario", title: "Mô phỏng 3 chiến lược", description: "So sánh cân bằng, tập trung và bứt phá.", group: "Mô phỏng", href: "/pronoia/scenarios", status: "partial" },
      { id: "roadmap", title: "Lộ trình theo tuần", description: "Mốc học tập và gợi ý hành động có thời hạn.", group: "Hành động", href: "/pronoia/roadmap", status: "partial" },
      { id: "finance", title: "Kịch bản tài chính", description: "So sánh ngân sách, học phí, sinh hoạt và các khoản hỗ trợ theo số liệu tự nhập.", group: "Tài chính", href: "/pronoia/finance", status: "partial" },
      { id: "passport", title: "Hộ chiếu quyết định", description: "Truy xuất chu kỳ, check-in, lần đo lại, phiên bản và giới hạn bằng chứng đã lưu.", group: "Bằng chứng", href: "/evidentia", status: "partial" },
    ],
  },
  evidentia: {
    title: "EVIDENTIA · Hộ chiếu quyết định",
    description: "Truy xuất chu kỳ đã lưu, nguồn, phiên bản, check-in, lần đo lại và giới hạn bằng chứng.",
    submodules: [
      { id: "passport", title: "Hộ chiếu quyết định", description: "Xem đầu vào, phương án, check-in, đo lại và phiên bản bằng chứng của chu kỳ đã lưu.", group: "Bằng chứng", href: "/evidentia", status: "partial" },
      { id: "decision", title: "Quay lại quyết định", description: "Mở PRONOIA để so sánh hoặc tạo phương án mới.", group: "Hành trình", href: "/pronoia", status: "available" },
    ],
  },
  pulse: {
    title: "PRAXIS · Hành động & thích ứng",
    description: "Thực hiện kế hoạch, ghi check-in, đánh giá lại T0/T1 và điều chỉnh chu kỳ; không suy ra quan hệ nhân quả.",
    submodules: [
      { id: "pipeline", title: "Audit dữ liệu liên thông (Admin)", description: "Đối chiếu dữ liệu ORIGO–NOESIS–PRONOIA–PRAXIS và Evidence Record.", group: "Nguồn dữ liệu", href: "/praxis#audit", status: "partial" },
      { id: "overview", title: "Chỉ số & tiến độ", description: "Tổng quan theo dữ liệu hợp lệ, có thông báo khi chưa đủ.", group: "Theo dõi", href: "/praxis/progress", status: "partial" },
      { id: "reports", title: "Kiểm thử báo cáo cá nhân", description: "Tóm tắt tiến độ và hành động tiếp theo của hồ sơ học sinh.", group: "Báo cáo", href: "/praxis/reports", status: "partial" },
      { id: "next", title: "Việc cần làm tiếp theo", description: "Danh sách hành động khuyến nghị và các giới hạn.", group: "Hành động", href: "/praxis/actions", status: "partial" },
    ],
  },
  haven: {
    title: "Haven · Công cụ tài chính cũ",
    description: "Các công cụ tài chính kế thừa; thư viện học bổng đã chuyển sang ATLAS.",
    submodules: [
      { id: "finance", title: "Ngân sách & chi phí", description: "Tính khả năng chi trả theo các khoản học phí, sinh hoạt và ngân sách nhập vào.", group: "Tài chính", href: "/haven#haven-financial", status: "partial" },
      { id: "family", title: "Kế hoạch hỗ trợ cá nhân", description: "Gợi ý học bổng, tài chính và hành động cho học sinh.", group: "Đồng hành", href: "/haven#haven-support-roles", status: "partial" },
      { id: "plan", title: "Kế hoạch hỗ trợ", description: "Tổng hợp những hành động có thể thực hiện tiếp theo.", group: "Đồng hành", href: "/haven#haven-support-plan", status: "partial" },
      { id: "opportunity", title: "Khoảng cách cơ hội", description: "Đối chiếu thiếu hụt về chi phí và điều kiện khi có nguồn dữ liệu.", group: "Tài chính", status: "planned" },
    ],
  },
};

export function getSubmodules(key: ModuleKey): ModuleSubmodule[] {
  return moduleSubmoduleDirectory[key].submodules;
}

/**
 * Student-only menu: independently curated from admin/Research tasks.
 * It does not grant permissions; AccessGate, backend endpoints and Firestore
 * must enforce actual authorization. A hidden admin task must not be
 * presented as a student workflow or reached by student-specific links.
 */
export type StudentModuleKey = Exclude<ModuleKey, "nexus">;
export const studentSubmoduleDirectory: Record<StudentModuleKey, ModuleSubmoduleDirectory> = {
  seed: {
    title: "Hồ sơ học tập",
    description: "Cập nhật thông tin, xem học bạ và kiểm tra dữ liệu đã được đồng bộ.",
    submodules: [
      { id: "overview", title: "Tổng quan hồ sơ", description: "Xem tình trạng hồ sơ, học bạ và bước tiếp theo.", group: "Hồ sơ", href: "/origo", status: "available" },
      { id: "profile", title: "Thông tin & mục tiêu", description: "Cập nhật thông tin học tập, mục tiêu và môn học.", group: "Hồ sơ", href: "/origo/profile", status: "available" },
      { id: "transcript", title: "Học bạ & điểm số", description: "Xem điểm theo năm và học kỳ; điểm còn thiếu không tự chuyển thành 0.", group: "Học lực", href: "/origo/transcript", status: "partial" },
      { id: "exams", title: "Những cột mốc", description: "Chọn kỳ thi, nhập ngày và nguồn; mốc sắp tới hiện trên trang tổng quan.", group: "Học lực", href: "/student/exams", status: "available" },
      { id: "storage", title: "Tình trạng đồng bộ", description: "Kiểm tra trạng thái lưu dữ liệu học tập của bạn.", group: "Cá nhân", href: "/origo/data", status: "partial" },
    ],
  },
  lumen: {
    title: "Phân tích năng lực",
    description: "Xem bảy chỉ báo học tập, diễn biến theo thời gian, giải thích và giới hạn dự báo.",
    submodules: [
      { id: "indices", title: "Phổ nhận thức", description: "Xem chỉ số thử nghiệm và giới hạn diễn giải.", group: "Đánh giá", href: "/noesis/indices", status: "partial" },
      { id: "state", title: "Tín hiệu của tôi", description: "Học lực, hành vi và mục tiêu đã lưu.", group: "Đánh giá", href: "/noesis/state", status: "partial" },
      { id: "growth", title: "Đường nét thay đổi", description: "Theo dõi thay đổi khi đã có nhiều lần đo hợp lệ.", group: "Tiến độ", href: "/noesis/history", status: "partial" },
      { id: "insight", title: "Điểm sáng & khoảng trống", description: "Xem yếu tố đóng góp và các gợi ý theo hồ sơ.", group: "Phân tích", href: "/noesis/insights", status: "partial" },
      { id: "advanced", title: "Góc nhìn dự báo", description: "Kết quả mô hình quy tắc thử nghiệm và giới hạn.", group: "Phân tích", href: "/noesis/advanced", status: "partial" },
      { id: "roadmap", title: "Lối học thích ứng", description: "Các mốc rà soát liên module.", group: "Hành động", href: "/noesis/roadmap", status: "partial" },
      { id: "evidence", title: "Bằng chứng phía sau", description: "Theo dõi chu kỳ, phương pháp và giới hạn bằng chứng.", group: "Giải thích", href: "/noesis/evidence", status: "partial" },
      { id: "assistant", title: "AI giải nghĩa", description: "Giải thích chỉ số từ dữ liệu có căn cứ, không tự tính xác suất.", group: "Giải thích", href: "/noesis/assistant", status: "partial" },
    ],
  },
  atlas: {
    title: "ATLAS · Bản đồ đại học và cơ hội",
    description: "Tra cứu trường, ngành, phương thức tuyển sinh, nghề nghiệp và học bổng theo nguồn.",
    submodules: [
      { id: "vietnam", title: "Bản đồ đại học", description: "Ngành, trường, phương thức và điểm chuẩn theo năm và nguồn chính thức.", group: "Trong nước", href: "/atlas/vietnam", status: "partial" },
      { id: "abroad", title: "Chạm thế giới", description: "Tra cứu quốc gia, chương trình và điều kiện khi có nguồn xác minh.", group: "Quốc tế", href: "/atlas/study-abroad", status: "partial" },
      { id: "joint", title: "Quốc tế tại Việt Nam", description: "Chương trình quốc tế có đơn vị tuyển sinh tại Việt Nam.", group: "Trong nước", href: "/atlas/joint", status: "partial" },
      { id: "fit", title: "Lối đi hợp mình", description: "Đối chiếu hồ sơ với tiêu chí; chỉ số phù hợp không phải xác suất đậu.", group: "Cá nhân hóa", href: "/atlas/recommendations", status: "partial" },
      { id: "subjects", title: "Tổ hợp chiến lược", description: "Đối chiếu tổ hợp và lưu nguyện vọng.", group: "Cá nhân hóa", href: "/atlas/subjects", status: "partial" },
      { id: "compare", title: "Đồ thị điểm chuẩn", description: "So sánh các trường, ngành và phương thức theo năm.", group: "Tra cứu", href: "/atlas/compare", status: "partial" },
      { id: "sources", title: "Tra cứu nguồn", description: "Xem cổng tuyển sinh, đề án và mức độ chuẩn hóa nguồn theo từng năm.", group: "Tra cứu", href: "/atlas/sources", status: "partial" },
      { id: "scholarships", title: "Học bổng có nguồn", description: "Xem điều kiện, nguồn cấp và kỳ tuyển; trạng thái mở phải xác minh tại website chính thức.", group: "Cơ hội", href: "/atlas/scholarships", status: "partial" },
    ],
  },
  orion: {
    title: "PRONOIA · Lựa chọn tương lai",
    description: "Đặt giả định, so sánh phương án học tập và kịch bản ngân sách trước khi quyết định.",
    submodules: [
      { id: "input", title: "Đích đến của tôi", description: "Xác định điểm, thời gian và mục tiêu cá nhân.", group: "Lập kế hoạch", href: "/pronoia/inputs", status: "partial" },
      { id: "scenario", title: "Phòng thử chiến lược", description: "So sánh cân bằng, tập trung và bứt phá theo giả định.", group: "Mô phỏng", href: "/pronoia/scenarios", status: "partial" },
      { id: "roadmap", title: "Bản thiết kế từng tuần", description: "Xem các mốc và hành động cần thực hiện.", group: "Kế hoạch", href: "/pronoia/roadmap", status: "partial" },
      { id: "finance", title: "Mô phỏng ngân sách", description: "Thử các khoản chi phí và hỗ trợ đã/ chưa xác nhận; số liệu do bạn nhập.", group: "Tài chính", href: "/pronoia/finance", status: "partial" },
      { id: "passport", title: "Hộ chiếu quyết định", description: "Xem lại dữ liệu, phương án, check-in và bằng chứng của các chu kỳ đã lưu.", group: "Bằng chứng", href: "/evidentia", status: "partial" },
      { id: "checkin", title: "Bắt đầu hành động", description: "Ghi nhận nhiệm vụ và đánh giá lại tại PRAXIS.", group: "Hành động", href: "/praxis/checkin", status: "partial" },
    ],
  },
  evidentia: {
    title: "EVIDENTIA · Hộ chiếu quyết định",
    description: "Truy xuất chu kỳ đã lưu, nguồn, phiên bản, check-in, lần đo lại và giới hạn bằng chứng.",
    submodules: [
      { id: "passport", title: "Hộ chiếu quyết định", description: "Xem đầu vào, phương án, check-in, đo lại và phiên bản bằng chứng của chu kỳ đã lưu.", group: "Bằng chứng", href: "/evidentia", status: "partial" },
      { id: "decision", title: "Quay lại quyết định", description: "Mở PRONOIA để so sánh hoặc tạo phương án mới.", group: "Hành trình", href: "/pronoia", status: "available" },
    ],
  },
  pulse: {
    title: "PRAXIS · Hành động và thích ứng",
    description: "Tiếp tục chu kỳ học tập, ghi check-in, xem tiến độ và điều chỉnh bước tiếp theo.",
    submodules: [
      { id: "overview", title: "Nhịp học hiện tại", description: "Theo dõi trạng thái hiện tại từ dữ liệu hợp lệ.", group: "Theo dõi", href: "/praxis/progress", status: "partial" },
      { id: "inputs", title: "Tín hiệu tiến độ", description: "Cập nhật các chỉ số báo cáo đã lưu.", group: "Theo dõi", href: "/praxis/inputs", status: "partial" },
      { id: "checkin", title: "Nhật ký chuyển mình", description: "Ghi hành động và kết quả theo chu kỳ.", group: "Theo dõi", href: "/praxis/checkin", status: "partial" },
      { id: "reports", title: "Bức tranh tiến bộ", description: "Xem bản tóm tắt dành cho học sinh.", group: "Báo cáo", href: "/praxis/reports", status: "partial" },
      { id: "next", title: "Bước tiếp theo", description: "Các hành động học tập được ưu tiên và giới hạn kết quả.", group: "Hành động", href: "/praxis/actions", status: "partial" },
    ],
  },
  haven: {
    title: "Haven · Hành trang thế giới",
    description: "Tìm học bổng, xem chi phí và phương án chuẩn bị của học sinh.",
    submodules: [
      
      { id: "finance", title: "Bài toán tài chính", description: "Ước tính học phí, sinh hoạt và khả năng chi trả từ dữ liệu nhập.", group: "Tài chính", href: "/haven/finance", status: "partial" },
      { id: "plan", title: "Hành trình chuẩn bị", description: "Những hành động có thể thực hiện để chuẩn bị tài chính.", group: "Kế hoạch", href: "/haven/plan", status: "partial" },
      { id: "opportunity", title: "Mảnh ghép còn thiếu", description: "Đối chiếu điều kiện học bổng và khoảng cách tài chính có nguồn.", group: "Cơ hội", status: "planned" },
    ],
  },
};

export function getStudentSubmodules(key: StudentModuleKey): ModuleSubmodule[] {
  return studentSubmoduleDirectory[key].submodules;
}
