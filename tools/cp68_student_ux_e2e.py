#!/usr/bin/env python3
"""CP68: real React + Firebase QA browser gate for the student-first journey.

No mocks, no production origin, no real pupil data. Results are BLOCKED unless
an actual browser completes the visible four-stage journey, all six primary
student workspaces, and the separately routed HAVEN workspace on an explicitly approved,
synthetic, local Firebase QA project. All seven product-module guides are exercised;
EVIDENTIA is verified through its evidence workspace route. Screenshots are opt-in only;
reports contain no student data.
"""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from cp31_browser_e2e import checked_origin, qa_preflight, SAFE_LOOPBACK  # noqa: E402

CORE_WORKSPACES = (
    ('ORIGO', '/origo', 'seed'),
    ('NOESIS', '/noesis', 'lumen'),
    ('ATLAS', '/atlas/recommendations', 'atlas'),
    ('PRONOIA', '/pronoia/inputs', 'orion'),
    ('PRAXIS', '/praxis', 'pulse'),
    ('HAVEN', '/haven', 'haven'),
)
EVIDENCE_WORKSPACES = (
    ('EVIDENTIA', '/evidentia', '.cla-evidentia-page'),
)
ALL_MODULE_GUIDES = ('origo', 'noesis', 'atlas', 'pronoia', 'evidentia', 'praxis', 'haven')
MODULE_GUIDE_TITLES = {
    'origo': 'Hồ sơ học tập',
    'noesis': 'Phân tích năng lực',
    'atlas': 'Khám phá ngành và trường',
    'pronoia': 'Mô phỏng và lựa chọn',
    'evidentia': 'Bằng chứng và quyết định',
    'praxis': 'Hành động và tiến bộ',
    'haven': 'Học bổng và hỗ trợ tài chính',
}
MODULE_GUIDE_ALIASES = {
    'seed': 'origo',
    'lumen': 'noesis',
    'atlas': 'atlas',
    'orion': 'pronoia',
    'pulse': 'praxis',
    'haven': 'haven',
}
VIEWPORTS = ((1280, 800), (768, 1024), (390, 844))
SCHEMA = 'cla-cp68-student-ux-e2e-v7'
EXPECTED_CASES = len(VIEWPORTS) * (1 + 3 + 2 + 1 + len(CORE_WORKSPACES) + len(EVIDENCE_WORKSPACES)) + len(VIEWPORTS) + len(ALL_MODULE_GUIDES)
DEFAULT_OUTPUT = ROOT / 'reports' / 'e2e' / 'cp68_student_ux.json'


def safe_error_detail(error: Exception) -> str:
    detail = str(error).strip() or 'No detail available'
    detail = re.sub(r'[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}', '[redacted-email]', detail, flags=re.IGNORECASE)
    detail = re.sub(r'\b[A-Za-z0-9_-]{20,128}\b', '[redacted-id]', detail)
    return detail[:240]


def report_template() -> dict:
    return {
        'schema': SCHEMA,
        'dateUtc': datetime.now(timezone.utc).isoformat(timespec='seconds'),
        'scope': 'real-React-Firebase-QA-synthetic-student',
        'status': 'BLOCKED',
        'checks': [],
        'limitations': 'Browser navigation, responsive UX and local profile-aware chat acceptance only; not production Gemini, ML validity or user research evidence.',
    }


def write_report(path: Path, report: dict) -> None:
    if not path.is_absolute():
        path = (ROOT / path).resolve()
    allowed = (ROOT.resolve(), Path('/mnt/data').resolve())
    if not any(path.is_relative_to(folder) for folder in allowed):
        raise ValueError('Report path must stay within the project or /mnt/data')
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + '.pending')
    tmp.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    os.replace(tmp, path)


def validate_origin(origin: str) -> str:
    origin = checked_origin(origin)
    if urlsplit(origin).hostname not in SAFE_LOOPBACK:
        raise ValueError('CP68 only permits a loopback QA origin; never production/staging')
    return origin


def dependencies_ready() -> bool:
    cmd = subprocess.run(['node', 'tools/check-dependencies.cjs'],
                         cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                         check=False, timeout=30)
    return cmd.returncode == 0


def preflight(origin: str, project_id: str) -> None:
    validate_origin(origin)
    if not re.fullmatch(r'[a-z][a-z0-9-]{3,63}', project_id):
        raise ValueError('Explicit valid QA Firebase project ID is required')
    if not dependencies_ready():
        raise RuntimeError('MissingDependencies')
    qa_preflight(origin, project_id, check_browser=False)


def require_student_qa() -> tuple[str, str]:
    if os.environ.get('CLA_E2E_QA_ACK') != 'I_USE_SYNTHETIC_QA_ACCOUNTS':
        raise ValueError('QAAccountAcknowledgementMissing')
    email = os.environ.get('CLA_E2E_STUDENT_EMAIL', '').strip()
    password = os.environ.get('CLA_E2E_STUDENT_PASSWORD', '')
    if '@' not in email or not password:
        raise ValueError('SyntheticStudentCredentialMissing')
    return email, password


def page_metrics(page) -> dict:
    return page.evaluate('''() => {
      const root = document.documentElement;
      const viewportWidth = innerWidth;
      const overflowNodes = Array.from(document.querySelectorAll('body *')).map((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return {
          tag: element.tagName.toLowerCase(),
          className: typeof element.className === 'string' ? element.className.slice(0, 120) : '',
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          width: Math.round(rect.width),
          position: style.position,
          overflowX: style.overflowX,
        };
      }).filter(item => item.width > 0 && (item.right > viewportWidth + 2 || item.left < -2))
        .sort((a, b) => b.right - a.right).slice(0, 12);
      return {
        overflow: root.scrollWidth > viewportWidth + 1,
        scrollWidth: root.scrollWidth,
        viewportWidth,
        overflowNodes,
        title: document.title.includes('Cognitive Learn AI'),
        hasApp: !!document.querySelector('#root .app-root'),
        skip: !!document.querySelector('a.cla-skip-to-content'),
        route: document.querySelector('#cla-page-content')?.getAttribute('data-cla-route') || ''
      };
    }''')


def complete_module_guide(page, module_key: str, width: int, results: list[dict]) -> None:
    if module_key not in MODULE_GUIDE_TITLES:
        raise ValueError(f'Unknown guided module: {module_key}')
    backdrop = page.locator('.cla-guided-tour-backdrop')
    backdrop.wait_for(state='visible', timeout=30000)
    dialog = page.get_by_role('dialog')
    heading = dialog.locator('h2')
    heading.wait_for(state='visible', timeout=10000)
    actual_title = heading.inner_text().strip()
    expected_title = MODULE_GUIDE_TITLES[module_key]
    if actual_title != expected_title:
        raise AssertionError(f'{module_key} guide title mismatch: {actual_title!r}')
    for _ in range(2):
        dialog.get_by_role('button', name='Tiếp theo').click()
    dialog.get_by_role('button', name='Đã hiểu, tiếp tục').click()
    backdrop.wait_for(state='hidden', timeout=30000)
    results.append({'case': f'{width}:{module_key}-guide-completion', 'result': 'PASS'})


def complete_first_use_guides(page, origin: str, width: int, results: list[dict]) -> None:
    backdrop = page.locator('.cla-guided-tour-backdrop')
    backdrop.wait_for(state='visible', timeout=30000)
    dialog = page.get_by_role('dialog')
    heading = dialog.locator('h2')
    heading.wait_for(state='visible', timeout=10000)
    if heading.inner_text().strip() != 'Tìm ngành phù hợp, chọn trường có căn cứ.':
        raise AssertionError('First-use welcome guide did not appear for a new synthetic student.')
    start = dialog.locator('.cla-guided-tour-actions--welcome a.is-primary')
    start.wait_for(state='visible', timeout=10000)
    start.click()
    page.wait_for_url(origin + '/origo/profile?guided=1', timeout=30000)
    page.locator('#cla-page-content[data-cla-route="/origo/profile"]').wait_for(
        state='visible', timeout=30000)
    page.locator('.cla-profile-step-intro').get_by_text('Bước 1/5 · Thông tin cơ bản', exact=True).wait_for(state='visible', timeout=30000)
    page.locator('#cla-seed-section-goals').wait_for(state='visible', timeout=30000)
    page.locator('#cla-seed-section-transcript').wait_for(state='hidden', timeout=30000)
    results.append({'case': f'{width}:student-welcome-guide-save-and-start', 'result': 'PASS'})
    complete_module_guide(page, 'origo', width, results)



def exercise_assistant_chat(page, width: int, height: int, results: list[dict]) -> None:
    """Exercise the real launcher, composer and profile-aware local reply without Gemini."""
    launcher = page.get_by_role('button', name='Mở trợ lý CLA')
    launcher.wait_for(state='visible', timeout=15000)
    launcher.click()
    dialog = page.get_by_role('dialog', name='Trợ lý CLA — trò chuyện trực tiếp')
    dialog.wait_for(state='visible', timeout=15000)

    bounds = dialog.bounding_box()
    if not bounds or bounds['x'] < -1 or bounds['y'] < -1 or \
       bounds['x'] + bounds['width'] > width + 1 or \
       bounds['y'] + bounds['height'] > height + 1:
        raise AssertionError('CLA Assistant panel is outside the active viewport.')

    composer = dialog.get_by_label('Câu hỏi cho trợ lý')
    composer.wait_for(state='visible', timeout=10000)
    if not composer.is_enabled():
        raise AssertionError('CLA Assistant composer is not enabled for the authenticated synthetic student.')
    composer.click()
    composer.fill('Em cần cải thiện điều gì?')
    dialog.locator('.cla-chat-form button[type="submit"]:not([disabled])').wait_for(
        state='visible', timeout=30000)

    previous_answers = dialog.locator('.cla-chat-message.is-model p').count()
    remote_requests: list[str] = []

    def block_remote(route) -> None:
        remote_requests.append(route.request.url)
        route.abort()

    page.route('**/api/gemini-chat*', block_remote)
    try:
        dialog.get_by_role('button', name='Gửi', exact=True).click()
        page.wait_for_function(
            """(before) => {
              const count = document.querySelectorAll(
                '#cla-advisor-dialog .cla-chat-message.is-model p'
              ).length;
              const notice = document.querySelector(
                '#cla-advisor-dialog .cla-chat-notice[role="alert"]'
              );
              return count > before || !!notice;
            }""",
            arg=previous_answers,
            timeout=30000,
        )
        if remote_requests:
            raise AssertionError('A personal learning question was sent to Gemini instead of the local verified-profile path.')
        answers = dialog.locator('.cla-chat-message.is-model p')
        if answers.count() <= previous_answers:
            notice = dialog.locator('.cla-chat-notice[role="alert"]')
            detail = notice.inner_text() if notice.count() else 'No local answer was rendered.'
            raise AssertionError('CLA Assistant did not render a local profile-aware response: ' + detail)
        answer = answers.last.inner_text().strip()
        if not answer or not re.search(r'hồ sơ|bảng điểm|xác minh|điểm|môn học', answer, re.IGNORECASE):
            raise AssertionError('CLA Assistant response did not explain the learner-profile evidence state.')
        results.append({
            'case': f'{width}:assistant-open-composer-profile-aware-local-reply',
            'result': 'PASS',
        })
    finally:
        page.unroute('**/api/gemini-chat*', block_remote)

    dialog.get_by_role('button', name='Đóng trò chuyện').click()
    dialog.wait_for(state='hidden', timeout=10000)
    launcher.wait_for(state='visible', timeout=10000)
    results.append({
        'case': f'{width}:assistant-close-restores-launcher',
        'result': 'PASS',
    })

def browser_run(origin: str, account: tuple[str, str], screenshots: Path | None, results: list[dict]) -> None:
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        account_guides_completed = False
        try:
            for width, height in VIEWPORTS:
                context = browser.new_context(viewport={'width': width, 'height': height},
                                              reduced_motion='reduce')
                page = context.new_page()
                runtime_errors: list[str] = []
                failed_module_requests: list[str] = []
                page.on('pageerror', lambda error: runtime_errors.append(str(error)[:240]))

                def record_failed_request(request) -> None:
                    url = request.url
                    failure = (request.failure or '').upper()
                    # Navigating away can legitimately cancel an obsolete lazy chunk.
                    if url.startswith(origin) and ('/src/' in url or '/@vite/client' in url) and 'ERR_ABORTED' not in failure:
                        failed_module_requests.append(url.split('?', 1)[0] + ' (' + (failure or 'unknown failure') + ')')

                page.on('requestfailed', record_failed_request)
                try:
                    page.goto(origin + '/', wait_until='domcontentloaded', timeout=20000)
                    page.get_by_placeholder('Nhập email').fill(account[0])
                    page.get_by_placeholder('Nhập mật khẩu').fill(account[1])
                    page.locator('form.login-form button[type=submit]').click()
                    page.wait_for_url(origin + '/student', timeout=30000)
                    page.locator('#cla-page-content[data-cla-route="/student"]').wait_for(
                        state='visible', timeout=30000)
                    page.locator('.cla-student-journey-v2__grid > li').first.wait_for(
                        state='visible', timeout=30000)
                    if not account_guides_completed:
                        complete_first_use_guides(page, origin, width, results)
                        page.goto(origin + '/student', wait_until='domcontentloaded', timeout=20000)
                        page.locator('#cla-page-content[data-cla-route="/student"]').wait_for(
                            state='visible', timeout=30000)
                        page.locator('.cla-student-journey-v2__grid > li').first.wait_for(
                            state='visible', timeout=30000)
                        completed_guides = {'origo'}
                    else:
                        backdrop = page.locator('.cla-guided-tour-backdrop')
                        if backdrop.count() and backdrop.is_visible():
                            raise AssertionError('Completed first-use and module guides unexpectedly reopened on the second viewport.')
                        results.append({'case': f'{width}:guided-tour-state-persists-across-viewport', 'result': 'PASS'})
                        completed_guides = set(ALL_MODULE_GUIDES)
                    home = page.evaluate('''() => {
                      const stages = [...document.querySelectorAll('.cla-student-journey-v2__grid > li')];
                      const intents = [...document.querySelectorAll('.cla-student-intent__grid > a')];
                      return {
                        stageCount: stages.length,
                        allStagesVisible: stages.length === 4 && stages.every(x => x.getClientRects().length > 0 && !x.closest('details')),
                        intentCount: intents.length,
                        allIntentsVisible: intents.length === 3 && intents.every(x => x.getClientRects().length > 0),
                        hrefs: stages.map(x => x.querySelector('a')?.getAttribute('href') || '')
                      };
                    }''')
                    metrics = page_metrics(page)
                    ok = all((
                        home['stageCount'] == 4,
                        home['allStagesVisible'],
                        home['intentCount'] == 3,
                        home['allIntentsVisible'],
                        metrics['route'] == '/student',
                        not metrics['overflow'],
                        metrics['title'],
                        metrics['hasApp'],
                        metrics['skip'],
                    ))
                    results.append({'case': f'{width}:student-home-four-stage-journey', 'result': 'PASS' if ok else 'FAIL', 'metrics': metrics})
                    if screenshots is not None and ok:
                        screenshots.mkdir(parents=True, exist_ok=True)
                        page.screenshot(path=str(screenshots / f'cp68-qa-{width}-student-home.png'), full_page=True)
                    if not ok:
                        raise AssertionError('Student home four-stage journey or responsive layout gate failed')

                    exercise_assistant_chat(page, width, height, results)

                    click_paths = (
                        ("student-to-origo-profile-click", '.cla-student-journey-v2__grid > li:nth-child(1) a[href="/origo/profile"]', "/origo/profile", None, "origo"),
                        ("student-to-atlas-explore-click", '.cla-student-intent__grid a[data-intent="explore"]', "/atlas/recommendations", '.cla-guided-workspace[data-module="atlas"]', "atlas"),
                        ("student-to-pronoia-plan-click", '.cla-student-intent__grid a[data-intent="plan"]', "/pronoia", ".cla-pronoia-start", "pronoia"),
                    )
                    for case_name, selector, route, workspace_selector, module_key in click_paths:
                        page.locator(selector).click()
                        page.wait_for_url(origin + route, timeout=30000)
                        page.locator(f'#cla-page-content[data-cla-route="{route}"]').wait_for(
                            state='visible', timeout=30000)
                        if workspace_selector:
                            page.locator(workspace_selector).wait_for(state='visible', timeout=30000)
                        if module_key not in completed_guides:
                            complete_module_guide(page, module_key, width, results)
                            completed_guides.add(module_key)
                        metrics = page_metrics(page)
                        ok = all((
                            metrics['route'] == route,
                            not metrics['overflow'],
                            metrics['title'],
                            metrics['hasApp'],
                            metrics['skip'],
                        ))
                        results.append({'case': f'{width}:{case_name}', 'result': 'PASS' if ok else 'FAIL', 'metrics': metrics})
                        if screenshots is not None and ok:
                            page.screenshot(path=str(screenshots / f'cp68-qa-{width}-{case_name}.png'), full_page=True)
                        if not ok:
                            raise AssertionError(f'{case_name} visible click/navigation gate failed')
                        page.goto(origin + "/student", wait_until='domcontentloaded', timeout=20000)
                        page.locator('#cla-page-content[data-cla-route="/student"]').wait_for(
                            state='visible', timeout=30000)
                        page.locator('.cla-student-journey-v2__grid > li').first.wait_for(
                            state='visible', timeout=30000)

                    for label, route, module_key in CORE_WORKSPACES:
                        page.goto(origin + route, wait_until='domcontentloaded', timeout=20000)
                        page.locator(f'#cla-page-content[data-cla-route="{route}"]').wait_for(
                            state='visible', timeout=30000)
                        nav = page.locator(f'.cla-guided-workspace[data-module="{module_key}"]')
                        nav.wait_for(state='visible', timeout=30000)
                        guide_key = MODULE_GUIDE_ALIASES[module_key]
                        if guide_key not in completed_guides:
                            complete_module_guide(page, guide_key, width, results)
                            completed_guides.add(guide_key)
                        metrics = page_metrics(page)
                        ok = all((
                            metrics['route'] == route,
                            not metrics['overflow'],
                            metrics['title'],
                            metrics['hasApp'],
                            metrics['skip'],
                            nav.is_visible(),
                        ))
                        results.append({'case': f'{width}:{label.lower()}-workspace', 'result': 'PASS' if ok else 'FAIL'})
                        if screenshots is not None and ok:
                            page.screenshot(path=str(screenshots / f'cp68-qa-{width}-{label.lower()}.png'), full_page=True)
                        if not ok:
                            raise AssertionError(f'{label} workspace route/navigation/responsive gate failed')

                    for label, route, selector in EVIDENCE_WORKSPACES:
                        page.goto(origin + route, wait_until='domcontentloaded', timeout=20000)
                        page.locator(f'#cla-page-content[data-cla-route="{route}"]').wait_for(
                            state='visible', timeout=30000)
                        page.locator(selector).wait_for(state='visible', timeout=30000)
                        page.get_by_role('heading', name='Mỗi lựa chọn có thể truy xuất lại căn cứ.').wait_for(
                            state='visible', timeout=30000)
                        module_key = label.lower()
                        if module_key not in completed_guides:
                            complete_module_guide(page, module_key, width, results)
                            completed_guides.add(module_key)
                        metrics = page_metrics(page)
                        ok = all((
                            metrics['route'] == route,
                            not metrics['overflow'],
                            metrics['title'],
                            metrics['hasApp'],
                            metrics['skip'],
                        ))
                        results.append({'case': f'{width}:{label.lower()}-evidence-workspace', 'result': 'PASS' if ok else 'FAIL'})
                        if screenshots is not None and ok:
                            page.screenshot(path=str(screenshots / f'cp68-qa-{width}-{label.lower()}.png'), full_page=True)
                        if not ok:
                            raise AssertionError(f'{label} evidence workspace route/responsive gate failed')
                    if set(completed_guides) != set(ALL_MODULE_GUIDES):
                        raise AssertionError('Not every current student module guide was completed in the synthetic QA account.')
                    if runtime_errors or failed_module_requests:
                        details = []
                        if runtime_errors:
                            details.append('uncaught page errors: ' + ' | '.join(runtime_errors[:3]))
                        if failed_module_requests:
                            details.append('failed Vite modules: ' + ' | '.join(sorted(set(failed_module_requests))[:5]))
                        raise AssertionError('Browser runtime/module acceptance failed: ' + '; '.join(details))
                    results.append({
                        'case': f'{width}:no-uncaught-runtime-or-vite-module-load-errors',
                        'result': 'PASS',
                    })
                    account_guides_completed = True
                finally:
                    context.close()
        finally:
            browser.close()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base-url', default='http://127.0.0.1:5173')
    parser.add_argument('--project-id', required=True)
    parser.add_argument('--preflight', action='store_true')
    parser.add_argument('--screenshots', action='store_true', help='QA synthetic student screenshots only')
    parser.add_argument('--report', type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args(argv)
    evidence = report_template()
    try:
        origin = validate_origin(args.base_url)
        preflight(origin, args.project_id)
        if args.preflight:
            evidence['status'] = 'PREFLIGHT_PASS_NOT_RUN'
            print('CP68 PREFLIGHT PASS; browser cases NOT RUN')
            return 0
        account = require_student_qa()
        shots = ROOT / 'reports/e2e/cp68_qa_screenshots' if args.screenshots else None
        browser_run(origin, account, shots, evidence['checks'])
        evidence['status'] = 'PASS' if len(evidence['checks']) == EXPECTED_CASES and all(
            x['result'] == 'PASS' for x in evidence['checks']) else 'FAIL'
        print(f"CP68 STUDENT UX QA {evidence['status']}: {len(evidence['checks'])}/{EXPECTED_CASES} executed")
        return 0 if evidence['status'] == 'PASS' else 1
    except Exception as exc:
        detail = safe_error_detail(exc)
        evidence['reasonType'] = type(exc).__name__
        evidence['reason'] = detail
        if evidence['checks']:
            evidence['status'] = 'FAIL'
            print(f'CP68 STUDENT UX QA FAIL: {type(exc).__name__}: {detail}', file=sys.stderr)
            return 1
        print(f'CP68 STUDENT UX QA BLOCKED: {type(exc).__name__}: {detail}', file=sys.stderr)
        return 2
    finally:
        write_report(args.report, evidence)


if __name__ == '__main__':
    raise SystemExit(main())
