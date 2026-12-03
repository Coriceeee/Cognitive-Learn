'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=relative=>fs.readFileSync(path.join(root,relative),'utf8');

test('first-time students see one clear five-step admissions journey',()=>{
  const page=read('src/page/seed/StudentPage.tsx');
  const circuit=read('src/page/seed/components/LearningCircuit.tsx');
  assert.match(page,/Bắt đầu từ hồ sơ và bảng điểm/);
  assert.match(circuit,/const \[active, setActive\] = useState\(0\)/);
  assert.match(circuit,/5 bước chính\. 1 không gian bổ trợ\./);
  assert.match(circuit,/SEED → LUMEN → ATLAS → ORION → PULSE/);
  assert.match(circuit,/các chỉ số thử nghiệm/);
  assert.match(circuit,/Khám phá ngành, trường, tổ hợp/);
});

test('the six approved module brands and destinations remain intact; Haven is optional',()=>{
  const circuit=read('src/page/seed/components/LearningCircuit.tsx');
  const expected=[
    ['SEED','Bản sắc học tập','Hồ sơ học tập','/student/profile'],
    ['LUMEN','Dấu vân tay trí tuệ','Phân tích năng lực','/lumen'],
    ['ATLAS','Bản đồ tương lai','Ngành, trường & tuyển sinh','/atlas'],
    ['ORION','Kiến trúc tương lai','Lập kế hoạch đạt mục tiêu','/orion'],
    ['PULSE','Đường cong tiến hóa','Theo dõi tiến độ','/pulse'],
    ['HAVEN','Hành trang thế giới','Học bổng & tài chính','/haven'],
  ];
  let cursor=-1;
  for(const [code,brand,title,href] of expected){
    const at=circuit.indexOf('code:"'+code+'"');
    assert.ok(at>cursor,code+' order');
    const next=circuit.indexOf('code:"',at+6);
    const block=circuit.slice(at,next<0?circuit.length:next);
    assert.ok(block.includes('short:"'+brand+'"'),brand);
    assert.ok(block.includes('title:"'+title+'"'),title);
    assert.ok(block.includes('href:"'+href+'"'),href);
    cursor=at;
  }
  assert.equal((circuit.match(/code:"(?:SEED|LUMEN|ATLAS|ORION|PULSE|HAVEN)"/g)||[]).length,6);
  assert.match(circuit,/phase:"BỔ TRỢ · KHI CẦN"/);
  assert.match(circuit,/Không bắt buộc trong hành trình chính/);
});
