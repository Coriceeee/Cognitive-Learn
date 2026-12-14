'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const page=fs.readFileSync('src/page/orion/OrionPage.tsx','utf8');
const curriculum=fs.readFileSync('src/page/seed/services/transcriptData.ts','utf8');
const seedPage=fs.readFileSync('src/page/seed/StudentProfilePage.tsx','utf8');

test('PRONOIA derives its displayed subject list from the verified ORIGO transcript',()=>{
  assert.match(page,/buildOrionSubjectCatalog\(\{/);
  assert.match(page,/transcriptOwnerUid: transcript\.userId/);
  assert.match(page,/transcriptStatus: transcript\.status/);
  assert.match(page,/currentSubjects: transcript\.data\?\.currentSubjects \?\? null/);
  assert.doesNotMatch(page,/transcript\.status !== "ready"/);
  assert.match(page,/activeSubjectKeys\.map/);
  assert.doesNotMatch(page,/const subjectLabels: Record<ScoreKey/);
  assert.doesNotMatch(page,/Orion hiện hỗ trợ sáu môn/);
  assert.match(curriculum,/const currentSubjects = subjects;/);
});

test('PRONOIA keeps legacy draft keys while supporting ORIGO subjects outside the old six-subject list',()=>{
  const catalog = fs.readFileSync("src/lib/orionSeedSubjectCatalog.ts","utf8");
  assert.match(catalog,/"Ngữ văn": "literature"/);
  assert.match(catalog,/"Tiếng Anh": "english"/);
  assert.match(catalog,/return LEGACY_SUBJECT_KEYS\[subject\] \?\? `seed:\$\{subject\}`/);
  assert.match(page,/value=\{scores\[key\] \?\? ""\}/);
  assert.match(page,/value=\{targets\[key\] \?\? ""\}/);
  assert.match(page,/readNumber\(scores\[key\] \?\? "", 0, 10\)/);
  assert.match(page,/readNumber\(targets\[key\] \?\? "", 0, 10\)/);
  const validation = fs.readFileSync("src/lib/inputValidation.ts", "utf8");
  assert.match(validation,/typeof value !== "string" \|\| value\.trim\(\) === ""/);
});

test('PRONOIA score prefill is mapped from ORIGO transcript subjects, not a fixed six-subject map',()=>{
  assert.match(page,/getLatestSubjectGrades\(transcript\.data\)/);
  assert.match(page,/for \(const grade of supportedGrades\)/);
  assert.match(page,/getOrionSubjectKey\(grade\.subject\)/);
  assert.match(page,/seedSubjectsSnapshot/);
});

test('ORIGO locks the chosen four electives and foreign language after the first saved curriculum',()=>{
  assert.match(seedPage,/lockedElectives !== null \|\| !profileReady/);
  assert.match(seedPage,/lockedForeignLanguage !== null/);
  assert.match(seedPage,/electiveSelectionLocked:\s*true/);
  assert.match(seedPage,/setLockedElectives\(\[\.\.\.selectedElectives\]\)/);
  assert.match(seedPage,/setLockedForeignLanguage\(profile\.foreignLanguage\)/);
});

test("PRONOIA explains the stable ORIGO curriculum without implying the exam pair is locked", () => {
  const page = fs.readFileSync("src/page/orion/OrionPage.tsx", "utf8");
  assert.match(page, /môn học đã được xác minh từ hồ sơ ORIGO/);
  assert.match(page, /Tổ hợp môn đã xác nhận sẽ được khóa sau lần lưu hồ sơ đầu tiên/);
  assert.doesNotMatch(page, /Khi thay đổi môn học tại ORIGO, danh sách này sẽ tự cập nhật/);
});
