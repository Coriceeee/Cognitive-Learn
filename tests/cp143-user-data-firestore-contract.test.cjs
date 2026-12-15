'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');

test('CP143 makes Firestore the canonical store and distinguishes binary files',()=>{
  const policy=read('docs/CP143_FIRESTORE_USER_DATA_POLICY.md');
  assert.match(policy,/Firestore is the canonical source of truth/);
  assert.match(policy,/Binary in Firebase Storage/);
  assert.match(policy,/No localStorage or IndexedDB fallback may be reported as a saved user record/);
  assert.match(policy,/user-owned file metadata/);
});

test('CP143 exam reminders are loaded and saved only through Firestore',()=>{
  const board=read('src/components/student/ExamReminderBoard.tsx');
  const horizon=read('src/components/student/ExamHorizon.tsx');
  const repository=read('src/lib/examCalendarRepository.ts');
  assert.match(board,/watchExamCalendar\(owner/);
  assert.match(board,/saveExamCalendar\(owner,next,revisionRef\.current\)/);
  assert.match(horizon,/watchExamCalendar\(uid/);
  assert.doesNotMatch(board,/localStorage|indexedDB/);
  assert.doesNotMatch(horizon,/localStorage|indexedDB/);
  assert.match(repository,/runTransaction\(db/);
  assert.match(repository,/getDocFromServer/);
  assert.match(repository,/window\.localStorage\.removeItem\(key\)/);
});

test('CP143 guided-tour progress is restored from and saved to Firestore',()=>{
  const tour=read('src/components/common/StudentGuidedTour.tsx');
  const repository=read('src/lib/studentPreferencesRepository.ts');
  assert.match(tour,/watchStudentGuideState\(uid/);
  assert.match(tour,/saveStudentGuideState\(owner,next,revisionRef\.current\)/);
  assert.doesNotMatch(tour,/localStorage|indexedDB/);
  assert.match(repository,/student_preferences/);
  assert.match(repository,/runTransaction\(db/);
  assert.match(repository,/getDocFromServer/);
  assert.match(repository,/window\.localStorage\.removeItem\(key\)/);
});

test('CP143 Orion cannot downgrade a Firestore save to IndexedDB or local-only status',()=>{
  const hook=read('src/lib/useModuleDraft.ts');
  const page=read('src/page/orion/OrionPage.tsx');
  assert.match(hook,/runTransaction\(db/);
  assert.doesNotMatch(hook,/localOrionDraftStore|indexedDB|setStatus\("local"\)/);
  assert.doesNotMatch(page,/isLocalOnly|saveStatus.*local/);
  assert.match(page,/Đã lưu vào Firestore và đồng bộ với tài khoản của bạn/);
});

test('CP143 CLA Assistant persists every sent question and answer and restores the cloud history',()=>{
  const component=read('src/components/common/FloatingAdvisorChat.tsx');
  const repository=read('src/lib/advisorConversationRepository.ts');
  assert.match(component,/watchAdvisorConversation\(sessionUid/);
  assert.match(component,/createAdvisorTurn\(ownerUid,message,pageContext/);
  assert.match(component,/completeAdvisorTurn\(ownerUid,turnId/);
  assert.match(component,/clearAdvisorConversation\(owner/);
  assert.match(repository,/addDoc\(turnsFor\(uid\)/);
  assert.match(repository,/onSnapshot\(q/);
  assert.match(repository,/getDocsFromServer/);
  assert.match(repository,/writeBatch\(db\)/);
  assert.doesNotMatch(component,/setTurns\(current => \[\.\.\.current/);
});

test('CP143 Atlas legacy import deletes its browser copy only after server verification',()=>{
  const atlas=read('src/page/atlas/hooks/useAtlasKnowledge.ts');
  const start=atlas.indexOf('async function importLegacyAtlasData');
  const end=atlas.indexOf('\n  }',start)+4;
  const migration=atlas.slice(start,end);
  assert.ok(start>=0&&end>start);
  assert.match(migration,/await persist\(legacy\)/);
  assert.match(migration,/getDocFromServer/);
  assert.match(migration,/draftPayloadSignature\(saved\)!==draftPayloadSignature\(legacy\)/);
  assert.ok(migration.indexOf('getDocFromServer')<migration.indexOf('localStorage.removeItem'));
});

test('CP143 user data status screen covers the new durable Firestore domains',()=>{
  const status=read('src/page/seed/StudentStorageStatusPage.tsx');
  for(const collection of ['exam_calendars','student_preferences','advisor_conversations','companion_push_devices','atlas_aspiration_drafts','orion_drafts','pulse_drafts','haven_drafts','learning_profiles','student_transcripts','noesis_evidence_records','noesis_evidence_erasure_receipts','student_links','student_shared_reports'])
    assert.ok(status.includes(collection),collection);
  assert.match(status,/getDocFromServer/);
  assert.match(status,/getDocsFromServer/);
});

test('CP143 Firestore candidate defines all new user-data paths and isolated authorization tests',()=>{
  const rules=read('firestore.rules.CANDIDATE_CP143');
  const tests=read('tests/firestore.rules.cp143.test.mjs');
  for(const path of ['exam_calendars','student_preferences','advisor_conversations'])
    assert.ok(rules.includes(path),path);
  for(const id of ['P143-01','P143-04','P143-06','P143-08'])
    assert.ok(tests.includes(id),id);
  assert.match(rules,/allow list: if selfAcademicOwner\(uid\) && request\.query\.limit != null && request\.query\.limit <= 50/);
});


test('CP143 uses the canonical HAVEN product name in the module directory',()=>{
  const modules=read('src/data/moduleClusters.ts');
  const submodules=read('src/data/moduleSubmodules.ts');
  assert.match(modules,/name: "HAVEN"/);
  assert.match(submodules,/title: "HAVEN · Hỗ trợ tài chính"/);
  assert.doesNotMatch(modules,/name: "Haven Support"/);
  assert.doesNotMatch(submodules,/Haven · Công cụ tài chính cũ/);
});


test('CP143 student privacy controls are disabled unless both frontend gates are explicitly enabled',()=>{
  const page=read('src/page/seed/StudentStorageStatusPage.tsx');
  assert.match(page,/VITE_CLA_USER_DATA_EXPORT_ENABLED === "true"/);
  assert.match(page,/VITE_CLA_ACCOUNT_ERASURE_ENABLED === "true"/);
  assert.ok(page.includes('claExportStudentData'));
  assert.ok(page.includes('claDeleteStudentAccount'));
  assert.ok(page.includes('XÓA TÀI KHOẢN'));
  assert.ok(page.includes('window.confirm'));
  assert.ok(page.includes('signOut(auth)'));
});

test('CP143 push-device ownership is verified from Firestore and no durable browser storage remains',()=>{
  const push=read('src/lib/companionWebPush.ts');
  const companion=read('src/page/companion/DailyCompanionPage.tsx');
  const menu=read('src/components/common/UserMenu.tsx');
  const status=read('src/page/seed/StudentStorageStatusPage.tsx');
  assert.match(push,/getDocFromServer/);
  assert.match(push,/crypto\.subtle\.digest/);
  assert.match(push,/getSubscription\(\)/);
  assert.match(push,/companion_push_devices/);
  assert.doesNotMatch(push,/localStorage|sessionStorage|indexedDB/);
  assert.match(companion,/window\.sessionStorage\.getItem/);
  assert.match(companion,/window\.sessionStorage\.setItem/);
  assert.doesNotMatch(companion,/localStorage|indexedDB/);
  assert.match(menu,/disableCompanionWebPush\(auth\.currentUser\?\.uid\)/);
  assert.match(menu,/await disableCompanionWebPush\(noticeAccount\.current \?\? undefined\)/);
  assert.match(menu,/authInitialized\.current/);
  assert.match(menu,/await localPushOwner\(nextUid\)/);
  assert.match(status,/check:"current-push-device"/);
  assert.match(status,/isCurrentPushDeviceRegistered\(uid\)/);
});

test('CP143 inventories every browser persistence API and limits it to verified migration or transient UI',()=>{
  const sourceRoot=path.join(root,'src');
  const walk=directory=>fs.readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{
    const full=path.join(directory,entry.name);
    return entry.isDirectory()?walk(full):/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry.name)?[full]:[];
  });
  const files=walk(sourceRoot);
  const relative=full=>path.relative(root,full).split(path.sep).join('/');
  const local=files.filter(file=>/\blocalStorage\b/.test(fs.readFileSync(file,'utf8'))).map(relative).sort();
  const session=files.filter(file=>/\bsessionStorage\b/.test(fs.readFileSync(file,'utf8'))).map(relative).sort();
  const indexed=files.filter(file=>/\bindexedDB\b/i.test(fs.readFileSync(file,'utf8'))).map(relative).sort();
  assert.deepEqual(local,[
    'src/lib/examCalendarRepository.ts',
    'src/lib/studentPreferencesRepository.ts',
    'src/page/atlas/hooks/useAtlasKnowledge.ts',
  ]);
  assert.deepEqual(session,[
    'src/components/student/ExamReminderBoard.tsx',
    'src/page/companion/DailyCompanionPage.tsx',
    'src/page/seed/StudentPage.tsx',
    'src/page/seed/StudentProfilePage.tsx',
  ]);
  assert.deepEqual(indexed,[]);
});



test('CP143 does not present an unreadable exam calendar as empty and offers a safe retry',()=>{
  const board=read('src/components/student/ExamReminderBoard.tsx');
  const repository=read('src/lib/examCalendarRepository.ts');
  assert.ok(board.includes('storageStatus === "error"'));
  assert.ok(board.includes('storageStatus === "ready"'));
  assert.ok(board.includes('Không thể xác minh lịch thi trên máy chủ'));
  assert.ok(board.includes('Thử tải lại'));
  assert.ok(repository.includes('Firestore từ chối đọc lịch thi'));
  assert.ok(!repository.includes('Firestore chưa cấp quyền lưu lịch thi'));
  assert.ok(repository.includes('Firestore từ chối ghi lịch thi cũ'));
  assert.ok(board.includes('Firestore từ chối lưu lịch thi.'));
});
test('CP164 floating assistant reserves desktop workspace width when open',()=>{
  const css=read('src/styles/22-cla-chat-readability.css');
  assert.ok(css.includes('@media (min-width: 1440px)'));
  assert.ok(css.includes('.app-root:has(.cla-chat-panel) .app-content'));
  assert.ok(css.includes('width: calc(100% - 430px)'));
});


test('CP143 Rules release config is isolated from the Hosting-only Firebase config',()=>{
  const release=JSON.parse(read('firebase.rules.cp143.json'));
  const hosting=JSON.parse(read('firebase.json'));
  assert.equal(release.firestore.rules,'firestore.rules.CANDIDATE_CP143');
  assert.equal(hosting.firestore,undefined);
});
