const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const login=read("src/page/auth/LoginPage.tsx");
const entry=read("src/styles.css");
const css=read("src/styles/68-cla-login-minimal-daylight.css");

test("CP126: first screen matches the approved CLA brand statement",()=>{
 for(const phrase of ["Hiểu học lực.","Khám phá ngành nghề.","Chọn trường có căn cứ.","Lập chiến lược nguyện vọng.","trợ lý AI tư vấn tuyển sinh và hướng nghiệp"])assert.ok(login.includes(phrase),phrase);
 assert.match(login,/COGNITIVE LEARN AI/);
 assert.match(login,/Trợ lý AI tư vấn tuyển sinh &amp; hướng nghiệp/);
});
test("CP126: illustrative student snapshot preserves the reference metrics and recommendation",()=>{
 for(const phrase of ["cla-login-student-preview","Hồ sơ minh họa","Dữ liệu mẫu · không phải kết quả thật","Nguyện vọng minh họa: CNTT","SCI","MAS","CSL","Kịch bản điểm","25.6","Gợi ý minh họa: tăng 2 buổi Toán mỗi tuần và theo dõi thay đổi sau 14 ngày."])assert.ok(login.includes(phrase),phrase);
 assert.match(login,/cla-login-student-preview" aria-hidden="true"/);
 assert.match(css,/\.cla-login-student-card/);
 assert.match(css,/\.cla-login-student-metrics/);
 assert.match(css,/\.cla-login-student-recommendation/);
 assert.doesNotMatch(login,/cla-login-brain-hologram|brainHologramArt/);
});
test("CP126: login card follows the reference and password toggle is an accessible pair of eyes",()=>{
 for(const phrase of ["ĐĂNG NHẬP HỆ THỐNG","Chào mừng đến với Cognitive Learn","Đăng nhập bằng tài khoản hiện có; nếu được cấp vai trò Admin, hệ thống tự chuyển đến trang quản trị.","Tài khoản học sinh được tạo tự động. Quản trị viên đăng nhập bằng tài khoản đã được cấp quyền.","Email","Mật khẩu","Quên mật khẩu? Gửi email khôi phục","Đăng nhập bằng Google"])assert.ok(login.includes(phrase),phrase);
 assert.match(login,/cla-password-eyes is-visible/);
 assert.match(login,/aria-label=\{passwordVisible \? "Ẩn mật khẩu" : "Hiện mật khẩu"\}/);
 assert.match(css,/\.cla-password-eyes\.is-visible \.cla-password-eyes__pupil/);
 assert.match(css,/focus-visible/);
 assert.match(css,/prefers-reduced-motion/);
});
test("CP126: responsive layout remains daylight and reference-shaped",()=>{
 assert.ok(entry.includes("68-cla-login-minimal-daylight.css"));
 for(const selector of ["cla-login-minimal","cla-login-hero-panel","cla-login-student-preview","cla-login-right-column","cla-login-product-heading","cla-login-account-note","max-width:1450px","max-width:760px","max-width:520px"])assert.ok(css.includes(selector),selector);
 assert.match(css,/linear-gradient\(118deg,#f4faff/);
 assert.doesNotMatch(css,/#07132f|#101c46|#1b2051/);
});
test("CP126: Firebase authentication and Firestore role checks remain unchanged",()=>{
 for(const piece of ["signInWithEmailAndPassword","createUserWithEmailAndPassword","signInWithPopup","sendPasswordResetEmail","handleLogin","handleRegister","handleGoogleLogin","handlePasswordReset","handleResumeVerification","getDocFromServer","checkAccountDocument",'const role: UserRole = "student"','role === "admin" ? "/admin"'])assert.ok(login.includes(piece),piece);
 assert.doesNotMatch(login,/setRole|role-tabs/);
});
