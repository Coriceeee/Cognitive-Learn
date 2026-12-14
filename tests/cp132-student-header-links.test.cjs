const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");
test("default header retains logo and full account navigation", () => {
  const header = read("src/page/seed/components/StudentHeader.tsx");
  const menu = read("src/components/common/UserMenu.tsx");
  assert.match(header, /cla-default-student-header/);
  assert.match(header, /<UserMenu \/>/);
  assert.doesNotMatch(header, /Hành trình|>About<|>Contact</);
  assert.match(menu, /Giới thiệu/);
  assert.match(menu, /Liên hệ/);
  assert.match(menu, /<NotificationBell \/>/);
});
test("scroll nav is separate and has exactly two named destination links", () => {
  const nav = read("src/components/common/StudentFloatingNav.tsx");
  assert.match(nav, /window\.scrollY > 120/);
  assert.match(nav, /if \(!visible \|\| isPreview\) return null/);
  assert.match(nav, /href="\/student"[^>]*>Tổng quan<\/a>/);
  assert.match(nav, /href="\/student\/profile"[^>]*>Hồ sơ của tôi<\/a>/);
  assert.doesNotMatch(nav, /UserMenu|NotificationBell|Hành trình|About|Contact/);
  assert.match(read("src/App.tsx"), /<StudentFloatingNav href=\{routeSnapshot\.href\} \/>/);
});
test("public routes and footer remain available; Evidentia restores default menu", () => {
  const app = read("src/App.tsx");
  const footer = read("src/components/common/AppFooter.tsx");
  assert.ok(app.includes('path === "/about"'));
  assert.ok(app.includes('path === "/contact"'));
  assert.ok(footer.includes("/about"));
  assert.ok(footer.includes("/contact"));
  assert.match(read("src/page/evidentia/EvidentiaPage.tsx"), /<UserMenu \/>/);
});
test("scroll navigation has fixed positioning and responsive focus styles", () => {
  const css = read("src/styles/70-cla-visual-hierarchy.css");
  assert.match(css, /\.cla-student-scroll-nav \{[\s\S]*?position: fixed/);
  assert.match(css, /\.cla-student-scroll-nav a:focus-visible/);
  assert.match(css, /@media \(max-width: 760px\)/);
  assert.match(css, /@media \(max-width: 520px\)/);
});
