import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {canPrefillFromVerifiedTranscript} from "../src/lib/transcriptPrefillEligibility.ts";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const hook=read("src/lib/useModuleDraft.ts");
const page=read("src/page/orion/OrionPage.tsx");

test("Orion user drafts are Firestore-only; no IndexedDB fallback can report a save",()=>{
  assert.match(hook,/onSnapshot\(doc\(db, collections\[moduleName\], user\.uid\)/);
  assert.match(hook,/runTransaction\(db/);
  assert.doesNotMatch(hook,/localOrionDraftStore|indexedDB|status === "local"|setStatus\("local"\)/);
  assert.doesNotMatch(page,/isLocalOnly|saveStatus.*local/);
});

test("Firestore permission or connectivity errors remain visible and never downgrade to local storage",()=>{
  assert.match(hook,/Firestore Rules đang từ chối ghi/);
  assert.match(hook,/Không thể tải dữ liệu đã lưu/);
  assert.doesNotMatch(hook,/writeLocalOrionDraft|readLocalOrionDraft|canUseLocalOrionDraftFallback/);
});

test("Orion saves are accepted only from server-confirmed ready or empty states",()=>{
  assert.match(hook,/status !== "ready" && status !== "empty"/);
  assert.match(page,/saveStatus !== "ready" && saveStatus !== "empty"/);
  assert.match(page,/Đã lưu vào Firestore và đồng bộ với tài khoản của bạn/);
});

test("Verified transcript prefill requires a server-confirmed draft state",()=>{
  const state={
    draftOwnerUid:"student-a",transcriptOwnerUid:"student-a",
    draftStatus:"empty",transcriptStatus:"ready",
    seededOwnerUid:null,hasSupportedGrades:true,hasLocalEdits:false,
  };
  assert.equal(canPrefillFromVerifiedTranscript(state),true);
  assert.equal(canPrefillFromVerifiedTranscript({...state,transcriptOwnerUid:"student-b"}),false);
  assert.equal(canPrefillFromVerifiedTranscript({...state,draftStatus:"local"}),false);
});

test("Orion status UI never advertises an IndexedDB-only save state",()=>{
  const ui=read("src/lib/moduleUiStatus.ts");
  assert.doesNotMatch(ui,/IndexedDB|Chỉ lưu trên thiết bị|status === ['"]local['"]/);
});

