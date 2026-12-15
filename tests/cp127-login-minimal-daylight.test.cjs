const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const login=read("src/page/auth/LoginPage.tsx");
const css=read("src/styles/74-cla-login-reference-background.css");
const baseCss=read("src/styles/68-cla-login-minimal-daylight.css");
const ribbonCss=read("src/styles/78-cla-login-color-ribbons.css");

test("CP127: approved login composition has one hero, one sign-in card and the reserved message space",()=>{
 assert.equal((login.match(/<h1\b/g)||[]).length,1);
 assert.equal((login.match(/<h2\b/g)||[]).length,2);
 assert.equal((login.match(/className="login-card"/g)||[]).length,1);
 assert.match(login,/className="cla-login-purpose-title"/);
 for(const phrase of ["cla-login-hero-panel","cla-login-right-column","cla-login-message-slot","Hiểu rõ hôm nay,","kiến tạo","ngày mai.","Đăng nhập","ĐĂNG NHẬP HỆ THỐNG","Tiếp tục hành trình của bạn."])assert.ok(login.includes(phrase),phrase);
});

test("CP127: journey and decorative elements are native SVG, not a baked-in image",()=>{
 for(const phrase of ["cla-login-journey-track","cla-login-journey-compass","cla-login-color-ribbons","cla-ribbon-layer","Hồ sơ","Phân tích","Dự báo","Định hướng"])assert.ok(login.includes(phrase),phrase);
 assert.doesNotMatch(login,/cla-login-student-preview|login-background\.webp/);
 assert.doesNotMatch(css,/background(?:-image)?\s*:[^;]*url\(/i);
 assert.match(css,/cla-login-journey-track-line/);
 assert.match(ribbonCss,/\.cla-login-color-ribbons/);
 assert.match(ribbonCss,/claRibbonLightTravel/);
});

test("CP127: header uses the official CLA mark and original wordmark",()=>{
 assert.match(login,/import claLogo from "\.\.\/\.\.\/assets\/logo cla\.png";/);
 assert.match(login,/<img src=\{claLogo\} alt="" aria-hidden="true" className="cla-login-brand__mark" \/>/);
 assert.match(login,/<span className="cla-login-brand__wordmark" aria-hidden="true">/);
 assert.match(login,/<span>COGNITIVE<\/span>/);
 assert.match(login,/<strong>LEARN<\/strong>/);
 assert.doesNotMatch(login,/appLogo/);
 assert.match(css,/\.cla-login-brand__mark/);
 assert.match(css,/\.cla-login-brand__wordmark strong/);
});

test("CP127: desktop proportions give the login card sufficient width and keep the hero fluid",()=>{
 assert.match(css,/grid-template-columns: minmax\(0, 1\.12fr\) minmax\(460px, \.88fr\)/);
 assert.match(css,/width: min\(100%, 570px\)/);
 assert.match(css,/height: auto !important/);
 assert.match(css,/min-height: min\(700px, calc\(100svh - 88px\)\)/);
 assert.match(css,/padding: clamp\(24px, 3\.8vh, 44px\) clamp\(28px, 5\.2vw, 92px\)/);
});

test("CP127: responsive layout preserves hierarchy on tablet and mobile",()=>{
 assert.match(css,/@media \(max-width: 1180px\)/);
 assert.match(css,/@media \(max-width: 760px\)/);
 assert.match(css,/@media \(max-width: 520px\)/);
 assert.match(css,/prefers-reduced-motion/);
 assert.match(ribbonCss,/prefers-reduced-motion/);
 assert.match(css,/overflow-x: clip/);
});

test("CP127: two-eye password control remains accessible",()=>{
 assert.match(login,/cla-password-eyes is-visible/);
 assert.match(login,/aria-label=\{passwordVisible \? "Ẩn mật khẩu" : "Hiện mật khẩu"\}/);
 assert.match(baseCss,/\.cla-password-eyes\.is-visible \.cla-password-eyes__pupil/);
});

test("CP152: product purpose sits above the login card and the four-step journey moves into the lower-left area",()=>{
 const rightColumn=login.indexOf('<div className="cla-login-right-column">');
 const purpose=login.indexOf('className="cla-login-purpose"');
 const authCard=login.indexOf('<section className="auth-side cla-login-auth"');
 const hero=login.indexOf('<div className="cla-login-hero-content">');
 assert.ok(rightColumn>=0 && purpose>rightColumn && authCard>purpose);
 assert.ok(hero>=0 && purpose>hero);
 assert.match(read("src/styles/82-cla-login-purpose-and-card-scale.css"),/\.cla-login-right-column\s*\{[\s\S]*?flex-direction:\s*column/);
 assert.match(read("src/styles/82-cla-login-purpose-and-card-scale.css"),/\.cla-login-journey\s*\{\s*top:\s*450px/);
 assert.match(read("src/styles/82-cla-login-purpose-and-card-scale.css"),/@media \(max-width: 760px\)/);
});
