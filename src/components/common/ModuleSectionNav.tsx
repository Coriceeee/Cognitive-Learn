import { Badge } from "@astryxdesign/core/Badge";
import { getStudentSubmodules, type StudentModuleKey } from "../../data/moduleSubmodules";
import { currentFocusedPath } from "../../lib/focusedModuleRoute";
import { planGuidedNavigation, type GuidedSection } from "../../lib/moduleWayfinding";

const moduleLabels: Record<StudentModuleKey, { name: string; brandName: string; home: string; short: string }> = {
  seed: { name: "Hồ sơ học tập", brandName: "ORIGO", home: "/origo", short: "Hồ sơ" },
  lumen: { name: "Phân tích năng lực", brandName: "NOESIS", home: "/noesis", short: "Phân tích" },
  atlas: { name: "Ngành và trường", brandName: "ATLAS", home: "/atlas", short: "Định hướng" },
  orion: { name: "Lựa chọn tương lai", brandName: "PRONOIA", home: "/pronoia", short: "Quyết định" },
  evidentia: { name: "Bằng chứng và lịch sử", brandName: "EVIDENTIA", home: "/evidentia", short: "Bằng chứng" },
  pulse: { name: "Hành động và thích ứng", brandName: "PRAXIS", home: "/praxis", short: "Hành động" },
  haven: { name: "Học bổng và tài chính", brandName: "Hành trang thế giới", home: "/haven", short: "Hỗ trợ" },
};

const moduleBrandVariant: Record<StudentModuleKey, "green" | "yellow" | "blue" | "purple" | "pink" | "cyan"> = {
  seed: "green", lumen: "yellow", atlas: "blue", orion: "purple", evidentia: "cyan", pulse: "pink", haven: "cyan",
};

// Hide duplicate or technical destinations from the default student navigation.
 // Their direct routes and engines remain intact for contextual access and backward compatibility.
const hiddenFromStudentNav: Partial<Record<StudentModuleKey, readonly string[]>> = {
  seed: ["storage", "exams"],
  lumen: ["state", "growth", "roadmap", "assistant"],
  pulse: ["inputs"],
  haven: ["plan"],
};

const focusPriority: Record<StudentModuleKey, string[]> = {
  seed: ["profile", "transcript", "exams"],
  lumen: ["indices", "insight", "advanced"],
  atlas: ["vietnam", "fit", "scholarships"],
  orion: ["input", "scenario", "roadmap"],
  evidentia: ["passport", "decision"],
  pulse: ["checkin", "overview"],
  haven: ["scholarships", "finance"],
};
const taskNames: Record<string, string> = {
  "/student/profile": "Hồ sơ học tập",
  "/student/transcript": "Bảng điểm",
  "/origo/profile": "Thông tin & mục tiêu",
  "/origo/transcript": "Học bạ & điểm số",
  "/origo/data": "Tình trạng đồng bộ",

  "/noesis/indices": "Bảy chỉ báo học tập",
  "/noesis/advanced": "Dự báo học tập",
  "/noesis/forecast": "Kịch bản học tập",
  "/noesis/insights": "Điểm mạnh & khoảng trống",
  "/noesis/state": "Tín hiệu hiện tại",
  "/noesis/history": "Diễn biến theo thời gian",
  "/noesis/roadmap": "Lộ trình rà soát",
  "/noesis/evidence": "Bằng chứng & giới hạn",
  "/noesis/assistant": "Giải thích kết quả",

  "/atlas/subjects": "Tổ hợp xét tuyển",
  "/atlas/scholarships": "Học bổng có nguồn",
  "/atlas/recommendations": "Gợi ý ngành và trường",
  "/atlas/vietnam": "Tuyển sinh trong nước",

  "/pronoia/inputs": "Mục tiêu & giả định",
  "/pronoia/scenarios": "So sánh phương án",
  "/pronoia/roadmap": "Lộ trình hành động",
  "/pronoia/finance": "Kịch bản tài chính",
  "/evidentia": "Hộ chiếu quyết định",

  "/praxis/progress": "Tiến độ của tôi",
  "/praxis/checkin": "Ghi nhận tuần học",
  "/praxis/inputs": "Tín hiệu tiến độ",
  "/praxis/reports": "Tổng kết tiến độ",
  "/praxis/actions": "Việc nên làm tiếp",
  "/praxis/audit": "Kiểm tra liên thông",

  "/haven/scholarships": "Học bổng phù hợp",
  "/haven/finance": "Chi phí và khả năng chi trả",
};

function SectionLink({ item, active }: { item: GuidedSection; active: boolean }) {
  return <a href={item.href} className={active ? "is-active" : ""}
    aria-current={active ? "page" : undefined}
    title={item.status === "partial" ? `${item.description} (Đang hoàn thiện)` : item.description}>
    {taskNames[item.href ?? ""] ?? item.title}
  </a>;
}

const homeTabLabels: Record<StudentModuleKey, string> = {
  seed: "Tổng quan hồ sơ",
  lumen: "Tổng quan năng lực",
  atlas: "Khám phá",
  orion: "Tổng quan quyết định",
  evidentia: "Hộ chiếu quyết định",
  pulse: "Tổng quan hành động",
  haven: "Tổng quan hỗ trợ",
};

/** The four study-abroad destinations belong to the SAME navigation bar, not
 * a second, conflicting set of tabs rendered inside the study-abroad page. */
function studyAbroadSections(): GuidedSection[] {
  const country = new URLSearchParams(window.location.search).get("country");
  const suffix = country ? `?country=${encodeURIComponent(country)}` : "";
  return [
    { id: "destination", title: "Chọn điểm đến", href: `/atlas/study-abroad${suffix}`, description: "Tìm điểm đến du học", group: "Du học", status: "partial" },
    { id: "programs", title: "Trường & chương trình", href: `/atlas/study-abroad/programs${suffix}`, description: "Tìm chương trình và trường có nguồn", group: "Du học", status: "partial" },
    { id: "requirements", title: "Hành trang đầu vào", href: `/atlas/study-abroad/requirements${suffix}`, description: "Đối chiếu điều kiện hồ sơ", group: "Du học", status: "partial" },
    { id: "sources", title: "Đường đến hồ sơ", href: `/atlas/study-abroad/sources${suffix}`, description: "Kiểm tra nguồn và các bước nộp hồ sơ", group: "Du học", status: "partial" },
  ];
}

/** One student-only navigation component and one visual bar across all
 * six workspaces. Keep the student's default navigation focused; redundant and
 * technical destinations remain on their direct routes but are not promoted.
 * No duplicate cross-module dropdown: the student dashboard owns that journey.
 * Works with existing SPA anchors and unsaved-draft navigation guard. */
export default function ModuleSectionNav({ moduleKey }: { moduleKey: StudentModuleKey }) {
  const hidden = new Set(hiddenFromStudentNav[moduleKey] ?? []);
  const items = getStudentSubmodules(moduleKey).filter(item => !hidden.has(item.id));
  const priority = focusPriority[moduleKey];
  const ordered = [...items].sort((a,b) => (priority.indexOf(a.id) < 0 ? 99 : priority.indexOf(a.id)) - (priority.indexOf(b.id) < 0 ? 99 : priority.indexOf(b.id)));
  const module = moduleLabels[moduleKey];
  const currentPath = currentFocusedPath();
  const guide = planGuidedNavigation(ordered, module.home, currentPath, moduleKey === "haven" || moduleKey === "pulse" ? 2 : 3);
  const inStudyAbroad = moduleKey === "atlas" &&
    (currentPath === "/atlas/study-abroad" || currentPath.startsWith("/atlas/study-abroad/"));
  const tabs = inStudyAbroad ? studyAbroadSections() : guide.featured;
  const more = inStudyAbroad ? guide.available.filter(item => item.id !== "abroad") : guide.more;

  return (
    <nav className="cla-module-subnav cla-focus-nav cla-guided-workspace cla-unified-bar"
      data-module={moduleKey} aria-label={`Chức năng ${module.name}`}>
      <div className="cla-unified-identity" aria-label={`Đang ở phân hệ ${module.name}`}>
        <span className="cla-unified-identity-mark" aria-hidden="true">{module.short.slice(0, 1)}</span>
        <span className="cla-unified-identity-copy"><strong>{module.short}</strong><Badge className="cla-unified-identity-brand" variant={moduleBrandVariant[moduleKey]} label={module.brandName} /></span>
      </div>

      <div className="cla-module-subnav-links cla-guided-primary cla-unified-tabs" role="group"
        aria-label={inStudyAbroad ? "Các mục du học" : `Các mục ${module.name}`}>
        <a className={!inStudyAbroad && guide.onHome ? "is-active" : ""} href={module.home}
          aria-current={!inStudyAbroad && guide.onHome ? "page" : undefined}>
          {inStudyAbroad ? "← Atlas" : homeTabLabels[moduleKey]}
        </a>
        {tabs.map(item => <SectionLink key={item.id} item={item}
          active={inStudyAbroad ? currentPath === item.href?.split("?")[0] : item === guide.active} />)}
      </div>

      <div className="cla-guided-controls cla-unified-actions">
        <button type="button" className="cla-guided-help-trigger"
          onClick={() => window.dispatchEvent(new CustomEvent("cla:open-module-guide", { detail: { module: { seed: "origo", lumen: "noesis", atlas: "atlas", orion: "pronoia", evidentia: "evidentia", pulse: "praxis", haven: "atlas" }[moduleKey] } }))}>
          <span aria-hidden="true">?</span> Hướng dẫn
        </button>
        {more.length > 0 && <details className="cla-guided-more" key={currentPath}>
          <summary aria-label="Xem các mục chức năng khác">Mở rộng <span>{more.length}</span><span aria-hidden="true" className="cla-guided-chevron">⌄</span></summary>
          <div className="cla-guided-more-content" role="group" aria-label="Các mục khác trong phân hệ">
            {more.map(item => <SectionLink key={item.id} item={item} active={false} />)}
          </div>
        </details>}

      </div>
    </nav>
  );
}
