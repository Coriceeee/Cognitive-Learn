/** CP87 navigation contract updated for the CP95 student-first dashboard. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const page=read('src/page/seed/StudentPage.tsx');
const component=read('src/page/seed/components/LearningCircuit.tsx');
const css=read('src/styles/57-cla-student-first-home.css');
const styleEntry=read('src/styles.css');

test('student dashboard puts the next useful action directly after the welcome',()=>{
  const hero=page.indexOf('className="cla-student-welcome"');
  const journey=page.indexOf('<LearningCircuit');
  assert.ok(hero>0 && journey>hero);
  assert.match(page,/hasProfile=\{hasProfile\}/);
  assert.match(page,/gpaStatus=\{gpaIntegrity\.status\}/);
  assert.match(component,/VIỆC NÊN LÀM TIẾP THEO|BẮT ĐẦU TẠI ĐÂY/);
  assert.match(component,/Tạo hồ sơ học tập của bạn/);
  assert.match(component,/Hiểu rõ năng lực trước khi chọn ngành/);
  assert.doesNotMatch(page,/StudentProfileNoticeModal|showProfileNotice/);
});

test('the dashboard condenses five module destinations into four learner-facing stages',()=>{
  const start=component.indexOf('const stages: JourneyStage[] = [');
  const end=component.indexOf('const dataFlow = [',start);
  assert.ok(start>=0 && end>start);
  const core=component.slice(start,end);
  assert.deepEqual([...core.matchAll(/code:\s*"(SEED|LUMEN|ATLAS|ORION)"/g)].map(x=>x[1]),['SEED','LUMEN','ATLAS','ORION']);
  assert.match(core,/href:\s*profilePath/);
  for(const route of ['/lumen','/atlas','/orion','/pulse/checkin']) assert.ok(core.includes(route),route);
  assert.match(component,/ORION \+ PULSE · HÀNH ĐỘNG/);
  assert.doesNotMatch(core,/code: "PULSE"/);
});
 
test('the journey is a clear four-stage student flow, responsive and accessible',()=>{
  assert.match(component,/cla-student-route-grid/);
  assert.match(component,/<div className="cla-student-route-grid"/);
  assert.match(component,/Bốn chặng sử dụng Cognitive Learn AI/);
  assert.match(component,/aria-current=\{stage.current \? "step" : undefined\}/);
  assert.match(component,/secondaryActions/);
  assert.doesNotMatch(component,/cla-circuit-map|cla-circuit-wires|onMouseEnter|<svg/);
  assert.match(css,/\.cla-student-route-grid/);
  assert.match(css,/@media \(max-width:620px\)/);
  assert.match(css,/:root\[data-theme="dark"\]/);
  assert.match(styleEntry,/57-cla-student-first-home\.css/);
});

test('all six module marks remain available, while Haven is a separate optional destination',()=>{
  const assets=[
    'seed-profile.png','lumen-intelligence.png','atlas-admission.png',
    'orion-strategy.png','pulse-monitor.png','haven-support.png',
  ];
  for(const asset of assets) assert.ok(component.includes(asset),asset);
  const supportStart=component.indexOf('const supportStep = {');
  const supportEnd=component.indexOf('export default function LearningCircuit',supportStart);
  const support=component.slice(supportStart,supportEnd);
  assert.match(support,/code: "HAVEN"/);
  assert.match(support,/Học bổng & tài chính/);
  assert.ok(support.includes('href: "/haven/scholarships"'));
  assert.match(component,/KHÔNG BẮT BUỘC · KHI CẦN/);
});
 
test('next action follows profile and GPA integrity state and retains student help destinations',()=>{
  assert.match(component,/const nextAction = !hasProfile/);
  assert.match(component,/gpaStatus === "MISMATCH"/);
  assert.match(component,/gpaStatus === "INCOMPLETE"/);
  assert.match(component,/gpaStatus === "LEGACY"/);
  assert.match(component,/href: "\/student\/transcript"/);
  assert.match(component,/href: "\/lumen"/);
  assert.match(component,/href="\/student\/modules"/);
  assert.match(component,/href="\/student\/guide"/);
  assert.match(component,/CLA hoạt động như thế nào/);
  assert.match(component,/Khi nào bạn nên quay lại/);
  assert.match(component,/Xem hướng dẫn sử dụng/);
  assert.match(read('src/page/seed/StudentGuidePage.tsx'),/chatbot nổi có thể hỗ trợ ở mọi bước/);
  assert.match(read('src/App.tsx'),/<FloatingAdvisorChat \/>/);
});
