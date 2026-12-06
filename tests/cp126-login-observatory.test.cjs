const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const login=read("src/page/auth/LoginPage.tsx");
const entry=read("src/styles.css");
const css=read("src/styles/68-cla-login-minimal-daylight.css");
const art=read("src/assets/cla-login-brain-hologram.svg");

test("CP126: first screen restores the concise CLA brand message",()=>{
 assert.match(login,/Hiểu mình\.\s*<strong>Chọn đúng\.<\/strong>/);
 assert.match(login,/Ở Cognitive Learn AI, hành trình bắt đầu khi bạn hiểu rõ chính mình\./);
 assert.doesNotMatch(login,/cla-login-feature-pills|Hồ sơ học tập|Phân tích năng lực/);
});
test("CP126: one central holographic brain replaces the graduation orb",()=>{
 assert.match(login,/cla-login-brain-hologram/);
 assert.match(login,/cla-login-brain-hologram\.svg/);
 assert.doesNotMatch(login,/cla-login-students|cla-login-student-illustration|cla-login-feature-pills|cla-login-learning-orb/);
 assert.match(art,/Holographic brain silhouette/);
 assert.match(art,/neural pathways/);
 assert.match(art,/hemispheres/);
 assert.doesNotMatch(art,/graduation cap|floating book tile|Student|person|human/);
});
test("CP126: daylight layout, responsive behavior and password glance control remain accessible",()=>{
 assert.ok(entry.includes("68-cla-login-minimal-daylight.css"));
 for(const selector of ["cla-login-minimal","cla-login-hero-minimal","cla-login-brain-hologram","cla-password-eye","focus-visible","prefers-reduced-motion","max-width:1100px","max-width:760px","max-width:520px"])assert.ok(css.includes(selector),selector);
 assert.match(css,/linear-gradient\(135deg,#fbfdff/);
 assert.doesNotMatch(css,/#07132f|#101c46|#1b2051/);
 assert.match(login,/Vai trò được xác minh tự động/);
 assert.match(login,/cla-password-eye is-visible/);
 assert.match(login,/Ẩn mật khẩu/);
 assert.match(login,/Hiện mật khẩu/);
});
test("CP126: Firebase authentication and Firestore role checks remain",()=>{
 for(const piece of ["signInWithEmailAndPassword","createUserWithEmailAndPassword","signInWithPopup","sendPasswordResetEmail","handleLogin","handleRegister","handleGoogleLogin","handlePasswordReset","handleResumeVerification","getDocFromServer","checkAccountDocument",'const role: UserRole = "student"','role === "admin" ? "/admin"'])assert.ok(login.includes(piece),piece);
 assert.doesNotMatch(login,/setRole|role-tabs/);
});
