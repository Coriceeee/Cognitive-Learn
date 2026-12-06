const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const login = read("src/page/auth/LoginPage.tsx");
const entry = read("src/styles.css");
const css = read("src/styles/67-cla-login-observatory.css");

test("CP126: premium first-screen communicates the real student journey", () => {
  for (const copy of [
    "Hiểu bản thân.", "Chọn đúng tương lai.", "Đừng chọn ngành bằng cảm tính",
    "Phân tích năng lực từ dữ liệu học tập", "Khám phá ngành và trường có căn cứ",
    "Lập kế hoạch và theo dõi tiến bộ", "Dữ liệu thiếu không tự thành 0",
    "Bạn là người quyết định", "ONE CONNECTED JOURNEY",
  ]) assert.ok(login.includes(copy), copy);
  for (const moduleName of ["ORIGO", "NOESIS", "ATLAS", "PRONOIA", "EVIDENTIA", "PRAXIS"]) {
    assert.ok(login.includes(moduleName), "missing module: " + moduleName);
  }
});

test("CP126: visual login shell is accessible, responsive and scoped", () => {
  assert.ok(entry.includes("67-cla-login-observatory.css"));
  for (const selector of [
    "cla-login-shell", "cla-login-visual-stage", "cla-login-neural-core",
    "cla-login-module-strip", "cla-login-role-note", "focus-visible",
    "prefers-reduced-motion", "max-width: 1180px", "max-width: 760px", "max-width: 520px",
  ]) assert.ok(css.includes(selector), "missing visual/accessibility rule: " + selector);
  assert.match(css, /app-root:has\(\.cla-login-shell\).*app-footer/);
});

test("CP126: authentication actions and Firestore-derived role verification remain present", () => {
  for (const piece of [
    "signInWithEmailAndPassword", "createUserWithEmailAndPassword", "signInWithPopup",
    "sendPasswordResetEmail", "handleLogin", "handleRegister", "handleGoogleLogin",
    "handlePasswordReset", "handleResumeVerification", "getDocFromServer",
    "checkAccountDocument", 'const role: UserRole = "student"',
    'role === "admin" ? "/admin"',
  ]) assert.ok(login.includes(piece), "authentication contract missing: " + piece);
  assert.match(login, /Hệ thống xác định vai trò từ hồ sơ Firestore/);
  assert.doesNotMatch(login, /setRole|role-tabs/);
});

test("CP126: six module strip is descriptive, not a fake role selector or synthetic metric panel", () => {
  assert.match(login, /aria-label="Sáu phân hệ Cognitive Learn AI"/);
  assert.match(login, /Quản trị viên sử dụng tài khoản đã được cấp quyền/);
  assert.doesNotMatch(login, /99%|25\.6|Nguyễn Minh Anh|Ghi nhớ đăng nhập/);
});
