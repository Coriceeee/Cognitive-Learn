const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const login=read("src/page/auth/LoginPage.tsx");
const entry=read("src/styles.css");
const styles=read("src/styles/68-cla-login-minimal-daylight.css");

test("CP77: login carries the CLA message with concise student-first copy",()=>{
 assert.match(login,/Hiểu mình\.\s*<strong>Chọn đúng\.<\/strong>/);
 assert.match(login,/Ở Cognitive Learn AI, hành trình bắt đầu khi bạn hiểu rõ chính mình\./);
 assert.doesNotMatch(login,/Đừng chọn ngành bằng cảm tính|cla-login-feature-pills|ONE CONNECTED JOURNEY/);
});
test("CP77: hero uses one central brain hologram without people or floating feature cards",()=>{
 assert.match(login,/cla-login-brain-hologram/);
 assert.match(login,/cla-login-brain-hologram\.svg/);
 assert.doesNotMatch(login,/cla-login-student-illustration|cla-login-first-journey__steps|cla-login-module-strip|cla-login-feature-pills/);
});
test("CP77: preserves all auth paths and Firestore authorization",()=>{
 for(const piece of ['className="auth-side cla-login-auth"','className="login-card"',"handleLogin","handleRegister","handleGoogleLogin","handlePasswordReset","handleResumeVerification","signInWithEmailAndPassword","signInWithPopup","sendPasswordResetEmail","getDocFromServer"])assert.ok(login.includes(piece),piece);
});
test("CP77: password visibility uses an accessible sideways-looking eye",()=>{
 assert.match(login,/cla-password-eye is-visible/);
 assert.match(login,/aria-label=\{passwordVisible \? "Ẩn mật khẩu" : "Hiện mật khẩu"\}/);
 assert.match(styles,/cla-password-eye\.is-visible \.cla-password-eye__pupil/);
 assert.match(styles,/prefers-reduced-motion/);
});
test("CP77: daylight hero remains responsive and keyboard accessible",()=>{
 assert.ok(entry.includes("68-cla-login-minimal-daylight.css"));
 assert.match(styles,/\.cla-login-shell\.cla-login-minimal/);
 assert.match(styles,/\.cla-login-hero-minimal/);
 assert.match(styles,/\.cla-login-brain-hologram/);
 assert.match(styles,/@media\(max-width:1100px\)/);
 assert.match(styles,/@media\(max-width:760px\)/);
 assert.match(styles,/@media\(max-width:520px\)/);
 assert.match(styles,/focus-visible/);
});
