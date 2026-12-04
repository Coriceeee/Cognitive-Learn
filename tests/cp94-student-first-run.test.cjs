'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=relative=>fs.readFileSync(path.join(root,relative),'utf8');

test('first-time students see one clear next action without a blocking duplicate modal',()=>{
  const page=read('src/page/seed/StudentPage.tsx');
  const circuit=read('src/page/seed/components/LearningCircuit.tsx');
  assert.match(page,/Từ học bạ đến lựa chọn đại học có căn cứ/);
  assert.match(page,/cla-student-welcome__flow/);
  assert.match(page,/Xem cách CLA hoạt động/);
  assert.match(page,/gpaStatus=\{gpaIntegrity\.status\}/);
  assert.match(circuit,/BẮT ĐẦU TẠI ĐÂY/);
  assert.match(circuit,/Tạo hồ sơ học tập của bạn/);
  assert.match(circuit,/Không cần đủ tất cả học kỳ mới bắt đầu/);
  assert.match(circuit,/const nextAction = !hasProfile/);
  assert.doesNotMatch(page,/StudentProfileNoticeModal|showProfileNotice/);
});

test('the next action responds to verified profile and transcript state',()=>{
  const circuit=read('src/page/seed/components/LearningCircuit.tsx');
  assert.match(circuit,/gpaStatus === "MISMATCH"/);
  assert.match(circuit,/gpaStatus === "INCOMPLETE"/);
  assert.match(circuit,/gpaStatus === "LEGACY"/);
  assert.match(circuit,/Hiểu rõ năng lực trước khi chọn ngành/);
  assert.match(circuit,/href: "\/lumen"/);
  assert.match(circuit,/href: "\/student\/transcript"/);
});

test('the four student-facing stages are ordered and link to the real product routes',()=>{
  const circuit=read('src/page/seed/components/LearningCircuit.tsx');
  const start=circuit.indexOf('const stages: JourneyStage[] = [');
  const end=circuit.indexOf('const dataFlow = [',start);
  assert.ok(start>=0 && end>start);
  const core=circuit.slice(start,end);
  assert.deepEqual([...core.matchAll(/code:\s*"(SEED|LUMEN|ATLAS|ORION)"/g)].map(x=>x[1]),['SEED','LUMEN','ATLAS','ORION']);
  assert.match(core,/href:\s*profilePath/);
  for(const route of ['/lumen','/atlas','/orion','/pulse/checkin']) assert.ok(core.includes(route),route);
  assert.match(circuit,/ORION \+ PULSE · HÀNH ĐỘNG/);
  assert.match(core,/Kế hoạch → thực hiện → check-in → đánh giá lại/);
  assert.doesNotMatch(core,/code: "PULSE"/);
  assert.doesNotMatch(core,/code: "HAVEN"/);
});
 
test('Haven remains optional and the main journey does not depend on hover',()=>{
  const circuit=read('src/page/seed/components/LearningCircuit.tsx');
  const supportStart=circuit.indexOf('const supportStep = {');
  const supportEnd=circuit.indexOf('export default function LearningCircuit',supportStart);
  const support=circuit.slice(supportStart,supportEnd);
  assert.match(support,/code: "HAVEN"/);
  assert.match(support,/Học bổng & tài chính/);
  assert.ok(support.includes('href: "/haven/scholarships"'));
  assert.match(circuit,/KHÔNG BẮT BUỘC · KHI CẦN/);
  assert.doesNotMatch(circuit,/onMouseEnter|<svg/);
  assert.match(circuit,/Tìm một chức năng khác/);
  assert.match(circuit,/Xem hướng dẫn sử dụng/);
});

test('students may leave major and university undecided without blocking their first profile save',()=>{
  const profile=read('src/page/seed/StudentProfilePage.tsx');
  const start=profile.indexOf('<section id="cla-seed-section-goals"');
  const end=profile.indexOf('<section id="cla-seed-section-curriculum"',start);
  assert.ok(start>=0 && end>start);
  const goals=profile.slice(start,end);
  assert.match(goals,/Thông tin học sinh & định hướng hiện tại/);
  assert.match(goals,/Chưa cần chốt ngành và trường ngay/);
  assert.match(goals,/Điền họ tên, lớp và khu vực/);
  assert.match(goals,/tiếp tục nhập học bạ và thông tin học tập để CLA phân tích/);
  const majorStart=goals.indexOf('Ngành đang quan tâm (không bắt buộc)');
  const majorEnd=goals.indexOf('</label>',majorStart);
  const universityStart=goals.indexOf('Trường đang cân nhắc (không bắt buộc)');
  const universityEnd=goals.indexOf('</label>',universityStart);
  assert.ok(majorStart>=0 && majorEnd>majorStart);
  assert.ok(universityStart>=0 && universityEnd>universityStart);
  assert.doesNotMatch(goals.slice(majorStart,majorEnd),/\brequired\b/);
  assert.doesNotMatch(goals.slice(universityStart,universityEnd),/\brequired\b/);
  assert.match(goals,/Chưa rõ ngành\? Để trống cũng được/);
  assert.match(goals,/Chưa chọn trường\? Không cần quyết định ngay/);
  assert.match(profile,/targetMajor: profile\.targetMajor/);
  assert.match(profile,/targetUniversity: profile\.targetUniversity/);
});

test('finance, study-abroad and scholarship constraints are opt-in and remain safely persisted',()=>{
  const profile=read('src/page/seed/StudentProfilePage.tsx');
  const start=profile.indexOf('<section id="cla-seed-section-finance"');
  const end=profile.indexOf('\n          </section>',start);
  assert.ok(start>=0 && end>start);
  const finance=profile.slice(start,end);
  assert.match(finance,/<details className="cla-seed-optional-details">/);
  assert.match(finance,/<summary>/);
  assert.match(finance,/Chỉ cần nếu bạn muốn lọc theo học phí, du học hoặc học bổng/);
  assert.match(finance,/profile\.educationBudget/);
  assert.match(finance,/profile\.maxTuition/);
  assert.match(finance,/profile\.studyAbroadInterest/);
  assert.match(finance,/profile\.scholarshipInterest/);
  assert.match(profile,/finance:\s*\{[\s\S]*?educationBudget:\s*optionalNumber\(profile\.educationBudget\)/);
  assert.match(profile,/maxTuition:\s*optionalNumber\(profile\.maxTuition\)/);
  assert.doesNotMatch(finance,/\brequired\b/);
});


test('the learning-behaviour form visibly separates required inputs from optional self-reports',()=>{
  const page=read('src/page/seed/StudentProfilePage.tsx');
  const start=page.indexOf('<section id="cla-seed-section-behavior"');
  const end=page.indexOf('<section id="cla-seed-section-finance"',start);
  assert.ok(start>=0 && end>start);
  const behavior=page.slice(start,end);
  assert.match(behavior,/<h2>Thói quen học tập<\/h2>/);
  assert.match(behavior,/Thông tin cần điền/);
  assert.match(behavior,/Bắt buộc/);
  assert.match(behavior,/Chỉ báo bổ sung/);
  assert.match(behavior,/Không bắt buộc/);
  assert.match(behavior,/không phải bài kiểm tra tâm lý hay chẩn đoán/);
  const required=['Số giờ học mỗi tuần','Số đề luyện mỗi tuần','Mức hoàn thành kế hoạch (%)','Mức sử dụng chiến lược học tập (%)','Mức động lực học tập (%)'];
  const optional=['Số lần đổi mục tiêu/tháng','Tỷ lệ bỏ dở nhiệm vụ (%)','Tỷ lệ chuyển đổi tác vụ (%)'];
  for(const label of required){
    const at=behavior.indexOf(label);
    const close=behavior.indexOf('</label>',at);
    assert.ok(at>=0 && close>at,label);
    assert.match(behavior.slice(at,close),/required/);
  }
  for(const label of optional){
    const at=behavior.indexOf(label);
    const close=behavior.indexOf('</label>',at);
    assert.ok(at>=0 && close>at,label);
    assert.doesNotMatch(behavior.slice(at,close),/required/);
  }
  assert.match(behavior,/max="168"/);
  assert.match(behavior,/Số đề luyện bạn hoàn thành trung bình trong một tuần/);
  assert.match(behavior,/Không cần đoán để hoàn thành biểu mẫu/);
});


test('the transcript area explains the three input actions and keeps formula details available on demand',()=>{
  const page=read('src/page/seed/StudentProfilePage.tsx');
  const start=page.indexOf('<section id="cla-seed-section-transcript"');
  const end=page.indexOf('<section id="cla-seed-section-behavior"',start);
  assert.ok(start>=0 && end>start);
  const transcript=page.slice(start,end);
  assert.match(transcript,/Cách nhập bảng điểm/);
  assert.match(transcript,/Chọn lớp và học kỳ muốn nhập/);
  assert.match(transcript,/Nhập điểm có trên học bạ theo thang 0–10/);
  assert.match(transcript,/Để trống cột điểm chưa có/);
  assert.match(transcript,/khi thiếu cột, CLA đánh dấu kết quả là tạm tính/);
  assert.match(transcript,/<details className="cla-seed-formula-details">/);
  assert.match(transcript,/TB môn học kì =/);
  assert.match(transcript,/Nếu bạn chưa có đủ 6 học kỳ/);
  assert.match(transcript,/Không cần nhập đủ 6 học kỳ/);
  assert.match(transcript,/Đang nhập điểm:/);
  assert.match(transcript,/aria-live="polite"/);
  assert.match(transcript,/vuốt ngang để xem đủ điểm thường xuyên/);
  assert.match(transcript,/calculateSemesterAverage\(row\)/);
  assert.match(transcript,/calculateProvisionalAverage\(row\)/);
});


test('CP104 dashboard makes the operating flow, repeat-use moments and optional tools explicit',()=>{
  const circuit=read('src/page/seed/components/LearningCircuit.tsx');
  const page=read('src/page/seed/StudentPage.tsx');
  const guide=read('src/page/seed/StudentGuidePage.tsx');
  assert.match(circuit,/Bốn chặng sử dụng Cognitive Learn AI/);
  assert.match(circuit,/Từ học bạ đến nguyện vọng, từng bước một/);
  assert.match(circuit,/Bạn không cần nhớ tên các phân hệ/);
  assert.match(circuit,/ORION \+ PULSE · HÀNH ĐỘNG/);
  assert.match(circuit,/Kế hoạch → thực hiện → check-in → đánh giá lại/);
  assert.match(circuit,/cla-student-return-loop/);
  assert.match(circuit,/cla-student-dataflow-details/);
  assert.match(circuit,/CLA hoạt động như thế nào/);
  assert.match(circuit,/Khi nào bạn nên quay lại/);
  assert.match(circuit,/SAU MỖI TUẦN HỌC/);
  assert.match(circuit,/KHÔNG BẮT BUỘC · KHI CẦN/);
  assert.match(page,/<LearningCircuit/);
  assert.match(page,/isAdminPreview &&/);
  assert.match(page,/Phân tích dữ liệu minh họa dành cho kiểm thử Admin/);
  assert.match(page,/<ExamHorizon \/>/);
  assert.match(guide,/Đi theo 4 chặng/);
  assert.match(guide,/ORION \+ PULSE · Kế hoạch & theo dõi/);
});
 
test('CP103 dashboard presents four user-facing stages and merges planning with progress',()=>{
  const circuit=read('src/page/seed/components/LearningCircuit.tsx');
  const guide=read('src/page/seed/StudentGuidePage.tsx');
  const page=read('src/page/seed/StudentPage.tsx');
  assert.match(circuit,/Bốn chặng sử dụng Cognitive Learn AI/);
  assert.match(circuit,/Từ học bạ đến nguyện vọng, từng bước một/);
  assert.match(circuit,/Bạn không cần nhớ tên các phân hệ/);
  assert.match(circuit,/ORION \+ PULSE · HÀNH ĐỘNG/);
  assert.match(circuit,/Kế hoạch → thực hiện → check-in → đánh giá lại/);
  assert.match(circuit,/cla-student-return-loop/);
  assert.match(circuit,/KHÔNG BẮT BUỘC · KHI CẦN/);
  assert.match(circuit,/href: "\/haven\/scholarships"/);
  assert.match(page,/<LearningCircuit/);
  assert.match(guide,/Đi theo 4 chặng/);
  assert.match(guide,/ORION \+ PULSE · Kế hoạch & theo dõi/);
  assert.match(guide,/secondaryHref: "\/pulse"/);
});


test('CP105 first screen provides one direct start action and a separate way to understand the journey',()=>{
  const page=read('src/page/seed/StudentPage.tsx');
  const header=read('src/page/seed/components/StudentHeader.tsx');
  const css=read('src/styles/57-cla-student-first-home.css');
  assert.match(page,/cla-student-welcome__primary/);
  assert.match(page,/href=\{profilePath\}/);
  assert.match(page,/Bắt đầu với học bạ/);
  assert.match(page,/Cập nhật học bạ/);
  assert.match(page,/Xem cách CLA hoạt động/);
  assert.match(css,/radial-gradient/);
  assert.match(css,/cla-student-welcome__primary:hover/);
  assert.match(header,/Đồng hành mỗi ngày/);
});


test('CP106 keeps the light student hero readable and preserves dark-theme contrast',()=>{
  const css=read('src/styles/57-cla-student-first-home.css');
  const light=css.slice(css.indexOf('/* CP106'));
  assert.match(light,/\.student-dash \.cla-student-welcome \{[\s\S]*?background:/);
  assert.match(light,/\.cla-student-welcome__copy h1 \{ color: #173653; \}/);
  assert.match(light,/\.cla-student-welcome__copy > p:not\(\.cla-student-welcome__greeting\) \{ color: #526b84; \}/);
  assert.match(light,/\.cla-student-welcome__target > strong \{ color: #1d4c70; \}/);
  assert.match(light,/:root\[data-theme="dark"\] \.cla-student-welcome__copy h1 \{ color: #fff; \}/);
  assert.match(light,/:root\[data-theme="dark"\] \.cla-student-welcome__target > strong \{ color: #fff; \}/);
});
