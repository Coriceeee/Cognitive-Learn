const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const login=read("src/page/auth/LoginPage.tsx");
const css=read("src/styles/68-cla-login-minimal-daylight.css");

test("CP127: exact approved login composition has one hero and one sign-in card",()=>{
 assert.equal((login.match(/<h1\b/g)||[]).length,1);
 assert.equal((login.match(/<h2\b/g)||[]).length,1);
 for(const phrase of ["cla-login-hero-panel","cla-login-right-column","cla-login-product-heading","Trợ lý AI tư vấn tuyển sinh &amp; hướng nghiệp","Chào mừng đến với Cognitive Learn","ĐĂNG NHẬP HỆ THỐNG"])assert.ok(login.includes(phrase),phrase);
});
test("CP127: sample student card is complete and explicitly decorative to assistive technology",()=>{
 assert.match(login,/cla-login-student-preview" aria-hidden="true"/);
 for(const phrase of ["Hồ sơ minh họa","Dữ liệu mẫu · không phải kết quả thật","Nguyện vọng minh họa: CNTT","78","64","82","25.6","SCI","MAS","CSL","Kịch bản điểm","Gợi ý minh họa: tăng 2 buổi Toán mỗi tuần và theo dõi thay đổi sau 14 ngày."])assert.ok(login.includes(phrase),phrase);
 assert.match(css,/\.cla-login-student-card/);
 assert.match(css,/\.cla-login-student-avatar/);
 assert.match(css,/\.cla-login-student-metrics/);
 assert.match(css,/\.cla-login-student-recommendation/);
});
test("CP127: header uses the official CLA brain mark and readable wordmark",()=>{
 assert.match(login,/<img src="\/cla-icon-512\.png" alt="" aria-hidden="true" className="cla-login-brand__mark" \/>/);
 assert.match(login,/<span className="cla-login-brand__wordmark" aria-hidden="true">/);
 assert.match(login,/<span>COGNITIVE<\/span>/);
 assert.match(login,/<strong>LEARN<\/strong>/);
 assert.doesNotMatch(login,/logo cla\.png|appLogo/);
 assert.match(css,/\.cla-login-minimal \.cla-login-brand__mark/);
 assert.match(css,/\.cla-login-brand__wordmark strong/);
});
test("CP127: screenshot proportions use the full hero width and a visible brand header",()=>{
 assert.match(css,/minmax\(0,900px\) minmax\(460px,520px\)/);
 assert.match(css,/gap:clamp\(40px,10vw,192px\)/);
 assert.match(css,/width:100%/);
 assert.match(css,/grid-template-rows:minmax\(0,1fr\)/);
 assert.match(css,/padding:32px 36px 48px/);
 assert.match(css,/\.cla-login-minimal \.cla-login-topbar\{[\s\S]*?position:relative/);
 assert.match(css,/\.cla-login-product-heading\{[\s\S]*?width:100%/);
 assert.match(css,/height:700px/);
 assert.match(css,/width:100%[\s\S]*max-width:520px/);
});
test("CP127: responsive layout preserves the hierarchy on tablet and mobile",()=>{
 assert.match(css,/@media\(max-width:1450px\)/);
 assert.match(css,/@media\(max-width:760px\)/);
 assert.match(css,/@media\(max-width:520px\)/);
 assert.match(css,/cla-login-desktop-break\{display:none\}/);
 assert.match(css,/prefers-reduced-motion/);
 assert.match(css,/overflow:hidden/);
});
test("CP127: two-eye password control glances sideways and remains accessible",()=>{
 assert.match(login,/cla-password-eyes is-visible/);
 assert.match(login,/aria-label=\{passwordVisible \? "Ẩn mật khẩu" : "Hiện mật khẩu"\}/);
 assert.match(css,/\.cla-password-eyes\.is-visible \.cla-password-eyes__pupil\{transform:translateX\(2px\)\}/);
});
