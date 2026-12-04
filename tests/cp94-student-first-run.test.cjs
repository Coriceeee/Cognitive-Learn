'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=relative=>fs.readFileSync(path.join(root,relative),'utf8');

test('first-time students see one clear next action and a simple four-step explanation',()=>{
  const page=read('src/page/seed/StudentPage.tsx');
  const circuit=read('src/page/seed/components/LearningCircuit.tsx');
  assert.match(page,/Chọn ngành, chọn trường bằng hiểu biết về chính mình/);
  assert.match(page,/nextActionHref/);
  assert.match(page,/Xem 4 bước sử dụng/);
  for(const phrase of ['Nhập học bạ','Hiểu năng lực','Chọn ngành và trường','Lập kế hoạch và theo dõi']) assert.ok(circuit.includes(phrase),phrase);
  assert.doesNotMatch(page,/StudentProfileNoticeModal|showProfileNotice/);
});

test('the primary action responds to saved profile and GPA integrity state',()=>{
  const page=read('src/page/seed/StudentPage.tsx');
  const circuit=read('src/page/seed/components/LearningCircuit.tsx');
  assert.match(page,/nextActionHref = !hasProfile \? profilePath : needsTranscriptReview \? "\/student\/transcript" : "\/lumen"/);
  assert.match(page,/needsTranscriptReview/);
  for(const state of ['MISMATCH','INCOMPLETE','LEGACY']) assert.ok(new RegExp(`gpaStatus\\s*===\\s*"${state}"`).test(circuit),state);
  assert.match(circuit,/href: "\/lumen"/);
  assert.match(circuit,/href: "\/atlas"/);
});

test('the four student-facing stages are ordered and link to real product routes',()=>{
  const circuit=read('src/page/seed/components/LearningCircuit.tsx');
  const start=circuit.indexOf('const stages: Stage[] = [');
  const end=circuit.indexOf('const activeStage',start);
  assert.ok(start>=0 && end>start);
  const core=circuit.slice(start,end);
  assert.deepEqual([...core.matchAll(/code:\s*"(SEED|LUMEN|ATLAS|ORION)"/g)].map(x=>x[1]),['SEED','LUMEN','ATLAS','ORION']);
  for(const href of ['profilePath','"/lumen"','"/atlas"','"/orion"','"/pulse/checkin"']) assert.ok(core.includes(href),href);
  assert.match(core,/outcome:/);
  assert.doesNotMatch(core,/HAVEN|code:"PULSE"/);
});

test('HAVEN, companion and detailed help are secondary rather than mandatory',()=>{
  const circuit=read('src/page/seed/components/LearningCircuit.tsx');
  assert.match(circuit,/Học bổng và tài chính/);
  assert.match(circuit,/Tùy chọn/);
  assert.match(circuit,/href="\/student\/companion"/);
  assert.match(circuit,/href="\/student\/guide"/);
  assert.match(circuit,/href="\/student\/modules"/);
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
});

test('finance, study-abroad and scholarship constraints remain optional and safely persisted',()=>{
  const profile=read('src/page/seed/StudentProfilePage.tsx');
  const start=profile.indexOf('<section id="cla-seed-section-finance"');
  const end=profile.indexOf('\n          </section>',start);
  assert.ok(start>=0 && end>start);
  const finance=profile.slice(start,end);
  assert.match(finance,/<details className="cla-seed-optional-details">/);
  assert.match(finance,/Chỉ cần nếu bạn muốn lọc theo học phí, du học hoặc học bổng/);
  assert.match(finance,/profile\.educationBudget/);
  assert.match(finance,/profile\.maxTuition/);
  assert.match(finance,/profile\.studyAbroadInterest/);
  assert.match(finance,/profile\.scholarshipInterest/);
  assert.doesNotMatch(finance,/\brequired\b/);
});

test('learning self-reports remain separated into required and optional fields',()=>{
  const page=read('src/page/seed/StudentProfilePage.tsx');
  const start=page.indexOf('<section id="cla-seed-section-behavior"');
  const end=page.indexOf('<section id="cla-seed-section-finance"',start);
  assert.ok(start>=0 && end>start);
  const behavior=page.slice(start,end);
  assert.match(behavior,/<h2>Thói quen học tập<\/h2>/);
  assert.match(behavior,/Thông tin cần điền/);
  assert.match(behavior,/Chỉ báo bổ sung/);
  assert.match(behavior,/không phải bài kiểm tra tâm lý hay chẩn đoán/);
});

test('transcript guidance explains missing semester data honestly',()=>{
  const page=read('src/page/seed/StudentProfilePage.tsx');
  const start=page.indexOf('<section id="cla-seed-section-transcript"');
  const end=page.indexOf('<section id="cla-seed-section-behavior"',start);
  assert.ok(start>=0 && end>start);
  const transcript=page.slice(start,end);
  assert.match(transcript,/Cách nhập bảng điểm/);
  assert.match(transcript,/Chọn lớp và học kỳ muốn nhập/);
  assert.match(transcript,/Không cần nhập đủ 6 học kỳ/);
  assert.match(transcript,/khi thiếu cột, CLA đánh dấu kết quả là tạm tính/);
  assert.match(transcript,/<details className="cla-seed-formula-details">/);
});

test('CP107 keeps privacy and support tools available as secondary destinations',()=>{
  const circuit=read('src/page/seed/components/LearningCircuit.tsx');
  const header=read('src/page/seed/components/StudentHeader.tsx');
  const menu=read('src/components/common/UserMenu.tsx');
  assert.match(circuit,/href="\/student\/consent"/);
  assert.match(circuit,/href: "\/haven\/scholarships"/);
  assert.ok(header.includes("<UserMenu compact/>"));
  assert.match(menu,/compact\?: boolean/);
});
