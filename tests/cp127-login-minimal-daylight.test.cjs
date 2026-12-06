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
 for(const phrase of ["cla-login-hero-panel","cla-login-right-column","cla-login-product-heading","Nền tảng AI nhận thức tối ưu học tập và tuyển sinh","Chào mừng đến với Cognitive Learn","ĐĂNG NHẬP HỆ THỐNG"])assert.ok(login.includes(phrase),phrase);
});
test("CP127: sample student card is complete and explicitly decorative to assistive technology",()=>{
 assert.match(login,/cla-login-student-preview" aria-hidden="true"/);
 for(const phrase of ["Nguyễn Minh Anh","Cognitive Learner","Mục tiêu: CNTT","78","64","82","25.6","SCI","MAS","CSL","Điểm dự báo","Khuyến nghị: tăng 2 buổi Toán mỗi tuần và giữ lịch học ổn định trong 14 ngày tới."])assert.ok(login.includes(phrase),phrase);
 assert.match(css,/\.cla-login-student-card/);
 assert.match(css,/\.cla-login-student-avatar/);
 assert.match(css,/\.cla-login-student-metrics/);
 assert.match(css,/\.cla-login-student-recommendation/);
});
test("CP127: screenshot proportions use a 900px hero, 520px login and 104px top offset",()=>{
 assert.match(css,/minmax\(0,900px\) minmax\(460px,520px\)/);
 assert.match(css,/gap:clamp\(40px,10vw,192px\)/);
 assert.match(css,/width:min\(calc\(100% - 72px\),1612px\)/);
 assert.match(css,/padding:104px clamp\\(24px,14vw,269px\\) 48px 36px/);
 assert.match(css,/height:700px/);
 assert.match(css,/width:100%[\s\S]*max-width:520px/);
});
test("CP127: responsive layout preserves the hierarchy on tablet and mobile",()=>{
 assert.match(css,/@media\(max-width:1200px\)/);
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
