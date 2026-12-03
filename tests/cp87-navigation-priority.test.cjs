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
  assert.match(component,/Tiếp tục với phân tích năng lực/);
  assert.doesNotMatch(page,/StudentProfileNoticeModal|showProfileNotice/);
});

test('the five primary module brands, order and destinations remain intact',()=>{
  const start=component.indexOf('const primarySteps: Step[] = [');
  const end=component.indexOf('const supportStep: Step',start);
  assert.ok(start>=0 && end>start);
  const core=component.slice(start,end);
  const expected=[
    ['SEED','Bản sắc học tập','Nhập hồ sơ và học bạ','/student/profile','seed-profile.png'],
    ['LUMEN','Dấu vân tay trí tuệ','Phân tích năng lực và dự báo','/lumen','lumen-intelligence.png'],
    ['ATLAS','Bản đồ tương lai','Tìm ngành và trường phù hợp','/atlas','atlas-admission.png'],
    ['ORION','Kiến trúc tương lai','Lập kế hoạch đạt nguyện vọng','/orion','orion-strategy.png'],
    ['PULSE','Đường cong tiến hóa','Theo dõi tiến độ học tập','/pulse','pulse-monitor.png'],
  ];
  let cursor=-1;
  for(const [code,brand,title,href,asset] of expected){
    const at=core.indexOf('code: "'+code+'"');
    assert.ok(at>cursor,code+' order');
    const next=core.indexOf('code: "',at+7);
    const block=core.slice(at,next<0?core.length:next);
    assert.ok(block.includes('brand: "'+brand+'"'),brand);
    assert.ok(block.includes('title: "'+title+'"'),title);
    assert.ok(block.includes('href: "'+href+'"'),href);
    assert.ok(block.includes(asset),asset);
    cursor=at;
  }
  assert.equal((core.match(/code: "(?:SEED|LUMEN|ATLAS|ORION|PULSE)"/g)||[]).length,5);
});

test('the journey is a clear ordered list, not an abstract map or hover-only menu',()=>{
  assert.match(component,/cla-student-path__steps/);
  assert.match(component,/<ol className="cla-student-path__steps"/);
  assert.match(component,/aria-current=\{isNext \? "step" : undefined\}/);
  assert.doesNotMatch(component,/cla-circuit-map|cla-circuit-wires|onMouseEnter|<svg/);
  assert.match(css,/\.cla-student-path__steps/);
  assert.match(css,/@media \(max-width: 620px\)/);
  assert.match(css,/:root\[data-theme="dark"\]/);
  assert.match(styleEntry,/57-cla-student-first-home\.css/);
});

test('all six module marks remain available, while Haven is a separate optional destination',()=>{
  const assets=[
    'seed-profile.png','lumen-intelligence.png','atlas-admission.png',
    'orion-strategy.png','pulse-monitor.png','haven-support.png',
  ];
  for(const asset of assets) assert.ok(component.includes(asset),asset);
  const supportStart=component.indexOf('const supportStep: Step = {');
  const supportEnd=component.indexOf('export default function LearningCircuit',supportStart);
  const support=component.slice(supportStart,supportEnd);
  assert.match(support,/code: "HAVEN"/);
  assert.match(support,/Học bổng & tài chính/);
  assert.match(support,/href: "\/haven\/scholarships"/);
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
  assert.match(component,/Trợ lý CLA ở góc màn hình có thể hỗ trợ bạn trong mọi bước/);
});
