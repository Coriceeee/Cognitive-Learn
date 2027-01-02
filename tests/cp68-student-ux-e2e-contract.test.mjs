import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const runner = read('tools/cp68_student_ux_e2e.py').replace(/\r\n/g, '\n');
const harness = read('tools/cp31_browser_qa_emulator.mjs');
const workflow = read('.github/workflows/cla-decision-roadmap.yml');

test('CP68 checks the current always-visible student journey, seven module guides and CLA Assistant on desktop/mobile', () => {
  assert.match(runner, /cla-student-journey-v2__grid > li/);
  assert.match(runner, /allStagesVisible/);
  assert.match(runner, /cla-student-intent__grid > a/);
  for (const item of [
    "('ORIGO', '/origo', 'seed')",
    "('NOESIS', '/noesis', 'lumen')",
    "('ATLAS', '/atlas/recommendations', 'atlas')",
    "('PRONOIA', '/pronoia/inputs', 'orion')",
    "('PRAXIS', '/praxis', 'pulse')",
    "('HAVEN', '/haven', 'haven')",
  ]) assert.ok(runner.includes(item), item);
  assert.match(runner, /EVIDENCE_WORKSPACES = \(/);
  assert.match(runner, /'EVIDENTIA', '\/evidentia'/);
  assert.match(runner, /cla-guided-workspace\[data-module=/);
  assert.match(runner, /click_paths = \(/);
  assert.match(runner, /student-to-origo-profile-click/);
  assert.match(runner, /li:nth-child\(1\) a\[href="\/origo\/profile"\]/);
  assert.match(runner, /student-to-atlas-explore-click/);
  assert.match(runner, /student-to-pronoia-plan-click/);
  assert.ok(runner.includes("ALL_MODULE_GUIDES = ('origo', 'noesis', 'atlas', 'pronoia', 'evidentia', 'praxis', 'haven')"));
  assert.match(runner, /complete_first_use_guides/);
  assert.match(runner, /complete_module_guide/);
  assert.ok(runner.includes("MODULE_GUIDE_ALIASES = {"));
  assert.match(runner, /guide_key = MODULE_GUIDE_ALIASES\[module_key\]/);
  assert.ok(runner.includes("for case_name, selector, route, workspace_selector, module_key in click_paths:\n                        page.locator(selector).click()"));
  assert.ok(runner.includes("complete_module_guide(page, module_key, width, results)"));
  assert.ok(runner.includes("for label, route, module_key in CORE_WORKSPACES:\n"));
  assert.ok(runner.includes("guide_key = MODULE_GUIDE_ALIASES[module_key]"));
  assert.match(runner, /student-welcome-guide-save-and-start/);
  assert.match(runner, /guided-tour-state-persists-across-viewport/);
  assert.match(runner, /safe_error_detail/);
  assert.match(runner, /SCHEMA = 'cla-cp68-student-ux-e2e-v7'/);
  assert.ok(runner.includes("VIEWPORTS = ((1280, 800), (768, 1024), (390, 844))"));
  assert.match(runner, /def exercise_assistant_chat\(page, width: int, height: int, results: list\[dict\]\)/);
  assert.match(runner, /get_by_role\('button', name='Mở trợ lý CLA'\)/);
  assert.match(runner, /get_by_label\('Câu hỏi cho trợ lý'\)/);
  assert.match(runner, /composer\.click\(\)/);
  assert.match(runner, /Em cần cải thiện điều gì\?/);
  assert.match(runner, /api\/gemini-chat/);
  assert.match(runner, /personal learning question was sent to Gemini/);
  assert.match(runner, /assistant-open-composer-profile-aware-local-reply/);
  assert.match(runner, /assistant-close-restores-launcher/);
  assert.match(runner, /page\.on\('pageerror'/);
  assert.match(runner, /page\.on\('requestfailed', record_failed_request\)/);
  assert.match(runner, /no-uncaught-runtime-or-vite-module-load-errors/);
  assert.match(runner, /exercise_assistant_chat\(page, width, height, results\)/);
  assert.ok(runner.includes("EXPECTED_CASES = len(VIEWPORTS) * (1 + 3 + 2 + 1 + len(CORE_WORKSPACES) + len(EVIDENCE_WORKSPACES)) + len(VIEWPORTS) + len(ALL_MODULE_GUIDES)"));
  assert.match(runner, /EXPECTED_CASES = len\(VIEWPORTS\) \* \(1 \+ 3 \+/);
  assert.doesNotMatch(runner, /cla-circuit|\/lumen|\/orion|\/pulse/);
});

test('CP68 runs only after a synthetic Student product-consent record is seeded in the local emulator', () => {
  assert.match(harness, /async function seedStudentProductConsent\(uid\)/);
  assert.match(harness, /student_consents/);
  assert.match(harness, /noticeVersion: \{ stringValue: "cla-student-privacy-v1" \}/);
  assert.match(harness, /productAccepted: \{ booleanValue: true \}/);
  assert.match(harness, /researchConsent: \{ booleanValue: false \}/);
  assert.match(harness, /await seedStudentProductConsent\(accountUids\.STUDENT\)/);
  assert.match(harness, /tools\/cp68_student_ux_e2e\.py/);
  assert.match(workflow, /CP31 \+ CP68/);
  assert.match(harness, /52 Student UX cases/);
  assert.match(workflow, /52 Student browser acceptance/);
  assert.match(workflow, /Upload CP68 student UX evidence/);
});


test('CP68 welcome click requires exact guided route and visible first step before PASS', () => {
  const tour = read('src/components/common/StudentGuidedTour.tsx');
  const profile = read('src/page/seed/StudentProfilePage.tsx');
  const welcome = runner.slice(runner.indexOf('def complete_first_use_guides('), runner.indexOf('def exercise_assistant_chat('));
  assert.ok(tour.includes('href="/origo/profile?guided=1"'));
  assert.ok(tour.includes('finishWelcome("/origo/profile?guided=1")'));
  assert.ok(profile.includes('new URLSearchParams(window.location.search).get("guided") === "1" ? 0 : null'));
  const ordered = [
    'start.click()',
    "page.wait_for_url(origin + '/origo/profile?guided=1', timeout=30000)",
    'data-cla-route="/origo/profile"',
    'Bước 1/5 · Thông tin cơ bản',
    "page.locator('#cla-seed-section-goals').wait_for(state='visible'",
    "page.locator('#cla-seed-section-transcript').wait_for(state='hidden'",
    "student-welcome-guide-save-and-start', 'result': 'PASS'",
    "complete_module_guide(page, 'origo', width, results)",
  ];
  let last = -1;
  for (const token of ordered) {
    const index = welcome.indexOf(token, last + 1);
    assert.ok(index > last, token);
    last = index;
  }
  assert.ok(runner.includes("page.wait_for_url(origin + route, timeout=30000)"));
});
