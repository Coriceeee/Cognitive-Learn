const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");

test("CP132 student header shows the four intended links in the requested order", () => {
  const header = read("src/page/seed/components/StudentHeader.tsx");
  const nav = header.split('<nav className="cla-student-header-nav"')[1]?.split("</nav>")[0] ?? "";
  const links = [...nav.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)]
    .map(match => ({ href: match[1], label: match[2] }));
  assert.deepEqual(links, [
    { href: "/student", label: "Tổng quan" },
    { href: "/student/profile", label: "Hồ sơ của tôi" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
  ]);
  assert.doesNotMatch(nav, /Hành trình/);
});

test("About and Contact routes still resolve and footer links remain available", () => {
  const app = read("src/App.tsx");
  const footer = read("src/components/common/AppFooter.tsx");
  assert.ok(app.includes('path === "/about"'));
  assert.ok(app.includes('path === "/contact"'));
  assert.ok(footer.includes("/about"));
  assert.ok(footer.includes("/contact"));
});

test("header keeps student and notification controls while UserMenu stays compact", () => {
  const header = read("src/page/seed/components/StudentHeader.tsx");
  const menu = read("src/components/common/UserMenu.tsx");
  assert.match(header, /<UserMenu compact\/>/);
  assert.match(menu, /<NotificationBell \/>/);
  assert.match(menu, /aria-label=\{open \? "Đóng menu tài khoản" : "Mở menu tài khoản"\}/);
});

test("restored links wrap instead of being clipped on smaller screens", () => {
  const css = read("src/styles/70-cla-visual-hierarchy.css");
  assert.match(css, /\.cla-student-header-nav \{[\s\S]*?display: flex/);
  assert.match(css, /flex-wrap: wrap/);
  assert.match(css, /@media \(max-width: 760px\)/);
  assert.match(css, /@media \(max-width: 520px\)/);
  assert.match(css, /white-space: nowrap/);
});
