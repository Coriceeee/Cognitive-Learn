const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const login=read("src/page/auth/LoginPage.tsx");
const entry=read("src/styles.css");
const css=read("src/styles/68-cla-login-minimal-daylight.css");
const art=read("src/assets/cla-login-learning-orb.svg");

test("CP126: first screen uses concise student-first copy",()=>{
 assert.match(login,/Hiểu mình\.\s*<strong>Chọn đúng\.<\/strong>/);
 assert.match(login,/Khám phá năng lực, ngành học và kế hoạch học tập\./);
 for(const label of ["Hồ sơ học tập","Phân tích năng lực","Kế hoạch"])assert.ok(login.includes(label),label);
 assert.doesNotMatch(login,/Đừng chọn ngành bằng cảm tính|Bạn cần chuẩn bị|Chưa cần quyết định ngay|ONE CONNECTED JOURNEY/);
});
test("CP126: hero uses one abstract learning object, never people or module-card grids",()=>{
 assert.match(login,/cla-login-learning-orb/);
 assert.match(login,/cla-login-learning-orb\.svg/);
 assert.doesNotMatch(login,/cla-login-students|cla-login-student-illustration|cla-login-module-strip|cla-login-role-note/);
 assert.match(art,/graduation cap/);
 assert.match(art,/floating book tile/);
 assert.match(art,/chart tile/);
 assert.match(art,/target tile/);
 assert.doesNotMatch(art,/Student|person|human/);
});
test("CP126: login is light-only, responsive and keyboard accessible",()=>{
 assert.ok(entry.includes("68-cla-login-minimal-daylight.css"));
 for(const selector of ["cla-login-minimal","cla-login-hero-minimal","cla-login-feature-pills","cla-login-learning-orb","focus-visible","prefers-reduced-motion","max-width:1080px","max-width:760px","max-width:520px"])assert.ok(css.includes(selector),selector);
 assert.match(css,/linear-gradient\(135deg,#f9fcff/);
 assert.doesNotMatch(css,/#07132f|#101c46|#1b2051/);
 assert.match(login,/Vai trò được xác minh tự động/);
});
test("CP126: Firebase authentication and Firestore role checks remain",()=>{
 for(const piece of ["signInWithEmailAndPassword","createUserWithEmailAndPassword","signInWithPopup","sendPasswordResetEmail","handleLogin","handleRegister","handleGoogleLogin","handlePasswordReset","handleResumeVerification","getDocFromServer","checkAccountDocument",'const role: UserRole = "student"','role === "admin" ? "/admin"'])assert.ok(login.includes(piece),piece);
 assert.doesNotMatch(login,/setRole|role-tabs/);
});
