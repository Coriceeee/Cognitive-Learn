/** CP87/CP107 dashboard contract: learner-first navigation and concise workflow. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const page=read('src/page/seed/StudentPage.tsx');
const component=read('src/page/seed/components/LearningCircuit.tsx');
const header=read('src/page/seed/components/StudentHeader.tsx');
const menu=read('src/components/common/UserMenu.tsx');
const css=read('src/styles/58-cla-student-home-redesign.css');
const styleEntry=read('src/styles.css');

test('student dashboard gives one useful next action based on profile state',()=>{
  assert.match(page,/nextActionHref/);
  assert.match(page,/nextActionLabel/);
  assert.match(page,/needsTranscriptReview/);
  assert.match(page,/Nhập học bạ để bắt đầu/);
  assert.match(page,/Kiểm tra bảng điểm/);
  assert.match(page,/Xem phân tích năng lực/);
  assert.match(component,/const activeId: Stage\["id"\] = !hasProfile \|\| needsReview/);
});

test('the dashboard uses four user-facing stages and keeps internal module names secondary',()=>{
  const start=component.indexOf('const stages: Stage[] = [');
  const end=component.indexOf('const activeStage',start);
  assert.ok(start>=0 && end>start);
  const core=component.slice(start,end);
  assert.deepEqual([...core.matchAll(/code:\s*"(SEED|LUMEN|ATLAS|ORION)"/g)].map(x=>x[1]),['SEED','LUMEN','ATLAS','ORION']);
  for(const title of ['Nhập học bạ','Hiểu năng lực','Chọn ngành và trường','Lập kế hoạch và theo dõi']) assert.ok(core.includes(title));
  for(const href of ['profilePath','"/lumen"','"/atlas"','"/orion"','"/pulse/checkin"']) assert.ok(core.includes(href));
  assert.doesNotMatch(core,/HAVEN|code:"PULSE"/);
});

test('the four-step journey is compact, responsive and accessible',()=>{
  assert.match(component,/cla-student-steps/);
  assert.match(component,/aria-label="Bốn bước trong hành trình"/);
  assert.match(component,/aria-current=\{current \? "step" : undefined\}/);
  assert.match(component,/BẠN NHẬN ĐƯỢC/);
  assert.match(css,/\.cla-student-steps/);
  assert.match(css,/@media \(max-width: 560px\)/);
  assert.match(css,/:root\[data-theme="dark"\]/);
  assert.match(css,/:focus-visible/);
  assert.match(styleEntry,/58-cla-student-home-redesign\.css/);
});

test('the header hides secondary links but retains access in the footer or tools directory',()=>{
  assert.match(header,/Hành trình/);
  assert.match(header,/Cách sử dụng/);
  assert.match(header,/Hồ sơ của tôi/);
  assert.match(header,/<UserMenu compact\/>/);
  assert.doesNotMatch(header,/Đồng hành mỗi ngày|Quyền dữ liệu|Giới thiệu|Liên hệ/);
  assert.match(menu,/compact\?: boolean/);
  assert.match(component,/href="\/student\/companion"/);
  assert.match(component,/href="\/student\/consent"/);
  assert.match(component,/href="\/student\/modules"/);
});

test('the homepage explains its data flow and gives an honest reason to return',()=>{
  assert.match(component,/CLA xử lý dữ liệu như thế nào/);
  assert.match(component,/Dữ liệu chưa có được để trống/);
  assert.match(component,/Dự báo chỉ hiển thị khi dữ liệu đáp ứng điều kiện/);
  assert.match(component,/Khi có điểm mới/);
  assert.match(component,/Không cần đăng nhập mỗi ngày cho đủ lượt/);
  assert.doesNotMatch(component,/cla-journey-next|cla-student-return-loop|cla-student-support-strip/);
});
