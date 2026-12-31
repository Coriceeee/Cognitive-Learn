const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");

test("CP130 has one first-use welcome and a guide for every current student workspace", () => {
  const source = read("src/components/common/StudentGuidedTour.tsx");
  for (const id of ["origo", "noesis", "atlas", "pronoia", "evidentia", "praxis", "haven"]) {
    assert.ok(source.includes(id), id);
  }
  assert.match(source, /welcomeSeen/);
  assert.match(source, /HƯỚNG DẪN LẦN ĐẦU/);
  assert.match(source, /Tìm ngành phù hợp, chọn trường có căn cứ/);
  assert.match(source, /phương thức tuyển sinh/);
  assert.match(source, /kế hoạch hướng tới nguyện vọng/);
  assert.match(source, /không cần biết tên các phân hệ/i);
  assert.match(source, /Cognitive Learn AI \(CLA\) là hệ thống hỗ trợ học sinh THPT/);
  assert.match(source, /Bỏ qua hướng dẫn, đến nội dung/);
  assert.match(source, /friendlyGuideError/);
});

test("legacy routes resolve to the correct canonical module guide without creating extra modules", () => {
  const source = read("src/components/common/StudentGuidedTour.tsx");
  assert.ok(source.includes("origo|student"));
  assert.ok(source.includes("noesis|lumen"));
  assert.ok(source.includes("atlas|study-abroad"));
  assert.ok(source.includes('/^\\/haven(\\/|$)/'));
  assert.ok(source.includes("pronoia|orion"));
  assert.ok(source.includes("praxis|pulse"));
  assert.match(source, /brand: "HAVEN"/);
  assert.doesNotMatch(source, /brand: "SEED"|brand: "LUMEN"|brand: "ORION"|brand: "PULSE"/);
});

test("guide state is UID-scoped and persisted to Firestore with revision control", () => {
  const source = read("src/components/common/StudentGuidedTour.tsx");
  const repository = read("src/lib/studentPreferencesRepository.ts");
  assert.match(source, /watchStudentGuideState\(uid/);
  assert.match(source, /saveStudentGuideState\(owner,next,revisionRef\.current\)/);
  assert.match(source, /permanentlyDisabled/);
  assert.match(source, /Không tự mở hướng dẫn lần sau/);
  assert.match(source, /type="checkbox" checked={hideFutureGuide}/);
  assert.match(source, /cla:open-module-guide/);
  assert.match(repository, /student_preferences/);
  assert.match(repository, /getDocFromServer/);
  assert.doesNotMatch(source, /localStorage|indexedDB/);
});

test("automatic guidance ends only after every configured student workspace was visited and acknowledged", () => {
  const source = read("src/components/common/StudentGuidedTour.tsx");
  assert.match(source, /ALL_MODULES\.every\(module => visitedModules\.includes\(module\) && state\.seenModuleGuides\.includes\(module\)\)/);
  assert.match(source, /ALL_MODULES\.every\(item => state\.visitedModules\.includes\(item\) && seenModuleGuides\.includes\(item\)\)/);
  assert.match(source, /Đã hiểu, tiếp tục/);
});

test("every primary workspace exposes a manual help entry and App mounts the shared guide inside the authenticated profile provider", () => {
  const app = read("src/App.tsx");
  const nav = read("src/components/common/ModuleSectionNav.tsx");
  assert.match(app, /<StudentGuidedTour path=\{path\} \/>/);
  assert.match(nav, /cla:open-module-guide/);
  assert.match(nav, /Hướng dẫn/);
});

test("guide supports mobile, keyboard dismissal and reduced motion", () => {
  const source = read("src/components/common/StudentGuidedTour.tsx");
  const css = read("src/styles/69-cla-guided-onboarding.css");
  assert.match(source, /aria-modal="true"/);
  assert.match(source, /event\.key === "Escape"/);
  assert.match(css, /@media\(max-width:620px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test("welcome choices save the guide state before navigating and expose persistence failures", () => {
  const source = read("src/components/common/StudentGuidedTour.tsx");
  const css = read("src/styles/69-cla-guided-onboarding.css");
  assert.match(source, /event => \{ event\.preventDefault\(\); void finishWelcome\("\/origo\/profile\?guided=1"\); \}/);
  assert.match(source, /event => \{ event\.preventDefault\(\); void finishWelcome\("\/atlas\/recommendations"\); \}/);
  assert.match(source, /event => \{ event\.preventDefault\(\); void finishWelcome\("\/atlas\/study-abroad"\); \}/);
  assert.match(source, /storageError && <p className="cla-guided-tour-error" role="alert">/);
  assert.match(css, /\.cla-guided-tour-error/);
});
