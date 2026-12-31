const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { resolveFocusedPath } = require("../src/lib/focusedModuleRoute.ts");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const admin = read("src/page/nexus/AdminPage.tsx");
const app = read("src/App.tsx");
const access = read("src/components/common/AccessGate.tsx");
const directory = read("src/data/moduleSubmodules.ts");

function isAppRoute(pathname) {
  const exact = new Set([
    "/", "/admin", "/admin/diagnostics", "/admin/audit",
    "/student", "/student/companion", "/student/consent", "/student/profile",
    "/student/transcript", "/student/modules", "/student/storage", "/student/guide", "/student/exams",
    "/origo", "/origo/profile", "/origo/transcript", "/origo/data",
    "/evidentia",
    "/atlas", "/atlas/scholarships", "/atlas/vietnam", "/atlas/joint",
    "/atlas/recommendations", "/atlas/sources", "/atlas/subjects", "/atlas/compare", "/atlas/library",
    "/atlas/study-abroad",
    "/orion", "/orion/inputs", "/orion/scenarios", "/orion/roadmap",
    "/pulse", "/pulse/progress", "/pulse/reports", "/pulse/actions", "/pulse/inputs", "/pulse/checkin", "/pulse/audit",
    "/haven", "/haven/scholarships", "/haven/finance", "/haven/plan",
  ]);
  return exact.has(pathname)
    || ["/noesis/", "/pronoia/", "/praxis/", "/atlas/study-abroad/"].some(prefix => pathname.startsWith(prefix))
    || ["/noesis", "/pronoia", "/praxis"].includes(pathname);
}

function sourceForPath(pathname) {
  if (pathname === "/admin") {
    // The audit anchor lives in a mounted child, not directly in AdminPage.
    assert.ok(admin.includes('const KnowledgeBaseAuditPanel = lazy(() => import("./KnowledgeBaseAuditPanel"))'));
    assert.ok(admin.includes('activeCluster.key === "atlas" && ('));
    assert.ok(admin.includes('<KnowledgeBaseAuditPanel />'));
    return admin + read("src/page/nexus/KnowledgeBaseAuditPanel.tsx");
  }
  if (pathname.startsWith("/origo/") || pathname === "/origo" || pathname.startsWith("/student/") || pathname === "/student") {
    return read("src/page/seed/StudentPage.tsx") + read("src/page/seed/StudentProfilePage.tsx");
  }
  if (pathname.startsWith("/noesis/") || pathname === "/noesis") return read("src/page/lumen/LumenPage.tsx");
  if (pathname.startsWith("/atlas")) return read("src/page/atlas/AtlasPage.tsx");
  if (pathname.startsWith("/pronoia") || pathname.startsWith("/orion")) return read("src/page/orion/OrionPage.tsx");
  if (pathname === "/evidentia") return read("src/page/evidentia/EvidentiaPage.tsx");
  if (pathname.startsWith("/praxis") || pathname.startsWith("/pulse")) return read("src/page/pulse/PulsePage.tsx");
  if (pathname.startsWith("/haven")) return read("src/page/haven/HavenPage.tsx");
  if (pathname.startsWith("/admin/")) return read("src/page/nexus/AdminDiagnosticsPage.tsx");
  return "";
}

test("CP22-P2-01 Admin Console exposes every module workspace link without hiding the launchpad", () => {
  assert.match(admin, /import \{ moduleSubmoduleDirectory \} from "\.\.\/\.\.\/data\/moduleSubmodules"/);
  assert.match(admin, /const activeWorkspace = moduleSubmoduleDirectory\[activeCluster\.key\]/);
  const block = admin.match(/<section className="nexus-module-launchpad"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.ok(block, "missing module launchpad");
  assert.match(block, /activeWorkspace\.submodules\.map/);
  assert.match(block, /data-nexus-workspace-link=\{submodule\.id\}/);
  assert.match(block, /href=\{submodule\.href\}/);
  assert.match(block, /activeCluster\.href/);
  assert.match(block, /Chưa có đường dẫn/);
  assert.match(block, /không phải kết quả kiểm thử hay nghiệm thu chức năng/);
  assert.doesNotMatch(block, /<details|<summary/);
});

test("CP22-P2-02 every Admin and Student module directory link resolves to a real App route or declared anchor", () => {
  const hrefs = [...directory.matchAll(/href:\s*"([^"]+)"/g)].map(match => match[1]);
  assert.ok(hrefs.length >= 50, `expected both role directories, found ${hrefs.length} links`);
  for (const href of hrefs) {
    const url = new URL(href, "https://cla.test");
    const canonical = resolveFocusedPath(url.pathname, url.hash);
    const resolved = new URL(canonical, "https://cla.test");
    assert.equal(resolved.origin, "https://cla.test", `unsafe route: ${href}`);
    assert.ok(isAppRoute(resolved.pathname), `${href} resolves to unsupported route ${resolved.pathname}`);
    const targetHash = resolved.hash || (canonical === url.pathname ? url.hash : "");
    if (targetHash) {
      const source = sourceForPath(resolved.pathname);
      const id = targetHash.slice(1);
      assert.ok(source.includes(`id="${id}"`) || source.includes(`id={${id}}`), `${href} has no target anchor #${id}`);
      const anchorIndex = source.indexOf(`id="${id}"`);
      const detailsOpen = source.lastIndexOf("<details", anchorIndex);
      const detailsClose = source.lastIndexOf("</details>", anchorIndex);
      assert.ok(detailsOpen < 0 || detailsClose > detailsOpen, `${href} targets an anchor hidden in a collapsed disclosure`);
    }
  }
});

test("CP22-P2-03 Admin module workspaces remain behind server-verified Admin access", () => {
  assert.match(app, /<AccessGate path=\{path\}>/);
  assert.match(access, /if \(role === "admin"\) return true/);
  assert.match(access, /getDocFromServer\(doc\(db, "users", user\.uid\)\)/);
});
