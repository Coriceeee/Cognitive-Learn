import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { planRouteExperience } from '../src/lib/routeExperience.ts';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path,root), 'utf8');
const python = read('tools/cp68_student_ux_e2e.py');

describe('CP68: production honesty and student SPA UX', () => {
  it('Back to a different module restores scroll but moves keyboard focus', () => {
    assert.deepEqual(planRouteExperience('/pulse/actions','/orion/roadmap','pop'),
      {scroll:'preserve',anchor:null,focusContent:true});
    assert.deepEqual(planRouteExperience('/haven','/lumen#overview','pop'),
      {scroll:'anchor',anchor:'overview',focusContent:true});
  });
  it('Back after changing only a filter does not steal focus or scroll', () => {
    assert.deepEqual(planRouteExperience('/atlas/sources?year=2025','/atlas/sources?year=2026','pop'),
      {scroll:'preserve',anchor:null,focusContent:false});
    assert.deepEqual(planRouteExperience('/atlas/sources?year=2025#part1','/atlas/sources?year=2025#part2','pop'),
      {scroll:'anchor',anchor:'part2',focusContent:false});
  });
  it('push and replace continue to focus new routes and go to top', () => {
    assert.deepEqual(planRouteExperience('/student','/atlas','push'),
      {scroll:'top',anchor:null,focusContent:true});
    assert.deepEqual(planRouteExperience('/student','/atlas','replace'),
      {scroll:'top',anchor:null,focusContent:true});
  });
  it('real React browser QA requires synthetic account consent', () => {
    assert.match(python, /I_USE_SYNTHETIC_QA_ACCOUNTS/);
    assert.match(python, /CLA_E2E_STUDENT_EMAIL/);
    assert.match(python, /CLA_E2E_STUDENT_PASSWORD/);
    assert.match(python, /--screenshots/);
  });
  it('QA origin is restricted to loopback and verifies Firebase project marker', () => {
    assert.match(python, /checked_origin\(origin\)/);
    assert.match(python, /SAFE_LOOPBACK/);
    assert.match(python, /qa_preflight\(origin, project_id/);
    assert.match(python, /local Firebase QA\s+project/i);
  });
  it('QA checks six core workspaces and the linked evidence workspace at desktop, tablet and mobile sizes', () => {
    assert.match(python, /CORE_WORKSPACES = \(/);
    for (const item of [
      "('ORIGO', '/origo', 'seed')",
      "('NOESIS', '/noesis', 'lumen')",
      "('ATLAS', '/atlas/recommendations', 'atlas')",
      "('PRONOIA', '/pronoia/inputs', 'orion')",
      "('PRAXIS', '/praxis', 'pulse')",
      "('HAVEN', '/haven', 'haven')",
    ]) assert.ok(python.includes(item), item);
    assert.match(python, /EVIDENCE_WORKSPACES = \(/);
    assert.match(python, /'EVIDENTIA', '\/evidentia'/);
    assert.match(python, /cla-student-journey-v2__grid > li/);
    assert.match(python, /cla-student-intent__grid > a/);
    assert.match(python, /cla-guided-workspace\[data-module=/);
    assert.match(python, /click_paths = \(/);
    assert.match(python, /li:nth-child\(1\) a\[href="\/origo\/profile"\]/);
    assert.match(python, /data-intent="explore"/);
    assert.match(python, /data-intent="plan"/);
    assert.match(python, /page\.wait_for_url\(origin \+ route/);
    assert.match(python, /EXPECTED_CASES = len\(VIEWPORTS\) \* \(1 \+ 3 \+/);
    assert.match(python, /safe_error_detail/);
    assert.ok(python.includes("VIEWPORTS = ((1280, 800), (768, 1024), (390, 844))"));
    assert.doesNotMatch(python, /cla-circuit|window\.__cp68DocumentProof/);
  });
  it('rejects unapproved public origins before touching any QA credentials', () => {
    const process = spawnSync('python', ['tools/cp68_student_ux_e2e.py', '--base-url', 'https://example.com', '--project-id', 'cla-qa-synthetic', '--preflight',
      '--report', 'reports/cp68/test-preflight-status.json'], {
      cwd: new URL('.',root), encoding: 'utf8', timeout: 20000,
    });
    assert.equal(process.status, 2, 'preflight must reject a public origin even if dependencies are installed');
    const report = JSON.parse(read('reports/cp68/test-preflight-status.json'));
    assert.equal(report.status, 'BLOCKED');
    assert.deepEqual(report.checks, []);
    assert.equal(report.reasonType, 'ValueError');
  });
  it('does not advertise dark-mode full website as validated', () => {
    const html=read('index.html');
    assert.match(html,/data-theme.*light/);
    assert.doesNotMatch(python,/dark.mode.*PASS/i);
  });
});
