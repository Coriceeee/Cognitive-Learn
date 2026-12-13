const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const login=read("src/page/auth/LoginPage.tsx");
const entry=read("src/styles.css");
const styles=read("src/styles/68-cla-login-minimal-daylight.css");

test("CP77: login carries the approved CLA brand message",()=>{
 for(const phrase of ["Hiểu học lực.","Khám phá ngành nghề.","Chọn trường có căn cứ.","Lập chiến lược nguyện vọng.","trợ lý AI tư vấn tuyển sinh và hướng nghiệp"])assert.ok(login.includes(phrase),phrase);
 assert.doesNotMatch(login,/cla-login-feature-pills|ONE CONNECTED JOURNEY/);
});
test("CP77: hero presents the student profile snapshot from the reference",()=>{
 for(const phrase of ["cla-login-student-preview","Hồ sơ minh họa","Dữ liệu mẫu · không phải kết quả thật","Nguyện vọng minh họa: CNTT","78","64","82","25.6","Kịch bản điểm","Gợi ý minh họa: tăng 2 buổi Toán"])assert.ok(login.includes(phrase),phrase);
 assert.match(login,/cla-login-student-preview" aria-hidden="true"/);
 assert.doesNotMatch(login,/cla-login-brain-hologram|brainHologramArt/);
});
test("CP77: preserves all auth paths and Firestore authorization",()=>{
 for(const piece of ['className="auth-side cla-login-auth"','className="login-card"',"handleLogin","handleRegister","handleGoogleLogin","handlePasswordReset","handleResumeVerification","signInWithEmailAndPassword","signInWithPopup","sendPasswordResetEmail","getDocFromServer"])assert.ok(login.includes(piece),piece);
});
test("CP77: password visibility uses a blue two-eye control with an accessible label",()=>{
 assert.match(login,/cla-password-eyes is-visible/);
 assert.match(login,/aria-label=\{passwordVisible \? "Ẩn mật khẩu" : "Hiện mật khẩu"\}/);
 assert.match(styles,/\.cla-password-eyes\.is-visible \.cla-password-eyes__pupil/);
 assert.match(styles,/prefers-reduced-motion/);
});
test("CP77: screenshot layout remains responsive and keyboard accessible",()=>{
 assert.ok(entry.includes("68-cla-login-minimal-daylight.css"));
 for(const selector of [".cla-login-shell.cla-login-minimal",".cla-login-hero-panel",".cla-login-student-card",".cla-login-right-column",".cla-login-product-heading","focus-visible","@media(max-width:1450px)","@media(max-width:760px)","@media(max-width:520px)"])assert.ok(styles.includes(selector),selector);
});
