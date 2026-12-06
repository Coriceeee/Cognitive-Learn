const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const login = read('src/page/auth/LoginPage.tsx');
const entry = read('src/styles.css');
const styles = read('src/styles/67-cla-login-observatory.css');

test('CP77: first-use login heading explains the student journey in plain language', () => {
  assert.match(login, /<h1 id="cla-login-journey-title">Hiểu bản thân\.<br \/><strong>Chọn đúng tương lai\.<\/strong><\/h1>/);
  assert.match(login, /Đừng chọn ngành bằng cảm tính/);
  assert.match(login, /CLA kết nối học bạ, năng lực học tập và thông tin tuyển sinh/);
  assert.doesNotMatch(login, /Mỗi con người là một tiềm năng chưa có giới hạn/);
});

test('CP77: pre-login journey shows four real product stages and preparation guidance', () => {
  for (const copy of [
    'HÀNH TRÌNH HỌC SINH',
    'Tạo hồ sơ học tập',
    'Hiểu năng lực',
    'Khám phá ngành và trường',
    'Lập kế hoạch học tập',
    'Bạn cần chuẩn bị',
    'Chưa cần quyết định ngay',
    'Điểm thiếu không tự thành 0',
  ]) assert.ok(login.includes(copy), copy);
});

test('CP77: preserves login card and every account entry path', () => {
  for (const piece of [
    'className="auth-side cla-login-auth"',
    'className="login-card"',
    'handleLogin',
    'handleRegister',
    'handleGoogleLogin',
    'handlePasswordReset',
    'handleResumeVerification',
    'cla-login-first-journey__steps',
  ]) assert.ok(login.includes(piece), `${piece} must remain`);
  assert.doesNotMatch(login, /profile-showcase-card|showcase-stats|showcase-note/);
});

test('CP77: pre-login journey styles are scoped, responsive and keyboard accessible', () => {
  assert.ok(entry.includes('60-cla-login-first-journey.css'));
  assert.ok(entry.includes('67-cla-login-observatory.css'));
  assert.match(styles, /\.cla-login-hero\.profile-showcase-left/);
  assert.match(styles, /@media \(max-width: 1180px\)/);
  assert.match(styles, /@media \(max-width: 760px\)/);
  assert.match(styles, /@media \(max-width: 520px\)/);
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(styles, /#f8fcff/);
  assert.match(login, /cla-login-student-illustration/);
  assert.match(styles, /focus-visible/);
});
