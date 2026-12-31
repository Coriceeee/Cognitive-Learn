const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const login=read("src/page/auth/LoginPage.tsx");
const entry=read("src/styles.css");
const css=read("src/styles/74-cla-login-reference-background.css");
const baseCss=read("src/styles/68-cla-login-minimal-daylight.css");
const eyeCss=read("src/styles/95-cla-login-copy-cleanup.css");
const ribbonCss=read("src/styles/78-cla-login-color-ribbons.css");

test("CP126: first screen uses the approved Cognitive Learn slogan and original identity",()=>{
 for(const phrase of ["Hiểu rõ hôm nay,","kiến tạo","ngày mai.","COGNITIVE","LEARN","Cognitive Learn AI","cla-login-message-slot"])assert.ok(login.includes(phrase),phrase);
 assert.doesNotMatch(login,/Hiểu học lực\.|cla-login-student-preview/);
});

test("CP126: journey rail and compass are fully code-drawn",()=>{
 for(const phrase of ["Hồ sơ","Phân tích","Dự báo","Định hướng","cla-login-journey-track","cla-login-journey-compass","cla-login-color-ribbons","cla-ribbon-layer"])assert.ok(login.includes(phrase),phrase);
 assert.doesNotMatch(css,/background(?:-image)?\s*:[^;]*url\(/i);
 assert.doesNotMatch(css,/login-background\.webp/);
 assert.match(css,/linear-gradient/);
 assert.match(css,/font-family:\s*"Times New Roman", Georgia, serif/);
 assert.match(css,/letter-spacing:\s*-\.025em/);
 assert.match(ribbonCss,/claRibbonLightTravel/);
 assert.match(ribbonCss,/prefers-reduced-motion/);
});

test("CP126: login card retains email, password, recovery, Google and registration",()=>{
 for(const phrase of ["Đăng nhập","Tiếp tục hành trình của bạn.","Email","Mật khẩu","Quên mật khẩu?","Đăng nhập bằng Google","Đăng ký ngay"])assert.ok(login.includes(phrase),phrase);
  assert.doesNotMatch(login,/Tài khoản học sinh được tạo tự động|cla-login-account-note|ĐĂNG NHẬP HỆ THỐNG|Đăng nhập bằng tài khoản Cognitive Learn đã được cấp\.|cla-login-intro/);
 assert.match(login,/cla-password-eyes is-visible/);
 assert.match(login,/aria-label=\{passwordVisible \? "Ẩn mật khẩu" : "Hiện mật khẩu"\}/);
 assert.match(eyeCss,/\.cla-password-eyes__slash/);
 assert.ok(read("src/styles/login-polish.css").includes("95-cla-login-copy-cleanup.css"));
 assert.ok(login.includes('import "../../styles/login-polish.css";'));
 assert.ok(!entry.includes('@import "./styles/95-cla-login-copy-cleanup.css";'));
 assert.match(css,/focus-visible/);
 assert.match(css,/prefers-reduced-motion/);
});

test("CP126: native login layout remains daylight, responsive and image-independent",()=>{
 assert.ok(entry.includes("74-cla-login-reference-background.css"));
 assert.ok(entry.includes("78-cla-login-color-ribbons.css"));
 for(const selector of ["cla-login-minimal","cla-login-hero-panel","cla-login-journey","cla-login-right-column","cla-login-message-accent","max-width: 1180px","max-width: 760px","max-width: 520px"])assert.ok(css.includes(selector),selector);
 assert.match(css,/radial-gradient/);
 assert.match(css,/linear-gradient/);
 assert.doesNotMatch(css,/url\(\s*(?!#)/i); // Internal SVG fragment references are allowed; external image URLs are not.
});

test("CP126: Firebase authentication and Firestore role checks remain unchanged",()=>{
 for(const piece of ["signInWithEmailAndPassword","createUserWithEmailAndPassword","signInWithPopup","sendPasswordResetEmail","handleLogin","handleRegister","handleGoogleLogin","handlePasswordReset","handleResumeVerification","getDocFromServer","checkAccountDocument",'const role: UserRole = "student"','role === "admin" ? "/admin"'])assert.ok(login.includes(piece),piece);
 assert.doesNotMatch(login,/setRole|role-tabs/);
});