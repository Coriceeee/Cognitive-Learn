const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const login=read("src/page/auth/LoginPage.tsx");
const entry=read("src/styles.css");
const styles=read("src/styles/68-cla-login-minimal-daylight.css");

test("CP77: first-use login communicates value with concise copy",()=>{
 assert.match(login,/Hiểu mình\.\s*<strong>Chọn đúng\.<\/strong>/);
 assert.match(login,/Khám phá năng lực, ngành học và kế hoạch học tập\./);
 assert.doesNotMatch(login,/Đừng chọn ngành bằng cảm tính|CLA kết nối học bạ, năng lực học tập và thông tin tuyển sinh/);
});
test("CP77: hero uses one non-human illustration and three short cues",()=>{
 for(const piece of ["cla-login-learning-orb","Hồ sơ học tập","Phân tích năng lực","Kế hoạch","cla-login-learning-orb.svg"])assert.ok(login.includes(piece),piece);
 assert.doesNotMatch(login,/cla-login-student-illustration|cla-login-first-journey__steps|cla-login-module-strip/);
});
test("CP77: preserves all auth paths and Firestore authorization",()=>{
 for(const piece of ['className="auth-side cla-login-auth"','className="login-card"',"handleLogin","handleRegister","handleGoogleLogin","handlePasswordReset","handleResumeVerification","signInWithEmailAndPassword","signInWithPopup","sendPasswordResetEmail","getDocFromServer"])assert.ok(login.includes(piece),piece);
});
test("CP77: minimal daylight CSS is responsive and accessible",()=>{
 assert.ok(entry.includes("68-cla-login-minimal-daylight.css"));
 assert.match(styles,/\.cla-login-shell\.cla-login-minimal/);
 assert.match(styles,/\.cla-login-hero-minimal/);
 assert.match(styles,/@media\(max-width:1080px\)/);
 assert.match(styles,/@media\(max-width:760px\)/);
 assert.match(styles,/@media\(max-width:520px\)/);
 assert.match(styles,/prefers-reduced-motion/);
 assert.match(styles,/focus-visible/);
});
