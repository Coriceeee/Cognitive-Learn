import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";

const root = new URL("../", import.meta.url);
const source = readFileSync(new URL("../src/lib/atlasAspirationDraftRepository.ts", import.meta.url), "utf8");
const store = new Map();
const auth = { currentUser: { uid: "student-A" } };
const firestore = {
  doc: (_db, collection, uid) => `${collection}/${uid}`,
  getDocFromServer: async key => ({
    exists: () => store.has(key),
    data: () => store.get(key),
  }),
  runTransaction: async (_db, callback) => {
    const writes = [];
    const transaction = {
      get: async key => ({ exists: () => store.has(key), data: () => store.get(key) }),
      set: (key, value) => writes.push([key, value]),
    };
    const result = await callback(transaction);
    for (const [key, value] of writes) store.set(key, value);
    return result;
  },
  serverTimestamp: () => ({ seconds: 1, nanoseconds: 0 }),
};
class DraftConflictError extends Error { constructor(){ super("conflict"); this.name="DraftConflictError"; } }
const compiled = ts.transpileModule(source, {
  fileName: "atlasAspirationDraftRepository.ts",
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const holder = { exports: {} };
new Function("module", "exports", "require", compiled)(holder, holder.exports, name => {
  if (name === "firebase/firestore") return firestore;
  if (name === "./firebase") return { auth, db: {} };
  if (name === "./draftRevision") return { DraftConflictError };
  throw new Error("Unexpected dependency: " + name);
});
const {loadAtlasAspirationDraft, saveAtlasAspirationDraft} = holder.exports;
const item = (overrides={}) => ({
  id: "manual-school-7480201", universityName: "Trường thử nghiệm",
  majorName: "Công nghệ thông tin", majorCode: "7480201", year: 2026,
  teacherTraining: false, origin: "student_entered", sourceUrl: null,
  combinations: ["A00"], ...overrides,
});

test("CP142 loads an empty, account-owned draft as revision zero", async () => {
  store.clear(); auth.currentUser = {uid:"student-A"};
  assert.deepEqual(await loadAtlasAspirationDraft("student-A"), {items:[],revision:0});
});

test("CP142 saves and restores the draft using an account-scoped revision", async () => {
  store.clear(); auth.currentUser = {uid:"student-A"};
  const revision = await saveAtlasAspirationDraft("student-A", [item()], 0);
  assert.equal(revision, 1);
  const restored = await loadAtlasAspirationDraft("student-A");
  assert.equal(restored.revision, 1);
  assert.deepEqual(restored.items, [item()]);
  assert.equal(store.get("atlas_aspiration_drafts/student-A").userId, "student-A");
});

test("CP142 compare-and-swap rejects stale writes and preserves the newer draft", async () => {
  store.clear(); auth.currentUser = {uid:"student-A"};
  await saveAtlasAspirationDraft("student-A", [item()], 0);
  await assert.rejects(saveAtlasAspirationDraft("student-A", [item({majorCode:"7480202"})], 0), DraftConflictError);
  const latest = await loadAtlasAspirationDraft("student-A");
  assert.equal(latest.items[0].majorCode, "7480201");
  assert.equal(latest.revision, 1);
});

test("CP142 refuses cross-account reads and writes", async () => {
  store.clear(); auth.currentUser = {uid:"student-A"};
  await saveAtlasAspirationDraft("student-A", [item()], 0);
  auth.currentUser = {uid:"student-B"};
  await assert.rejects(loadAtlasAspirationDraft("student-A"), /không còn thuộc tài khoản/);
  await assert.rejects(saveAtlasAspirationDraft("student-A", [item()], 1), /không còn thuộc tài khoản/);
});

test("CP142 rejects malformed, oversized and unsafe draft entries", async () => {
  store.clear(); auth.currentUser = {uid:"student-A"};
  await assert.rejects(saveAtlasAspirationDraft("student-A", Array.from({length:16},()=>item()), 0), /không hợp lệ/);
  await assert.rejects(saveAtlasAspirationDraft("student-A", [item({sourceUrl:"javascript:alert(1)"})], 0), /không hợp lệ/);
  await assert.rejects(saveAtlasAspirationDraft("student-A", [item({year:2027})], 0), /không hợp lệ/);
  store.set("atlas_aspiration_drafts/student-A", {
    userId:"student-A",schemaVersion:1,revision:1,
    data:{schema:"wrong",year:2026,entries:[item()]},
  });
  await assert.rejects(loadAtlasAspirationDraft("student-A"), /không đúng cấu trúc/);
});

test("CP142 Firestore candidate rules restrict draft owner, schema, year, count and revisions", () => {
  const rules = readFileSync(new URL("../firestore.rules.CANDIDATE_CP142", import.meta.url), "utf8");
  assert.match(rules, /match \/atlas_aspiration_drafts\/\{uid\}/);
  assert.match(rules, /allow get: if selfAcademicOwner\(uid\)/);
  assert.match(rules, /allow create: if ownerRecord\(uid\) && validDraftCreate\(\) && validAspirationDraftData\(\)/);
  assert.match(rules, /allow update: if ownerRecord\(uid\) && validDraftUpdate\(\) && validAspirationDraftData\(\)/);
  assert.match(rules, /data\.entries\.size\(\) <= 15/);
  assert.match(rules, /data\.year == 2026/);
});

test("CP142 editor loads from Firestore and reports persistent versus temporary status", () => {
  const ui = readFileSync(new URL("../src/page/atlas/components/AtlasAspirationDraftEditor.tsx", import.meta.url), "utf8");
  assert.match(ui, /loadAtlasAspirationDraft\(nextUid\)/);
  assert.match(ui, /saveAtlasAspirationDraft\(uid,next,revisionRef\.current\)/);
  assert.match(ui, /bản nháp được lưu theo tài khoản/i);
  assert.match(ui, /Không đồng bộ được bản nháp với tài khoản/);
  assert.match(ui, /exportJson/);
  assert.doesNotMatch(ui, /không tự ghi Firestore/);
});
