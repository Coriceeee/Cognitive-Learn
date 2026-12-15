import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { useEffect, useMemo, useState } from "react";
import {
  getModulesByRole,
  type ModuleCluster,
  type UserRoleScope,
} from "../../data/moduleClusters";
import {
  moduleSubmoduleDirectory,
  studentSubmoduleDirectory,
  type StudentModuleKey,
  type SubmoduleStatus,
} from "../../data/moduleSubmodules";

type ModuleClusterGridProps = {
  variant?: UserRoleScope | "all";
  /** Props cũ được giữ để tránh vỡ các page đã dùng component. */
  role?: UserRoleScope | "all";
  isAdminPreview?: boolean;
  title?: string;
  subtitle?: string;
};

type ModuleDisplay = { name: string; tagline: string };
type ModuleAction = {
  title: string;
  description: string;
  href?: string;
  disabled?: boolean;
  group?: string;
  status?: SubmoduleStatus;
};
type ModuleDetail = {
  eyebrow: string;
  title: string;
  description: string;
  actions: ModuleAction[];
};

const moduleOrder = [
  "seed-profile",
  "lumen-intelligence",
  "atlas-admission",
  "orion-strategy",
  "evidentia-passport",
  "pulse-monitor",
  "haven-support",
  "nexus-core",
];

const moduleBadgeVariants: Record<string, "green" | "yellow" | "blue" | "purple" | "pink" | "cyan" | "neutral"> = {
  seed: "green", lumen: "yellow", atlas: "blue", orion: "purple", evidentia: "cyan", pulse: "pink", haven: "cyan", nexus: "neutral",
};

const roleDisplayMap: Partial<Record<UserRoleScope | "all", Partial<Record<string, ModuleDisplay>>>> = {
  student: {
    "seed-profile": { name: "ORIGO", tagline: "Hồ sơ học tập" },
    "lumen-intelligence": { name: "NOESIS", tagline: "Phân tích năng lực" },
    "atlas-admission": { name: "ATLAS", tagline: "Đại học và tuyển sinh" },
    "orion-strategy": { name: "PRONOIA", tagline: "Phòng thí nghiệm quyết định" },
    "evidentia-passport": { name: "EVIDENTIA", tagline: "Hộ chiếu quyết định" },
    "pulse-monitor": { name: "PRAXIS", tagline: "Hành động và thích ứng" },
    "haven-support": { name: "HAVEN", tagline: "Học bổng và hỗ trợ tài chính" },
  },
};

function getResolvedRole({ variant, role }: { variant?: UserRoleScope | "all"; role?: UserRoleScope | "all" }) {
  return variant || role || "student";
}

function getSortedModules(role: UserRoleScope | "all") {
  return [...getModulesByRole(role)].sort((a, b) => {
    const indexA = moduleOrder.indexOf(a.id);
    const indexB = moduleOrder.indexOf(b.id);
    if (indexA === -1 && indexB === -1) return 0;
    if (indexA === -1) return 1;
    if (indexB === -1) return -1;
    return indexA - indexB;
  });
}

function getModuleDisplay(module: ModuleCluster, role: UserRoleScope | "all"): ModuleDisplay {
  const roleDisplay = roleDisplayMap[role]?.[module.id] || roleDisplayMap.student?.[module.id];
  return {
    name: roleDisplay?.name || module.name,
    tagline: roleDisplay?.tagline || module.tagline || module.subtitle,
  };
}

function getModuleDetail(module: ModuleCluster, role: UserRoleScope | "all"): ModuleDetail {
  const directory = role === "student" && module.key !== "nexus"
    ? studentSubmoduleDirectory[module.key as StudentModuleKey]
    : moduleSubmoduleDirectory[module.key];

  return {
    eyebrow: directory.title,
    title: getModuleDisplay(module, role).name,
    description: directory.description,
    actions: directory.submodules.map((item) => ({
      title: item.title,
      description: item.description,
      href: item.href,
      disabled: !item.href || item.status === "planned",
      group: item.group,
      status: item.status,
    })),
  };
}

function getDefaultSubtitle(role: UserRoleScope | "all") {
  if (role === "admin" || role === "all") return "Các cụm module quản trị để kiểm thử hệ thống, dữ liệu, vai trò và engine.";
  return "Sáu phân hệ dành cho học sinh. Chọn một phân hệ để xem các chức năng nhỏ và mở đúng tác vụ cần dùng.";
}

function statusLabel(status?: SubmoduleStatus) {
  return status === "available" ? "Sẵn sàng" : "";
}

export default function ModuleClusterGrid({ variant, role, title, subtitle }: ModuleClusterGridProps) {
  const resolvedRole = getResolvedRole({ variant, role });
  const modules = useMemo(() => getSortedModules(resolvedRole), [resolvedRole]);
  const [activeId, setActiveId] = useState(modules[0]?.id || "");
  const [showAllSubmodules, setShowAllSubmodules] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (!modules.some((module) => module.id === activeId)) setActiveId(modules[0]?.id || "");
  }, [modules, activeId]);

  useEffect(() => {
    setSearchTerm("");
    setShowAllSubmodules(false);
  }, [activeId]);

  const activeModule = modules.find((module) => module.id === activeId) || modules[0];
  if (!activeModule) return null;

  const activeDisplay = getModuleDisplay(activeModule, resolvedRole);
  const activeDetail = getModuleDetail(activeModule, resolvedRole);
  const query = searchTerm.trim().toLocaleLowerCase("vi-VN");
  const filteredActions = activeDetail.actions.filter((action) =>
    !query || [action.title, action.description, action.group || ""].join(" ").toLocaleLowerCase("vi-VN").includes(query),
  );
  const visibleActions = showAllSubmodules ? filteredActions : filteredActions.slice(0, 3);
  const totalStudentFunctions = modules.reduce((total, item) => {
    if (item.key === "nexus") return total;
    return total + studentSubmoduleDirectory[item.key as StudentModuleKey].submodules.length;
  }, 0);

  return (
    <section className="module-path-section module-path-v7">
      <div className="module-path-head">
        <div>
          <span>COGNITIVE PATH · STUDENT WORKSPACE</span>
          <h2>{title || "Các phân hệ của bạn"}</h2>
          <p>{subtitle || getDefaultSubtitle(resolvedRole)}</p>
        </div>
        <strong>{resolvedRole === "student" ? `${modules.length} phân hệ · ${totalStudentFunctions} chức năng` : `${modules.length} phân hệ`}</strong>
      </div>

      <div className="module-path-layout">
        <nav className="module-path-list" aria-label="Chọn phân hệ">
          {modules.map((module) => {
            const isActive = module.id === activeModule.id;
            const display = getModuleDisplay(module, resolvedRole);
            const directory = resolvedRole === "student" && module.key !== "nexus"
              ? studentSubmoduleDirectory[module.key as StudentModuleKey]
              : moduleSubmoduleDirectory[module.key];
            return (
              <button
                key={module.id}
                type="button"
                className={`module-path-tab ${isActive ? "active" : ""}`}
                data-module={module.key}
                onClick={() => setActiveId(module.id)}
                aria-pressed={isActive}
              >
                <span className="module-path-tab-icon"><img src={module.icon} alt="" aria-hidden="true" decoding="async" /></span>
                <span className="module-path-tab-copy">
                  <strong>{display.name}</strong>
                  <em>{display.tagline}</em>
                </span>
                <span className="module-path-tab-count">{directory.submodules.length}</span>
              </button>
            );
          })}
        </nav>

        <article className="module-path-detail" data-module={activeModule.key}>
          <div className="module-path-detail-hero">
            <div className="module-path-detail-icon"><img src={activeModule.icon} alt="" aria-hidden="true" decoding="async" /></div>
            <div>
              <Badge className="module-path-detail-eyebrow" variant={moduleBadgeVariants[activeModule.key] ?? "neutral"} label={activeDetail.eyebrow} />
              <h3>{activeDetail.title}</h3>
              <p>{activeDetail.description}</p>
            </div>
          </div>

          <div className="module-path-action-tools">
            <label htmlFor="module-action-search">Tìm chức năng trong phân hệ</label>
            <input
              id="module-action-search"
              type="search"
              value={searchTerm}
              onChange={(event) => { setSearchTerm(event.target.value); setShowAllSubmodules(true); }}
              placeholder="Ví dụ: bảng điểm, học bổng, lộ trình..."
            />
            <span aria-live="polite">{filteredActions.length} chức năng phù hợp</span>
          </div>

          <div className="module-path-actions">
            {visibleActions.length > 0 ? visibleActions.map((action) => (
              <Card className="module-path-action" key={action.title} role="article" padding={3} variant="transparent" elevation="none">
                <div className="module-path-action-copy">
                  <div className="module-path-action-meta">
                    {action.group && <span>{action.group}</span>}
                    {action.status === "available" && <span className="module-path-status is-available">{statusLabel(action.status)}</span>}
                    {action.status === "partial" && <Badge className="module-path-status-badge" variant="yellow" label="Đang hoàn thiện" />}
                    {action.status === "planned" && <Badge className="module-path-status-badge" variant="neutral" label="Sắp triển khai" />}
                  </div>
                  <strong>{action.title}</strong>
                  <p>{action.description}</p>
                </div>
                {action.href && !action.disabled ? (
                  <Link className="module-path-action-open" href={action.href} isStandalone type="inherit" color="inherit">Mở chức năng <span aria-hidden="true">↗</span></Link>
                ) : (
                  <span className="module-path-action-disabled" aria-label={`${action.title}: chưa triển khai`}>Chưa khả dụng</span>
                )}
              </Card>
            )) : (
              <div className="module-path-empty" role="status">
                <strong>Chưa tìm thấy chức năng phù hợp</strong>
                <p>Thử từ khóa ngắn hơn hoặc xóa nội dung tìm kiếm.</p>
                <Button className="module-path-empty-clear" label="Xóa tìm kiếm" variant="secondary" size="sm" onClick={() => setSearchTerm("")} />
              </div>
            )}
            {filteredActions.length > 3 && !query && (
              <Button className="module-path-more" label={showAllSubmodules ? "Thu gọn danh sách" : `Xem thêm ${filteredActions.length - 3} chức năng`} variant="secondary" size="sm" aria-expanded={showAllSubmodules} onClick={() => setShowAllSubmodules((value) => !value)} />
            )}
          </div>
        </article>
      </div>
      <p className="module-path-footnote">Các chức năng được mở theo quyền tài khoản. Nhãn trạng thái mô tả mức triển khai giao diện, không thay thế kiểm thử hoặc xác minh dữ liệu.</p>
    </section>
  );
}
