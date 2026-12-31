import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { vocationalRows as legacyRows, vocationalMeta as legacyMeta } from '../src/data/vocationalDirectoryCP153.ts';
import { loadVocationalDirectoryCP153 } from '../src/data/loadVocationalDirectoryCP153.ts';

test('CP153 split loader preserves every source record, order, metadata and review status', async () => {
  const loaded = await loadVocationalDirectoryCP153();
  assert.equal(loaded.vocationalRows.length, 1897);
  assert.deepEqual(loaded.vocationalRows, legacyRows);
  assert.deepEqual(loaded.vocationalMeta, legacyMeta);
  assert.equal(loaded.vocationalRows.filter(row => row.source === 'HCM_GDNN').length, 180);
  assert.equal(loaded.vocationalRows.filter(row => row.source === 'QCVN2025').length, 1717);
  assert.equal(new Set(loaded.vocationalRows.map(row => row.id)).size, 1897);
  assert.ok(loaded.vocationalRows.every(row => row.reviewStatus === 'PENDING_REVIEW' && row.admissionEligibility === null));
});

test('CP153 browser data modules are independently small enough to avoid a monolithic chunk', () => {
  for (const name of ['part-01.ts', 'part-02.ts', 'part-03.ts', 'part-04.ts']) {
    const path = new URL('../src/data/vocationalCP153/' + name, import.meta.url);
    assert.ok(statSync(path).size < 300_000, name + ' exceeds the 300 kB source budget');
  }
});

test('Admin audit and advisor chat use lazy entrypoints instead of joining the initial application bundle', () => {
  const app = readFileSync('src/App.tsx', 'utf8');
  const admin = readFileSync('src/page/nexus/AdminPage.tsx', 'utf8');
  const panel = readFileSync('src/page/nexus/KnowledgeBaseAuditPanel.tsx', 'utf8');
  const identity = readFileSync('src/page/nexus/NationalIdentityReviewPanel.tsx', 'utf8');
  const vocational = readFileSync('src/page/nexus/VocationalAuditCP153.tsx', 'utf8');
  assert.match(app, /lazy\(\(\) => import\("\.\/components\/common\/FloatingAdvisorChat"\)\)/);
  assert.match(admin, /lazy\(\(\) => import\("\.\/KnowledgeBaseAuditPanel"\)\)/);
  assert.match(panel, /lazy\(\(\) => import\("\.\/NationalIdentityReviewPanel"\)\)/);
  assert.match(panel, /lazy\(\(\) => import\("\.\/VocationalAuditCP153"\)\)/);
  assert.match(identity, /loadVocationalDirectoryCP153/);
  assert.doesNotMatch(identity, /from ['"]\.\.\/\.\.\/data\/vocationalDirectoryCP153/);
  assert.match(vocational, /loadVocationalDirectoryCP153/);
  assert.doesNotMatch(vocational, /from ['"]\.\.\/\.\.\/data\/vocationalDirectoryCP153/);
});
