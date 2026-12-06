import test from 'node:test';
import assert from 'node:assert/strict';
import {
  stageAdmissionGoal,
  readAdmissionGoal,
  clearAdmissionGoal,
} from '../src/lib/admissionGoalHandoff.ts';

const valid = {
  majorName: 'Công nghệ thông tin',
  universityName: 'Trường A',
  majorCode: '7480201',
  year: 2026,
};

test('CP124 rejects malformed runtime payloads without throwing or leaving a previous handoff active', () => {
  const invalid = [
    null,
    undefined,
    [],
    'not-an-object',
    42,
    {},
    { ...valid, majorName: null },
    { ...valid, majorName: 42 },
    { ...valid, universityName: false },
    { ...valid, majorCode: {} },
    { ...valid, year: '2026' },
    { ...valid, year: 2026.5 },
    { ...valid, year: 1999 },
    { ...valid, year: 2101 },
    { ...valid, year: Number.NaN },
    { ...valid, year: Number.POSITIVE_INFINITY },
  ];
  for (const payload of invalid) {
    clearAdmissionGoal();
    assert.doesNotThrow(() => {
      assert.equal(stageAdmissionGoal('student-A', payload, 100), false);
    });
    assert.equal(readAdmissionGoal('student-A', 101), null);
  }
});

test('CP124 rejects malformed owners and unsafe clock values', () => {
  for (const uid of ['', '   ', 'x'.repeat(129), null, 7]) {
    assert.equal(stageAdmissionGoal(uid, valid, 100), false);
    assert.equal(readAdmissionGoal('student-A', 101), null);
  }
  for (const now of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.MAX_VALUE]) {
    assert.equal(stageAdmissionGoal('student-A', valid, now), false);
    assert.equal(readAdmissionGoal('student-A', 101), null);
  }
});

test('CP124 normalizes Unicode and whitespace, bounds fields by code points, and copies only approved fields', () => {
  const payload = {
    majorName: '  Công nghệ\n  thông tin  ',
    universityName: '  Trường\u0000 A  ',
    majorCode: '  7480201  ',
    year: 2026,
    score: 29.5,
    eligibility: true,
    arbitrary: { private: 'not transferred' },
  };
  assert.equal(stageAdmissionGoal('student-A', payload, 100), true);
  assert.deepEqual(readAdmissionGoal('student-A', 101), {
    majorName: 'Công nghệ thông tin',
    universityName: 'Trường A',
    majorCode: '7480201',
    year: 2026,
  });
  clearAdmissionGoal();

  assert.equal(stageAdmissionGoal('student-A', {
    ...valid,
    majorName: '😀'.repeat(125),
    universityName: 'U'.repeat(130),
    majorCode: 'C'.repeat(35),
  }, 100), true);
  const bounded = readAdmissionGoal('student-A', 101);
  assert.equal(Array.from(bounded.majorName).length, 120);
  assert.equal(Array.from(bounded.universityName).length, 120);
  assert.equal(Array.from(bounded.majorCode).length, 30);
  clearAdmissionGoal();
});

test('CP124 a malformed replacement clears a previously valid pending handoff (fail-closed behavior)', () => {
  assert.equal(stageAdmissionGoal('student-A', valid, 100), true);
  assert.deepEqual(readAdmissionGoal('student-A', 101), valid);
  assert.equal(stageAdmissionGoal('student-A', { ...valid, year: 2026.2 }, 102), false);
  assert.equal(readAdmissionGoal('student-A', 103), null);
});
