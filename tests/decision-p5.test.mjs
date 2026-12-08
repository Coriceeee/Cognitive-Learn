import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { groupPulseMissingActions } from '../src/lib/pulseMissingActions.ts';
import { derivePulseLinkedSignals } from '../src/lib/pulseLinkedSourceModel.ts';
import { getStudentSubmodules } from '../src/data/moduleSubmodules.ts';
import { planGuidedNavigation } from '../src/lib/moduleWayfinding.ts';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('groups missing signals by identical destination, preserving all reasons',()=>{
 const signals=derivePulseLinkedSignals({}); const before=JSON.stringify(signals);
 const groups=groupPulseMissingActions(signals,false,[]);
 assert.equal(groups.length,6); assert.equal(groups.find(g=>g.href==='/origo/profile').items.length,2);
 assert.equal(groups.find(g=>g.href==='/noesis').items.length,2);
 assert.deepEqual(groups.flatMap(g=>g.items.map(i=>i.key)).sort(),signals.map(i=>i.key).sort());
 assert.equal(JSON.stringify(signals),before);
});
test('does not collapse different routes belonging to the same module',()=>{
 const g=groupPulseMissingActions(derivePulseLinkedSignals({}),false,[]);
 assert.ok(g.some(x=>x.href==='/noesis/history'));assert.ok(g.some(x=>x.href==='/atlas/sources'));
});
test('observed zero is not missing; ready inputs do not produce action',()=>{
 const rows=derivePulseLinkedSignals({seedRecord:{studyHoursPerWeek:0,planCompletionRate:0},lumenScore:0});
 const missing=groupPulseMissingActions(rows,false,[]).flatMap(g=>g.items);
 assert.ok(!missing.some(i=>['seed-hours','seed-plan','lumen-current'].includes(i.key)));
 assert.deepEqual(groupPulseMissingActions(rows.map(r=>({...r,value:0})),false,[]),[]);
});
test('pending or failed sync never generates missing-input recommendations',()=>{
 const rows=derivePulseLinkedSignals({});assert.deepEqual(groupPulseMissingActions(rows,true,[]),[]);
 assert.deepEqual(groupPulseMissingActions(rows,false,['permission-denied']),[]);
 assert.deepEqual(groupPulseMissingActions(rows,true,['offline']),[]);
});
test('Atlas keeps its three-step journey, without redundant start buttons',()=>{
 const atlas=read('src/page/atlas/AtlasPage.tsx'),journey=read('src/page/atlas/components/AtlasEvidenceJourney.tsx');
 assert.ok(!atlas.includes('<a className="cla-study-jump" href="/atlas/subjects"'));
 assert.ok(!journey.includes('<a href="/atlas/subjects" className="cla-ux-heading-action"'));
 assert.ok(journey.includes('name: "Chọn tổ hợp và nguyện vọng"'));
 assert.ok(journey.includes('href: "/atlas/subjects#atlas-nguyen-vong-nhap"'));
 assert.equal(journey.split('step: "').length-1,3);
 assert.ok(atlas.includes('view === "/atlas/recommendations" && <AtlasProgramDiscoveryPanel'));
 assert.ok(atlas.includes('view === "/atlas/recommendations"'));
 assert.ok(atlas.includes('href="/pronoia/scenarios"'));
 assert.ok(atlas.includes('view === "/atlas/library" && isAdmin && <>'));
});
test('Pulse actions display verified missing groups and distinguish loading, errors, success',()=>{
 const s=read('src/page/pulse/PulsePage.tsx');
 assert.ok(s.includes('groupPulseMissingActions(linked.signals, linked.loading, linked.errors)'));
 assert.ok(s.includes('linked.loading && <p role="status">Đang xác minh'));
 assert.ok(s.includes('linked.errors.length > 0 && <div role="alert">'));
 assert.ok(s.includes('!linked.loading && linked.errors.length === 0 && linked.ready===linked.signals.length'));
 assert.ok(s.includes('group.items.map(item=>'));
 assert.ok(s.includes('view === "/pulse/checkin" && <ClosedLoopPanel'));
});
test('navigation remains bounded, accessible, and every implemented path is preserved',()=>{
 const homes={seed:'/origo',lumen:'/noesis',atlas:'/atlas',orion:'/pronoia',pulse:'/praxis',haven:'/haven'};
 for(const [key,home] of Object.entries(homes)){
  const sections=getStudentSubmodules(key);const paths=sections.filter(x=>x.href&&x.href!==home&&x.status!=='planned').map(x=>x.href);
  const limit=['pulse','haven'].includes(key)?2:3;
  for(const current of [home,...paths]){
   const plan=planGuidedNavigation(sections,home,current,limit);assert.ok(plan.featured.length<=limit);
   assert.deepEqual([...plan.featured,...plan.more].map(x=>x.href).sort(),paths.slice().sort());
   if(current!==home)assert.ok(plan.featured.some(x=>x.href===current));
  }
 }
 const s=read('src/components/common/ModuleSectionNav.tsx');
 assert.ok(s.includes('<details className="cla-guided-more" key={currentPath}>'));
 assert.ok(s.includes('aria-current='));
});
