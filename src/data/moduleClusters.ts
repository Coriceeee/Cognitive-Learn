import atlasIcon from "../assets/modules/atlas-admission.webp";
import havenIcon from "../assets/modules/haven-support.webp";
import lumenIcon from "../assets/modules/lumen-intelligence.webp";
import nexusIcon from "../assets/modules/nexus-core.webp";
import orionIcon from "../assets/modules/orion-strategy.webp";
import pulseIcon from "../assets/modules/pulse-monitor.webp";
import seedIcon from "../assets/modules/seed-profile.webp";

export type ModuleKey =
  | "nexus"
  | "seed"
  | "lumen"
  | "atlas"
  | "orion"
  | "evidentia"
  | "pulse"
  | "haven";

export type UserRoleScope = "student" | "admin";

export type ModuleAction = {
  label: string;
  description: string;
  path?: string;
};

export type ModuleCluster = {
  /**
   * Cấu trúc ban đầu dùng cho AdminPage.
   */
  key: ModuleKey;
  subtitle: string;
  meaning: string;
  actions: ModuleAction[];

  /**
   * Cấu trúc mới dùng cho ModuleClusterGrid / route module.
   */
  id: string;
  name: string;
  code: string;
  tagline: string;
  description: string;
  icon: string;
  href: string;
  status: "ready" | "building" | "core";
  visibleFor: UserRoleScope[];
};

export const moduleClusters: ModuleCluster[] = [
  {
    key: "nexus",
    id: "nexus-core",
    name: "NEXUS Core",
    code: "NEXUS",
    subtitle: "Trung tâm điều phối",
    tagline: "Trung tâm điều phối",
    meaning:
      "Nơi admin quan sát toàn bộ hệ thống, kiểm thử vai trò và điều phối các cụm chức năng.",
    description:
      "Điều phối, phân quyền, chẩn đoán và kiểm thử hệ thống; dữ liệu tuyển sinh được quản lý theo nghiệp vụ ATLAS.",
    icon: nexusIcon,
    href: "/admin",
    status: "core",
    visibleFor: ["admin"],
    actions: [
      {
        label: "Tổng quan hệ thống",
        description:
          "Xem số lượng người dùng, trạng thái dữ liệu và các module chính.",
      },
      {
        label: "Xem như học sinh",
        description: "Mở giao diện học sinh để kiểm thử trải nghiệm.",
        path: "/student",
      },
    ],
  },
  {
    key: "seed",
    id: "seed-profile",
    name: "ORIGO",
    code: "ORIGO",
    subtitle: "Dữ liệu nền học sinh",
    tagline: "Hồ sơ học sinh",
    meaning:
      "Nơi hình thành hồ sơ học tập của học sinh: thông tin cá nhân, điểm số, GPA, môn lựa chọn và mục tiêu.",
    description:
      "Lưu hồ sơ học tập, điểm số, hành vi học tập và dữ liệu nền để các engine khác phân tích.",
    icon: seedIcon,
    href: "/origo",
    status: "core",
    visibleFor: ["student", "admin"],
    actions: [
      {
        label: "Mở dashboard học sinh",
        description:
          "Kiểm thử giao diện học sinh và dữ liệu hồ sơ học tập hiện tại.",
        path: "/origo",
      },
      {
        label: "Nhập hồ sơ học tập",
        description:
          "Mở form ORIGO để nhập thông tin cá nhân, môn lựa chọn, điểm số và mục tiêu.",
        path: "/origo/profile",
      },
      {
        label: "Kiểm tra dữ liệu nền",
        description:
          "Đánh giá dữ liệu học sinh trước khi đưa sang NOESIS, ATLAS, PRONOIA và PRAXIS.",
      },
    ],
  },
  {
    key: "lumen",
    id: "lumen-intelligence",
    name: "NOESIS",
    code: "NOESIS",
    subtitle: "Ánh sáng nhận thức",
    tagline: "Phân tích nhận thức",
    meaning:
      "Phân tích chỉ số nhận thức học tập, mức độ ổn định, khả năng thích ứng và cảnh báo rủi ro học tập.",
    description:
      "Đánh giá SCI, MAS, CSL và mức độ sẵn sàng học tập dựa trên hồ sơ học sinh.",
    icon: lumenIcon,
    href: "/noesis",
    status: "core",
    visibleFor: ["student", "admin"],
    actions: [
      {
        label: "Xem phân tích nhận thức",
        description:
          "Kiểm thử SCI, MAS, CSL và các cảnh báo nhận thức trên trang học sinh.",
        path: "/noesis",
      },
      {
        label: "Kiểm tra Cognitive Engine",
        description:
          "Đánh giá kết quả rule-based cognitive engine từ dữ liệu ORIGO.",
      },
      {
        label: "Chuẩn bị dữ liệu ML",
        description: "Đánh dấu dữ liệu cần dùng cho bước ML tự build sau này.",
      },
    ],
  },
  {
    key: "atlas",
    id: "atlas-admission",
    name: "ATLAS",
    code: "ATLAS",
    subtitle: "Bản đồ tuyển sinh",
    tagline: "AI tuyển sinh",
    meaning:
      "Tuyển sinh Việt Nam, du học mọi quốc gia, chương trình liên kết và chiến lược nguyện vọng; từng nhóm có trang riêng.",
    description:
      "Tra cứu ngành/trường trong nước và quốc tế, chương trình, học bổng, điều kiện tuyển sinh và nguyện vọng theo nguồn.",
    icon: atlasIcon,
    href: "/atlas",
    status: "ready",
    visibleFor: ["student", "admin"],
    actions: [
      {
        label: "Mở ATLAS",
        description:
          "Tra cứu tuyển sinh đại học tại Việt Nam, ngành, trường và nguồn chính thức.",
        path: "/atlas",
      },
      {
        label: "Chạy Admission Engine",
        description:
          "Kiểm thử gợi ý ngành/trường theo điểm mô phỏng và dữ liệu ATLAS.",
        path: "/atlas#atlas-engine",
      },
      {
        label: "Kiểm tra Knowledge Base",
        description:
          "Theo dõi ngành, mã ngành, tổ hợp, phương thức xét tuyển và nguồn dữ liệu.",
        path: "/atlas#atlas-programs",
      },
      {
        label: "Tra cứu du học toàn cầu",
        description: "Khám phá quốc gia, trường và điều kiện ứng tuyển; không bịa thông tin chưa có nguồn.",
        path: "/atlas/study-abroad",
      },
    ],
  },
  {
    key: "orion",
    id: "orion-strategy",
    name: "PRONOIA",
    code: "PRONOIA",
    subtitle: "Phòng thí nghiệm quyết định",
    tagline: "So sánh lựa chọn tương lai",
    meaning:
      "Đặt giả định, so sánh đánh đổi về thời gian, mức áp lực, mục tiêu học tập và ngân sách trước khi chọn phương án.",
    description:
      "Mô phỏng kịch bản học tập và tài chính bằng quy tắc minh bạch; không tạo xác suất trúng tuyển.",
    icon: orionIcon,
    href: "/pronoia",
    status: "ready",
    visibleFor: ["student", "admin"],
    actions: [
      {
        label: "Mở PRONOIA",
        description:
          "So sánh mức tăng điểm giả định, giới hạn thời gian và lộ trình hành động.",
        path: "/pronoia",
      },
      {
        label: "Kiểm tra kịch bản học tập",
        description: "So sánh chiến lược cân bằng, tập trung và bứt phá.",
        path: "/pronoia",
      },
      {
        label: "Mở kịch bản tài chính",
        description:
          "So sánh ngân sách, học phí, sinh hoạt và các khoản hỗ trợ theo giả định.",
        path: "/pronoia/finance",
      },
      {
        label: "Mở hộ chiếu quyết định",
        description: "Truy xuất các chu kỳ, phiên bản, check-in, lần đo lại và giới hạn bằng chứng đã lưu.",
        path: "/evidentia",
      },
    ],
  },
  {
    key: "evidentia",
    id: "evidentia-passport",
    name: "EVIDENTIA",
    code: "EVIDENTIA",
    subtitle: "Hộ chiếu quyết định",
    tagline: "Bằng chứng xuyên hành trình",
    meaning:
      "Lưu và truy xuất đầu vào, phương án, nguồn, phiên bản, check-in và kết quả đo lại trong các chu kỳ đã ghi nhận.",
    description:
      "Hộ chiếu quyết định dựa trên lịch sử chu kỳ đã lưu; phân biệt dữ liệu tự báo cáo, kiểm tra cấu trúc và bằng chứng khoa học.",
    icon: nexusIcon,
    href: "/evidentia",
    status: "building",
    visibleFor: ["student", "admin"],
    actions: [
      {
        label: "Mở hộ chiếu quyết định",
        description: "Truy xuất chu kỳ, check-in, lần đo lại, phiên bản nguồn và giới hạn bằng chứng.",
        path: "/evidentia",
      },
      {
        label: "Quay lại phòng quyết định",
        description: "Xem hoặc tạo chu kỳ mới trước khi theo dõi hành động.",
        path: "/pronoia",
      },
    ],
  },
  {
    key: "pulse",
    id: "pulse-monitor",
    name: "PRAXIS",
    code: "PRAXIS",
    subtitle: "Hành động và thích ứng",
    tagline: "Kế hoạch · check-in · đo lại",
    meaning:
      "Thực hiện kế hoạch, ghi nhận hành động, theo dõi check-in, đánh giá lại T0/T1 và điều chỉnh chu kỳ tiếp theo.",
    description:
      "PRAXIS kết nối kế hoạch từ PRONOIA với check-in và lần đo lại; phân biệt tự báo cáo với dữ liệu đã xác minh.",
    icon: pulseIcon,
    href: "/praxis",
    status: "ready",
    visibleFor: ["student", "admin"],
    actions: [
      {
        label: "Mở PRAXIS",
        description: "Tiếp tục chu kỳ, ghi check-in và xem lại kết quả đo lường.",
        path: "/praxis",
      },
      {
        label: "Ghi check-in",
        description: "Ghi nhận thời gian và hành động do bạn tự báo cáo.",
        path: "/praxis/checkin",
      },
      {
        label: "Xem hộ chiếu quyết định",
        description: "Đối chiếu lịch sử và phiên bản của chu kỳ đã lưu.",
        path: "/evidentia",
      },
    ],
  },
  {
    key: "haven",
    id: "haven-support",
    name: "HAVEN",
    code: "HAVEN",
    subtitle: "Hỗ trợ và đồng hành",
    tagline: "Học bổng / hỗ trợ tài chính",
    meaning:
      "Học bổng trong nước/quốc tế, chi phí giáo dục, khả năng tài chính và phương án hỗ trợ.",
    description:
      "Phân tích học bổng, tài chính và hỗ trợ; chuyển tra cứu trường và điều kiện du học sang Atlas.",
    icon: havenIcon,
    href: "/haven",
    status: "ready",
    visibleFor: ["student", "admin"],
    actions: [
      {
        label: "Mở không gian HAVEN",
        description:
          "Kiểm thử học bổng, hỗ trợ tài chính và kế hoạch giảm áp lực cho học sinh.",
        path: "/haven",
      },
      {
        label: "Gợi ý học bổng",
        description:
          "Đánh giá học bổng đầu vào, học bổng học tập và hỗ trợ tài chính.",
        path: "/haven",
      },
      {
        label: "Tài chính & khả năng chi trả",
        description:
          "Ngân sách học tập, học phí và hỗ trợ tài chính thuộc Haven.",
        path: "/haven#haven-financial",
      },
    ],
  },
];

export const studentModuleClusters = moduleClusters.filter((module) =>
  module.visibleFor.includes("student")
);

export const adminModuleClusters = moduleClusters;

export function getModulesByRole(role: UserRoleScope | "all") {
  if (role === "all") return moduleClusters;

  return moduleClusters.filter((module) => module.visibleFor.includes(role));
}

export function getModuleStatusLabel(status: ModuleCluster["status"]) {
  if (status === "ready") return "Đã kết nối";
  if (status === "core") return "Lõi hệ thống";
  return "Đang phát triển";
}