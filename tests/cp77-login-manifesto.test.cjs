const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const login=read("src/page/auth/LoginPage.tsx");
const entry=read("src/styles.css");
const baseStyles=read("src/styles/68-cla-login-minimal-daylight.css");
const nativeStyles=read("src/styles/74-cla-login-reference-background.css");
const ribbonStyles=read("src/styles/78-cla-login-color-ribbons.css");

test("CP77: login uses the newly approved Cognitive Learn statement and leaves message copy space",()=>{
 for(const phrase of ["Hiểu rõ hôm nay,","kiến tạo","ngày mai.","cla-login-message-slot","cla-login-message-accent","COGNITIVE","LEARN"])assert.ok(login.includes(phrase),phrase);
 const slot=login.indexOf('<div className="cla-login-message-slot">');
 const accent=login.indexOf('<span className="cla-login-message-accent" aria-hidden="true" />',slot);
 const copy=login.indexOf('<p className="cla-login-message-copy">',accent);
 const end=login.indexOf('</div>',copy);
 assert.ok(slot>=0 && accent>slot && copy>accent && end>copy,"message copy must follow the accent within its reserved slot");
 assert.ok(login.includes("Bạn có thể chưa biết mình sẽ đi đâu,"));
 assert.ok(login.includes("tin vào chính mình."));
 assert.doesNotMatch(login,/cla-login-student-preview|Hiểu học lực\./);
});

test("CP77: journey is drawn with native SVG and CSS rather than a raster background",()=>{
 for(const phrase of ["cla-login-journey","step-profile","Hồ sơ","Phân tích","Dự báo","Định hướng","cla-login-journey-compass","cla-login-color-ribbons","cla-ribbon-layer"])assert.ok(login.includes(phrase),phrase);
 assert.doesNotMatch(nativeStyles,/background(?:-image)?\s*:[^;]*url\(/i);
 assert.doesNotMatch(nativeStyles,/login-background\.webp/);
 assert.match(nativeStyles,/linear-gradient/);
 assert.match(ribbonStyles,/\.cla-login-color-ribbons/);
 assert.match(ribbonStyles,/claRibbonLightTravel/);
});

test("CP77: preserves all auth paths and Firestore authorization",()=>{
 for(const piece of ['className="auth-side cla-login-auth"','className="login-card"',"handleLogin","handleRegister","handleGoogleLogin","handlePasswordReset","handleResumeVerification","signInWithEmailAndPassword","signInWithPopup","sendPasswordResetEmail","getDocFromServer","checkAccountDocument"])assert.ok(login.includes(piece),piece);
});

test("CP77: password visibility keeps the accessible two-eye control",()=>{
 assert.match(login,/cla-password-eyes is-visible/);
 assert.match(login,/aria-label=\{passwordVisible \? "Ẩn mật khẩu" : "Hiện mật khẩu"\}/);
 assert.match(baseStyles,/\.cla-password-eyes\.is-visible \.cla-password-eyes__pupil/);
 assert.match(nativeStyles,/prefers-reduced-motion/);
});

test("CP77: native login composition is responsive and keyboard accessible",()=>{
 assert.ok(entry.includes("74-cla-login-reference-background.css"));
 assert.ok(entry.includes("78-cla-login-color-ribbons.css"));
 for(const selector of [".cla-login-shell.cla-login-minimal.cla-login-reference",".cla-login-hero-panel",".cla-login-journey",".cla-login-right-column",".cla-login-message-accent","focus-visible","@media (max-width: 1180px)","@media (max-width: 760px)","@media (max-width: 520px)"])assert.ok(nativeStyles.includes(selector),selector);
});