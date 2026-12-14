import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  readAtlasAspirationDraft,
  writeAtlasAspirationDraft,
  clearAtlasAspirationDraft,
  clearAtlasAspirationDraftOnOwnerChange,
} from '../src/lib/atlasAspirationDraftSession.ts';

const uid = 'cp125-student-A';
const otherUid = 'cp125-student-B';
const make = (n=1) => ({
  id: 'manual-' + n,
  universityName: 'Trường ' + n,
  majorName: 'Ngành ' + n,
  majorCode: '748020' + n,
  year: 2026,
  teacherTraining: false,
  origin: 'student_entered',
  sourceUrl: null,
  combinations: ['A00'],
});
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('CP125 restores the same student draft across route-level component unmounts within the active browser session', () => {
  clearAtlasAspirationDraft();
  const items = [make(1), make(2)];
  assert.equal(writeAtlasAspirationDraft(uid, items, 100), true);
  const restored = readAtlasAspirationDraft(uid, 101);
  assert.deepEqual(restored, items);
  restored[0].combinations.push('MUTATED');
  assert.deepEqual(readAtlasAspirationDraft(uid, 102), items, 'read returns a defensive copy');
  clearAtlasAspirationDraft();
});

test('CP125 isolates the active worksheet by Firebase UID and clears it when a different account reads', () => {
  clearAtlasAspirationDraft();
  assert.equal(writeAtlasAspirationDraft(uid, [make()], 100), true);
  assert.deepEqual(readAtlasAspirationDraft(otherUid, 101), []);
  assert.deepEqual(readAtlasAspirationDraft(uid, 102), []);
});

test('CP125 expires after 30 minutes and fails closed on a backward clock', () => {
  clearAtlasAspirationDraft();
  assert.equal(writeAtlasAspirationDraft(uid, [make()], 100), true);
  assert.deepEqual(readAtlasAspirationDraft(uid, 100 + 30 * 60_000), []);
  assert.equal(writeAtlasAspirationDraft(uid, [make()], 200), true);
  assert.deepEqual(readAtlasAspirationDraft(uid, 199), []);
  clearAtlasAspirationDraft();
});

test('CP125 rejects invalid UID, clock, oversized lists and malformed choices', () => {
  for (const owner of ['', '   ', 'x'.repeat(129), null, 5]) {
    assert.equal(writeAtlasAspirationDraft(owner, [make()], 100), false);
  }
  for (const now of [Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_VALUE]) {
    assert.equal(writeAtlasAspirationDraft(uid, [make()], now), false);
  }
  assert.equal(writeAtlasAspirationDraft(uid, new Array(16).fill(make()), 100), false);
  for (const item of [null, {}, { ...make(), year: 2025 }, { ...make(), combinations: 'A00' }]) {
    assert.equal(writeAtlasAspirationDraft(uid, [item], 100), false);
  }
  assert.deepEqual(readAtlasAspirationDraft(uid, 101), []);
});

test('CP125 clears the previous owner on sign-out even after the ATLAS component has unmounted', () => {
  clearAtlasAspirationDraft();
  assert.equal(writeAtlasAspirationDraft(uid, [make()], 100), true);
  assert.equal(clearAtlasAspirationDraftOnOwnerChange(uid, null), true);
  assert.deepEqual(readAtlasAspirationDraft(uid, 101), []);
  assert.equal(clearAtlasAspirationDraftOnOwnerChange(null, null), false);
  assert.equal(clearAtlasAspirationDraftOnOwnerChange(null, otherUid), true);
});

test('CP125 owner-scoped clear cannot erase another account worksheet', () => {
  clearAtlasAspirationDraft();
  assert.equal(writeAtlasAspirationDraft(uid, [make()], 100), true);
  clearAtlasAspirationDraft(otherUid);
  assert.deepEqual(readAtlasAspirationDraft(uid, 101), [make()]);
  clearAtlasAspirationDraft(uid);
  assert.deepEqual(readAtlasAspirationDraft(uid, 102), []);
});

test('CP125 editor restores, persists changes in memory, and clears the draft on sign-out or account switch', () => {
  const ui = read('src/page/atlas/components/AtlasAspirationDraftEditor.tsx');
  assert.ok(ui.includes('onAuthStateChanged(auth,user=>'));
  assert.ok(ui.includes('readAtlasAspirationDraft(ownerUidRef.current)'));
  assert.ok(ui.includes('writeAtlasAspirationDraft(uid,next)'));
  assert.ok(ui.includes('clearAtlasAspirationDraft(ownerUidRef.current || undefined)'));
  assert.ok(ui.includes('commitItems(moveDraftChoice(items,item.id,-1))'));
  assert.ok(ui.includes('commitItems(removeDraftChoice(items,item.id))'));
  assert.ok(ui.includes('loadAtlasAspirationDraft(nextUid)'));
  assert.ok(ui.includes('saveAtlasAspirationDraft(uid,next,revisionRef.current)'));
  assert.ok(ui.includes('Bản nháp được lưu theo tài khoản'));
  assert.doesNotMatch(ui, /localStorage|sessionStorage|setDoc\(|addDoc\(/);
  const repository = read('src/lib/atlasAspirationDraftRepository.ts');
  assert.ok(repository.includes('getDocFromServer'));
  assert.ok(repository.includes('runTransaction'));
  assert.ok(repository.includes('atlas_aspiration_drafts'));
  const bridge = read('src/lib/atlasAspirationDraftAuthBridge.ts');
  assert.ok(ui.includes("import '../../../lib/atlasAspirationDraftAuthBridge'"));
  assert.ok(bridge.includes('onAuthStateChanged(auth,user=>') || bridge.includes('onAuthStateChanged(auth, user =>'));
  assert.ok(bridge.includes('clearAtlasAspirationDraftOnOwnerChange'));
    const store = read('src/lib/atlasAspirationDraftSession.ts');
  assert.match(store, /SESSION_TTL_MS = 30 \* 60_000/);
  assert.match(store, /active\.uid !== uid/);
});
