import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { moduleSubmoduleDirectory, studentSubmoduleDirectory } from '../src/data/moduleSubmodules.ts';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const architectureNames = {
  seed:'Seed',lumen:'NOESIS',atlas:'Atlas',orion:'Orion',pulse:'Pulse',haven:'Haven'
};
const navBrandNames = {
<<<<<<< HEAD
  seed:'ORIGO',lumen:'NOESIS',atlas:'Bản đồ tương lai',
=======
  seed:'Hồ sơ & học bạ',lumen:'NOESIS',atlas:'Bản đồ tương lai',
>>>>>>> cf25d9ecf9b6039623c7f7660442ceb0f968ea7f
  orion:'Kiến trúc tương lai',pulse:'Đường cong tiến hóa',haven:'Hành trang thế giới'
};
const mapBrandNames = {
  seed:'Bản sắc học tập',lumen:'NOESIS',atlas:'Bản đồ tương lai',
  orion:'Kiến trúc tương lai',pulse:'Đường cong tiến hóa',haven:'Hành trang thế giới'
};
const aboutBrandNames = {
  seed:'Hồ sơ học tập',lumen:'Phân tích năng lực',atlas:'Bản đồ tương lai',
  orion:'Kiến trúc tương lai',pulse:'Đường cong tiến hóa',haven:'Hành trang thế giới'
};
const shortNames = ['Hồ sơ','Phân tích','Định hướng','Kế hoạch','Tiến độ','Hỗ trợ'];
const homeNames = ['Tổng quan hồ sơ','Tổng quan năng lực','Khám phá','Tổng quan kế hoạch','Tổng quan tiến độ','Tổng quan hỗ trợ'];

test('CP76: internal identities remain in the architecture catalog while the student-facing Seed label is plain-language',()=>{
  for(const key of Object.keys(architectureNames)) assert.ok(moduleSubmoduleDirectory[key].title.toLowerCase().includes(architectureNames[key].toLowerCase()),key);
  assert.ok(studentSubmoduleDirectory.seed.title.includes('Hồ sơ học tập'));
});

test('CP109: student navigation preserves Vietnamese workspace identity with plain-language shortcuts',()=>{
  const nav=read('src/components/common/ModuleSectionNav.tsx');
  for(const name of Object.values(navBrandNames)) assert.ok(nav.includes(`brandName: "${name}"`),name);
  for(const name of shortNames) assert.ok(nav.includes(`short: "${name}"`),name);
  for(const name of homeNames) assert.ok(nav.includes(`"${name}"`),name);
  assert.match(nav,/homeTabLabels\[moduleKey\]/);
  assert.match(nav,/getStudentSubmodules\(moduleKey\)/);
  assert.match(nav,/<Badge className="cla-unified-identity-brand" variant=\{moduleBrandVariant\[moduleKey\]\} label=\{module\.brandName\} \/>/);
});

test('CP108: the dashboard and student guide do not require students to learn module acronyms',()=>{
  const circuit=read('src/page/seed/components/LearningCircuit.tsx');
  const guide=read('src/page/seed/StudentGuidePage.tsx');
  for(const acronym of ['SEED','LUMEN','ATLAS','ORION','PULSE','HAVEN']) {
    assert.doesNotMatch(circuit,new RegExp(`\\b${acronym}\\b`),`dashboard exposes ${acronym}`);
    assert.doesNotMatch(guide,new RegExp(`\\b${acronym}\\b`),`guide exposes ${acronym}`);
  }
  for(const phrase of ['BẠN LÀM GÌ?','CLA XỬ LÝ GÌ?','BẠN NHẬN ĐƯỢC']) assert.ok(circuit.includes(phrase),phrase);
  assert.match(guide,/Đi theo 4 chặng/);
});

test('CP76: the About page and module map can still explain the six branded workspaces',()=>{
  const map=read('src/components/common/ModuleClusterGrid.tsx');
  const about=read('src/page/main/AboutPage.tsx');
  for(const name of Object.values(mapBrandNames)) assert.ok(map.includes(name),`module map missing ${name}`);
  for(const name of Object.values(aboutBrandNames)) assert.ok(about.includes(name),`About page missing ${name}`);
});
