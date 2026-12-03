/** Six-module Learning Network menu contract, with a five-step core journey and optional Haven. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const page=read('src/page/seed/StudentPage.tsx');
const component=read('src/page/seed/components/LearningCircuit.tsx');
const css=read('src/styles/50-cp87-circuit-primary.css');
const styleEntry=read('src/styles.css');

test('student dashboard keeps the Learning Network immediately after greeting and explains the first-run path',()=>{
  const hero=page.indexOf('className="student-dash-hero cla-observatory-intro"');
  const menu=page.indexOf('<LearningCircuit profilePath={profilePath} />');
  assert.ok(hero>0 && menu>hero);
  assert.equal((page.match(/<LearningCircuit profilePath=\{profilePath\} \/>/g)||[]).length,1);
  assert.match(component,/COGNITIVE LEARN \/ LEARNING NETWORK/);
  assert.match(component,/5 bước chính\. 1 không gian bổ trợ\./);
  assert.match(component,/Lần đầu sử dụng, hãy đi theo thứ tự SEED → LUMEN → ATLAS → ORION → PULSE/);
});

test('the six approved module brands, order and destinations remain unchanged while task labels are clearer',()=>{
  const expected=[
    ['SEED','Bản sắc học tập','Hồ sơ học tập','/student/profile','x:16,y:26'],
    ['LUMEN','Dấu vân tay trí tuệ','Phân tích năng lực','/lumen','x:49,y:18'],
    ['ATLAS','Bản đồ tương lai','Ngành, trường & tuyển sinh','/atlas','x:81,y:30'],
    ['ORION','Kiến trúc tương lai','Lập kế hoạch đạt mục tiêu','/orion','x:81,y:73'],
    ['PULSE','Đường cong tiến hóa','Theo dõi tiến độ','/pulse','x:49,y:84'],
    ['HAVEN','Hành trang thế giới','Học bổng & tài chính','/haven','x:17,y:72'],
  ];
  let cursor=-1;
  for(const [code,brand,title,href,position] of expected){
    const at=component.indexOf('code:"'+code+'"');
    assert.ok(at>cursor,code+' order');
    const next=component.indexOf('code:"',at+6);
    const block=component.slice(at,next<0?component.length:next);
    assert.ok(block.includes('short:"'+brand+'"'),brand);
    assert.ok(block.includes('title:"'+title+'"'),title);
    assert.ok(block.includes('href:"'+href+'"'),href);
    assert.ok(block.includes(position),position);
    cursor=at;
  }
  assert.equal((component.match(/code:"(?:SEED|LUMEN|ATLAS|ORION|PULSE|HAVEN)"/g)||[]).length,6);
  assert.match(component,/href=\{item\.code==="SEED"\?profilePath:item\.href\}/);
});

test('the map preserves the central CLA loop, curved route and mobile fallback',()=>{
  assert.match(component,/className="cla-circuit-map"/);
  assert.match(component,/className="cla-circuit-wires"/);
  assert.match(component,/5 BƯỚC CHÍNH/);
  assert.match(component,/className="cla-circuit-mobile"/);
  assert.match(component,/aria-label="Năm bước chính và không gian bổ trợ"/);
  assert.match(css,/\.student-dash \.cla-circuit-stage\s*\{\s*display: grid/);
  assert.match(css,/\.student-dash \.cla-circuit-detail\s*\{\s*display: flex/);
  assert.match(css,/@media \(max-width: 760px\)/);
  assert.match(styleEntry,/50-cp87-circuit-primary\.css/);
});

test('all six nodes use the original CLA module logos instead of numbered markers',()=>{
  const assets=[
    'seed-profile.png','lumen-intelligence.png','atlas-admission.png',
    'orion-strategy.png','pulse-monitor.png','haven-support.png',
  ];
  for(const asset of assets) assert.ok(component.includes(asset),asset);
  assert.match(component,/cla-circuit-node-logo/);
  assert.match(component,/cla-circuit-mobile-logo/);
  assert.doesNotMatch(component,/cla-circuit-node-marker|cla-circuit-mobile-n/);
});

test('selected-module detail panel and student shortcuts retain real destinations',()=>{
  assert.match(component,/cla-circuit-detail/);
  assert.match(component,/aria-live="polite"/);
  assert.match(component,/onMouseEnter=\{\(\)=>setActive\(i\)\}/);
  assert.match(component,/onFocus=\{\(\)=>setActive\(i\)\}/);
  assert.match(component,/MỞ \{selected\.code\}/);
  assert.match(component,/href:"\/student\/modules"/);
  assert.match(component,/href:"\/student\/guide"/);
  assert.match(component,/href:"\/student\/companion"/);
  assert.match(component,/student-dash-extra-links/);
});

test('Haven is visibly optional and does not become a sixth required journey step',()=>{
  assert.match(component,/BỔ TRỢ · KHI CẦN/);
  assert.match(component,/TÙY CHỌN/);
  assert.match(component,/Không bắt buộc trong hành trình chính/);
  assert.match(component,/5 bước chính\. 1 không gian bổ trợ\./);
});
