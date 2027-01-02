import test from 'node:test';
import assert from 'node:assert/strict';
import { officialScholarships, searchScholarships, scholarshipCountryOptions } from '../src/data/officialScholarships.ts';
import { officialUniversities, findOfficialUniversities, admissionYears, admissionYearOptions, admissionCoverageYears, getAdmissionYearStatus } from '../src/data/officialAdmissionSources.ts';

test('P1 source provenance: no duplicate scholarship IDs, source URLs and conditions present', () => {
  const originalIds = ['nus-asean','nus-international','nus-st','ntu-nanyang','mext-ug-2027','gks-ug-2026','melbourne-undergraduate'];
  const expandedIds = ['utoronto-pearson','ubc-international-scholars','ubc-imes','sciencespo-boutmy','aalto-excellence','ucl-global-undergraduate'];
  assert.equal(officialScholarships.length, 13);
  assert.deepEqual(officialScholarships.map(item => item.id).sort(), [...originalIds,...expandedIds].sort());
  assert.equal(new Set(officialScholarships.map(item => item.id)).size, officialScholarships.length);
  assert.deepEqual([...scholarshipCountryOptions].sort(), ['AU','CA','FI','FR','GB','JP','KR','SG']);
  for (const item of officialScholarships) {
    assert.ok(item.sourceUrl.startsWith('https://'));
    assert.equal(item.level, 'Cử nhân');
    assert.equal(item.reviewedDate, originalIds.includes(item.id) ? '2026-11-11' : '2027-01-02');
    assert.ok(item.conditions.length >= 2);
    assert.ok(item.documentChecks.length >= 2);
    assert.ok(item.intakeNote.length >= 25);
    assert.ok(item.credentialNote.length >= 25);
    assert.ok(['archive-cycle','check-cycle'].includes(item.availability));
    assert.ok(!('probability' in item));
  }
});

test('P1 scholarship search filters by country and label without claiming eligibility', () => {
  assert.equal(searchScholarships('').length, 13);
  assert.equal(searchScholarships('', 'SG').length, 4);
  assert.equal(searchScholarships('', 'KR').length, 1);
  assert.deepEqual(searchScholarships('', 'CA').map(item => item.id).sort(), ['ubc-imes','ubc-international-scholars','utoronto-pearson']);
  assert.deepEqual(searchScholarships('', 'FI').map(item => item.id), ['aalto-excellence']);
  assert.deepEqual(searchScholarships('', 'FR').map(item => item.id), ['sciencespo-boutmy']);
  assert.deepEqual(searchScholarships('', 'GB').map(item => item.id), ['ucl-global-undergraduate']);
  assert.equal(searchScholarships('MEXT').length, 1);
  assert.equal(searchScholarships('does-not-exist').length, 0);
});

test('P1 Atlas provenance distinguishes historical records from the 2027 tracking slot', () => {
  assert.equal(officialUniversities.length, 36);
  const yearRecords = officialUniversities.flatMap(item => item.years);
  assert.equal(yearRecords.length, 61);
  assert.equal(officialUniversities.filter(item => item.years.length === 3).length, 12);
  assert.equal(admissionYears.length, 3);
  assert.deepEqual(admissionYearOptions, [2027, 2026, 2025, 2024]);
  assert.deepEqual(admissionCoverageYears, [2026, 2025, 2024, 2027]);
  assert.equal(getAdmissionYearStatus(2027).sourceCount, 0);
  assert.equal(getAdmissionYearStatus(2027).status, 'NO_VERIFIED_SOURCE_IN_REGISTRY');
  const ids = new Set();
  for (const school of officialUniversities) {
    assert.ok(!ids.has(school.id)); ids.add(school.id);
    const years = new Set(school.years.map(item => item.year));
    assert.equal(years.size, school.years.length);
    assert.ok(school.years.every(item => item.schemeUrl.startsWith('https://')));
  }
  for (const id of ['uet','uel','ueh']) {
    assert.deepEqual(officialUniversities.find(item => item.id === id)?.years.map(item => item.year), [2026]);
  }
  assert.ok(findOfficialUniversities('Đại học Công nghệ', 2026).some(item => item.id === 'uet'));
  assert.ok(findOfficialUniversities('Kinh tế', 2026).some(item => item.id === 'uel'));
  assert.equal(findOfficialUniversities('Đại học Công nghệ', 2024).some(item => item.id === 'uet'), false);
});
