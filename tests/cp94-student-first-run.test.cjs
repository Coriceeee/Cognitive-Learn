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
  assert.match(page,/Chào \{displayName\}, cùng tìm hướng đi phù hợp nhé/);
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
  assert.match(circuit,/Tiếp tục với phân tích năng lực/);
  assert.match(circuit,/href: "\/lumen"/);
  assert.match(circuit,/href: "\/student\/transcript"/);
});

test('the five core steps are task-led, ordered, and retain their real module routes',()=>{
  const circuit=read('src/page/seed/components/LearningCircuit.tsx');
  const start=circuit.indexOf('const primarySteps: Step[] = [');
  const end=circuit.indexOf('const supportStep: Step',start);
  assert.ok(start>=0 && end>start);
  const core=circuit.slice(start,end);
  const expected=[
    ['SEED','Bản sắc học tập','Nhập hồ sơ và học bạ','/student/profile'],
    ['LUMEN','Dấu vân tay trí tuệ','Phân tích năng lực và dự báo','/lumen'],
    ['ATLAS','Bản đồ tương lai','Tìm ngành và trường phù hợp','/atlas'],
    ['ORION','Kiến trúc tương lai','Lập kế hoạch đạt nguyện vọng','/orion'],
    ['PULSE','Đường cong tiến hóa','Theo dõi tiến độ học tập','/pulse'],
  ];
  let cursor=-1;
  for(const [code,brand,title,href] of expected){
    const at=core.indexOf('code: "'+code+'"');
    assert.ok(at>cursor,code+' order');
    const next=core.indexOf('code: "',at+7);
    const block=core.slice(at,next<0?core.length:next);
    assert.ok(block.includes('brand: "'+brand+'"'),brand);
    assert.ok(block.includes('title: "'+title+'"'),title);
    assert.ok(block.includes('href: "'+href+'"'),href);
    cursor=at;
  }
  assert.equal((core.match(/code: "(?:SEED|LUMEN|ATLAS|ORION|PULSE)"/g)||[]).length,5);
  assert.doesNotMatch(core,/HAVEN/);
});

test('Haven remains a separate optional destination, and the dashboard is not hover-dependent',()=>{
  const circuit=read('src/page/seed/components/LearningCircuit.tsx');
  const supportStart=circuit.indexOf('const supportStep: Step = {');
  const supportEnd=circuit.indexOf('export default function LearningCircuit',supportStart);
  const support=circuit.slice(supportStart,supportEnd);
  assert.match(support,/code: "HAVEN"/);
  assert.match(support,/Học bổng & tài chính/);
  assert.match(support,/href: "\/haven\/scholarships"/);
  assert.match(circuit,/KHÔNG BẮT BUỘC · KHI CẦN/);
  assert.doesNotMatch(circuit,/onMouseEnter|<svg/);
  assert.match(circuit,/Tìm một chức năng khác/);
  assert.match(circuit,/Xem hướng dẫn sử dụng/);
});
