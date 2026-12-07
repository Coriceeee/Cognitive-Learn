#requires -Version 5.1
<#
CLA CP119 — one-shot local browser acceptance
- Runs only against demo-cla-mvp Firebase Auth/Firestore emulators.
- Uses a newly-created synthetic QA student; no real student records.
- Captures real React screenshots for the six student workspaces.
- Never changes Firebase production, deploys, commits, pushes, or merges.
#>

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$PSNativeCommandUseErrorActionPreference = $false

$RepoRoot = (Get-Location).Path
$ExpectedCommit = '9172f2634ad858e2c3bbf59677d4097beb1c89f8'
$ComSpecPath = if ($env:ComSpec) { $env:ComSpec } else { 'C:\Windows\System32\cmd.exe' }

function Assert-Condition([bool]$Condition, [string]$Message) {
    if (-not $Condition) { throw $Message }
}

function Test-LoopbackPort([int]$Port) {
    $client = [System.Net.Sockets.TcpClient]::new()
    try {
        $task = $client.ConnectAsync('127.0.0.1', $Port)
        return ($task.Wait(500) -and $client.Connected)
    }
    catch { return $false }
    finally { $client.Dispose() }
}

function Wait-LoopbackPort([int]$Port, [int]$TimeoutSeconds, [System.Diagnostics.Process]$Process, [string]$Label) {
    $deadline = [DateTime]::UtcNow.AddSeconds($TimeoutSeconds)
    while ([DateTime]::UtcNow -lt $deadline) {
        if (Test-LoopbackPort $Port) { return }
        if ($Process -and $Process.HasExited) {
            throw "$Label stopped before port $Port became ready (exit $($Process.ExitCode))."
        }
        Start-Sleep -Milliseconds 500
    }
    throw "$Label did not open loopback port $Port within $TimeoutSeconds seconds."
}

function Invoke-LoggedCommand([string]$Command, [string]$LogPath, [string]$Label) {
    $wrapped = "$Command > `"$LogPath`" 2>&1"
    & $script:ComSpecPath /d /s /c $wrapped
    $exitCode = $LASTEXITCODE
    if ($exitCode -ne 0) {
        Write-Host "`n===== $Label FAILED (exit $exitCode) =====" -ForegroundColor Red
        if (Test-Path -LiteralPath $LogPath) {
            Get-Content -LiteralPath $LogPath -Tail 100
        }
        throw "$Label failed. Full log: $LogPath"
    }
    Write-Host "$Label : PASS" -ForegroundColor Green
}

function Invoke-LoggedPython([string[]]$Arguments, [string]$LogPath, [string]$Label) {
    & $script:PythonExe @Arguments *> $LogPath
    $exitCode = $LASTEXITCODE
    if ($exitCode -ne 0) {
        Write-Host "`n===== $Label FAILED (exit $exitCode) =====" -ForegroundColor Red
        if (Test-Path -LiteralPath $LogPath) { Get-Content -LiteralPath $LogPath -Tail 100 }
        throw "$Label failed. Full log: $LogPath"
    }
    Write-Host "$Label : PASS" -ForegroundColor Green
}

function Stop-ProcessTree([System.Diagnostics.Process]$Process) {
    if (-not $Process) { return }
    try {
        if (-not $Process.HasExited) {
            & taskkill.exe /PID $Process.Id /T /F *> $null
            Start-Sleep -Milliseconds 500
        }
    } catch { }
    try {
        if (-not $Process.HasExited) { Stop-Process -Id $Process.Id -Force -ErrorAction SilentlyContinue }
    } catch { }
}

# Resolve Git root without decoding a Unicode path emitted by Git.
$prefix = (& git rev-parse --show-prefix 2>$null | Out-String).Trim()
Assert-Condition ($LASTEXITCODE -eq 0 -and $prefix -eq '') 'Run this script from the Cognitive-Learn repository root.'
$branch = (& git branch --show-current 2>$null | Out-String).Trim()
$head = (& git rev-parse HEAD 2>$null | Out-String).Trim()
$remoteMain = (& git rev-parse origin/main 2>$null | Out-String).Trim()

Assert-Condition ($branch -eq 'main') "Safety stop: expected branch main; found '$branch'."
Assert-Condition ($head -eq $ExpectedCommit) "Safety stop: HEAD differs from the verified CP118 baseline. Expected $ExpectedCommit, found $head."
Assert-Condition ($remoteMain -eq $ExpectedCommit) "Safety stop: origin/main differs from the verified baseline. Expected $ExpectedCommit, found $remoteMain."

$requiredFiles = @(
    'package.json',
    'tools/cla_vite_dev.mjs',
    'firebase.emulator.cp21.json',
    'firestore.rules.CANDIDATE_CP21',
    '.env.mvp-qa.example',
    'tests/cp119-student-decision-path.test.mjs'
)
foreach ($relative in $requiredFiles) {
    Assert-Condition (Test-Path -LiteralPath (Join-Path $RepoRoot $relative) -PathType Leaf) "Missing required file: $relative"
}
Assert-Condition (Test-Path -LiteralPath (Join-Path $RepoRoot 'node_modules') -PathType Container) 'node_modules is missing. Restore project dependencies before CP119.'
Assert-Condition (Test-Path -LiteralPath (Join-Path $RepoRoot '.venv\Scripts\python.exe') -PathType Leaf) 'Project .venv Python is missing. Activate the project virtual environment first.'
Assert-Condition (Test-Path -LiteralPath (Join-Path $RepoRoot '.env.live.local') -PathType Leaf) 'Missing .env.live.local. The LIVE build gate requires the approved Firebase/Vercel environment; do not substitute production credentials into the QA emulator.'

$npmScripts = (& npm run 2>$null | Out-String)
Assert-Condition ($LASTEXITCODE -eq 0 -and $npmScripts.Contains('test:cp119:decision-path')) 'The CP119 decision-path test script is unavailable.'

# Do not seize ports or terminate unrelated developer processes.
foreach ($port in @(5173, 8080, 9099)) {
    Assert-Condition (-not (Test-LoopbackPort $port)) "Safety stop: loopback port $port is already in use. Stop the process yourself and rerun."
}

# Use an ASCII-only temporary root because the Firebase Java child process can
# mis-handle a Unicode working directory on Windows.
$tempBase = $env:TEMP
if ([string]::IsNullOrWhiteSpace($tempBase) -or $tempBase.Contains(' ') -or $tempBase -match '[^\x00-\x7F]') {
    $tempBase = 'C:\Users\Public'
}
Assert-Condition (Test-Path -LiteralPath $tempBase -PathType Container) 'No safe temporary directory is available.'
$runId = [Guid]::NewGuid().ToString('N')
$RunRoot = Join-Path $tempBase "CLA_CP119_$runId"
$StageRoot = Join-Path $RunRoot 'firebase-emulator-stage'
$LogRoot = Join-Path $RunRoot 'logs'
$BuildOut = Join-Path $RunRoot 'production-build'
New-Item -ItemType Directory -Path $StageRoot,$LogRoot,$BuildOut -Force | Out-Null

$envFile = Join-Path $RepoRoot '.env.development.local'
$hadDevelopmentEnv = Test-Path -LiteralPath $envFile -PathType Leaf
$developmentEnvBackup = if ($hadDevelopmentEnv) { [IO.File]::ReadAllBytes($envFile) } else { $null }

$processEnvNames = @(
    'VITE_USE_FIREBASE_EMULATORS',
    'VITE_FIREBASE_API_KEY',
    'VITE_FIREBASE_AUTH_DOMAIN',
    'VITE_FIREBASE_PROJECT_ID',
    'VITE_FIREBASE_STORAGE_BUCKET',
    'VITE_FIREBASE_MESSAGING_SENDER_ID',
    'VITE_FIREBASE_APP_ID',
    'VITE_CLA_STUDENT_CONSENT_GATE',
    'VITE_API_BASE_URL',
    'BROWSER',
    'FIRESTORE_EMULATOR_HOST',
    'CLA_E2E_QA_ACK',
    'CLA_E2E_STUDENT_EMAIL',
    'CLA_E2E_STUDENT_PASSWORD'
)
$oldProcessEnv = @{}
foreach ($name in $processEnvNames) {
    $oldProcessEnv[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
}

# Preserve build metadata and pre-existing tracked QA status files byte-for-byte.
$tsBuildInfoBackup = @{}
Get-ChildItem -LiteralPath $RepoRoot -Filter '*.tsbuildinfo' -File -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -notmatch '[\\/]node_modules[\\/]' } |
    ForEach-Object { $tsBuildInfoBackup[$_.FullName] = [IO.File]::ReadAllBytes($_.FullName) }

$reportBackup = @{}
foreach ($relative in @('reports/cp68/test-preflight-status.json','reports/cp73/qa-selftest.json')) {
    $path = Join-Path $RepoRoot $relative
    if (Test-Path -LiteralPath $path -PathType Leaf) {
        $reportBackup[$path] = [IO.File]::ReadAllBytes($path)
    }
}

$EmulatorProcess = $null
$ViteProcess = $null
$script:ComSpecPath = $ComSpecPath
$script:PythonExe = Join-Path $RepoRoot '.venv\Scripts\python.exe'
$completed = $false

# Do not let inherited shell variables redirect offline checks to a stale emulator
# or override the verified .env.live.local used by the temporary production build.
foreach ($name in $processEnvNames) {
    if ($name -like 'VITE_*' -or $name -in @('FIRESTORE_EMULATOR_HOST','CLA_E2E_QA_ACK','CLA_E2E_STUDENT_EMAIL','CLA_E2E_STUDENT_PASSWORD')) {
        [Environment]::SetEnvironmentVariable($name, $null, 'Process')
    }
}

try {
    Write-Host "`n===== CP119 — END-TO-END STUDENT VALIDATION =====" -ForegroundColor Cyan
    Write-Host "Repository: $RepoRoot"
    Write-Host "Branch: $branch"
    Write-Host "Baseline: $head"
    Write-Host "Scope: local synthetic QA only; production Firebase is not used."

    # Full offline regression includes CP119's decision-path contract.
    Invoke-LoggedCommand 'npm test' (Join-Path $LogRoot 'npm-test.log') 'Full project regression'
    Invoke-LoggedCommand 'npm run test:cp119:decision-path' (Join-Path $LogRoot 'cp119-contract.log') 'CP119 decision-path contract'
    Invoke-LoggedCommand 'npm run test:rules:static' (Join-Path $LogRoot 'rules-static.log') 'Firestore static Rules contracts'
    Invoke-LoggedCommand 'npm run test:rules:emulator' (Join-Path $LogRoot 'rules-emulator.log') 'Firestore Emulator authorization tests'
    foreach ($port in @(5173, 8080, 9099)) {
        Assert-Condition (-not (Test-LoopbackPort $port)) "Safety stop: port $port is still occupied after the Firestore security gate. Stop the process yourself and rerun."
    }
    Invoke-LoggedCommand 'npm run check:layout' (Join-Path $LogRoot 'layout.log') 'Repository layout audit'
    Invoke-LoggedCommand 'npm run typecheck:api' (Join-Path $LogRoot 'api-typecheck.log') 'API TypeScript check'

    $buildCommand = "npm run build -- --mode live --outDir $BuildOut --manifest"
    Invoke-LoggedCommand $buildCommand (Join-Path $LogRoot 'production-build.log') 'Temporary production build (no deploy)'

    # Install Playwright only into the already-existing project .venv if needed.
    $pythonExe = Join-Path $RepoRoot '.venv\Scripts\python.exe'
    & $pythonExe -c 'import playwright.sync_api' 2>$null
    if ($LASTEXITCODE -ne 0) {
        Invoke-LoggedPython @('-m','pip','install','playwright') (Join-Path $LogRoot 'playwright-install.log') 'Install local Playwright test dependency'
    }
    Invoke-LoggedPython @('-m','playwright','install','chromium') (Join-Path $LogRoot 'chromium-install.log') 'Verify/install Playwright Chromium'

    # The Vite QA launcher is compile-time gated and accepts only demo-cla-mvp.
    $qaTemplate = Get-Content -LiteralPath (Join-Path $RepoRoot '.env.mvp-qa.example') -Raw
    Assert-Condition ($qaTemplate.Contains('VITE_FIREBASE_PROJECT_ID=demo-cla-mvp')) 'QA env template does not pin demo-cla-mvp.'
    Assert-Condition ($qaTemplate.Contains('VITE_FIREBASE_API_KEY=fake-api-key')) 'QA env template does not use the fake emulator key.'
    [IO.File]::WriteAllText($envFile, $qaTemplate, [Text.UTF8Encoding]::new($false))

    $qaValues = @{
        VITE_USE_FIREBASE_EMULATORS = 'true'
        VITE_FIREBASE_API_KEY = 'fake-api-key'
        VITE_FIREBASE_AUTH_DOMAIN = 'demo-cla-mvp.firebaseapp.com'
        VITE_FIREBASE_PROJECT_ID = 'demo-cla-mvp'
        VITE_FIREBASE_STORAGE_BUCKET = 'demo-cla-mvp.appspot.com'
        VITE_FIREBASE_MESSAGING_SENDER_ID = '1234567890'
        VITE_FIREBASE_APP_ID = '1:1234567890:web:cla-mvp-demo'
        VITE_CLA_STUDENT_CONSENT_GATE = 'true'
        VITE_API_BASE_URL = ''
        BROWSER = 'none'
        FIRESTORE_EMULATOR_HOST = $null
        CLA_E2E_QA_ACK = $null
        CLA_E2E_STUDENT_EMAIL = $null
        CLA_E2E_STUDENT_PASSWORD = $null
    }
    foreach ($entry in $qaValues.GetEnumerator()) {
        [Environment]::SetEnvironmentVariable($entry.Key, $entry.Value, 'Process')
    }

    # Firebase emulator runs in a real ASCII path, with only the reviewed
    # candidate Rules/config and a junction to existing node_modules.
    Copy-Item -LiteralPath (Join-Path $RepoRoot 'firebase.emulator.cp21.json') -Destination $StageRoot
    Copy-Item -LiteralPath (Join-Path $RepoRoot 'firestore.rules.CANDIDATE_CP21') -Destination $StageRoot
    $nodeModules = Join-Path $RepoRoot 'node_modules'
    $junction = Join-Path $StageRoot 'node_modules'
    New-Item -ItemType Junction -Path $junction -Target $nodeModules | Out-Null

    $firebaseCommand = if (Get-Command firebase -ErrorAction SilentlyContinue) {
        'firebase emulators:start --project demo-cla-mvp --config firebase.emulator.cp21.json --only auth,firestore'
    } else {
        'npx --yes firebase-tools@latest emulators:start --project demo-cla-mvp --config firebase.emulator.cp21.json --only auth,firestore'
    }
    $launcher = "@echo off`r`n$firebaseCommand`r`n"
    [IO.File]::WriteAllText((Join-Path $StageRoot 'start-emulators.cmd'), $launcher, [Text.Encoding]::ASCII)

    $EmulatorProcess = Start-Process -FilePath $ComSpecPath `
        -ArgumentList @('/d','/s','/c','start-emulators.cmd') `
        -WorkingDirectory $StageRoot -PassThru -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $LogRoot 'emulator.stdout.log') `
        -RedirectStandardError (Join-Path $LogRoot 'emulator.stderr.log')

    Wait-LoopbackPort 9099 120 $EmulatorProcess 'Firebase Auth Emulator'
    Wait-LoopbackPort 8080 120 $EmulatorProcess 'Firestore Emulator'
    Write-Host 'Firebase Auth + Firestore emulators: PASS (demo-cla-mvp)' -ForegroundColor Green

    $nodeExe = (Get-Command node -ErrorAction Stop).Source
    $ViteProcess = Start-Process -FilePath $nodeExe `
        -ArgumentList @('tools/cla_vite_dev.mjs','--qa') `
        -WorkingDirectory $RepoRoot -PassThru -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $LogRoot 'vite.stdout.log') `
        -RedirectStandardError (Join-Path $LogRoot 'vite.stderr.log')

    Wait-LoopbackPort 5173 90 $ViteProcess 'Vite QA server'
    $baseUrl = 'http://localhost:5173'
    $indexResponse = Invoke-WebRequest -Uri "$baseUrl/" -TimeoutSec 15
    Assert-Condition ($indexResponse.StatusCode -eq 200) 'Vite QA server did not return HTTP 200.'
    Assert-Condition ($indexResponse.Content -match 'name="cla-firebase-project-id"[^>]*content="demo-cla-mvp"') 'Served app is not pinned to demo-cla-mvp. Credentials were not created.'

$browserRunner = @'
import argparse
import json
import re
import secrets
import uuid
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROUTES = [
    ("ORIGO", "/origo", ".cla-origo-summary"),
    ("NOESIS", "/noesis", ".lumen-page"),
    ("ATLAS", "/atlas", ".atlas-hero"),
    ("PRONOIA", "/pronoia", ".orion-page"),
    ("EVIDENTIA", "/evidentia", ".cla-evidentia-hero"),
    ("PRAXIS", "/praxis", ".pulse-page"),
]
VIEWPORTS = [
    ("desktop", 1280, 800),
    ("mobile", 390, 844),
]

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-url", required=True)
    parser.add_argument("--report", required=True)
    parser.add_argument("--screenshots-dir", required=True)
    args = parser.parse_args()

    base = args.base_url.rstrip("/")
    report_path = Path(args.report)
    shots = Path(args.screenshots_dir)
    shots.mkdir(parents=True, exist_ok=True)
    report_path.parent.mkdir(parents=True, exist_ok=True)

    cases = []
    js_errors = []
    external_firebase_requests = []
    screenshot_count = 0

    def add_case(name, operation):
        nonlocal screenshot_count
        try:
            result = operation()
            cases.append({"case": name, "result": "PASS"})
            if isinstance(result, dict) and result.get("screenshot"):
                screenshot_count += 1
            print("PASS", name, flush=True)
        except Exception as exc:
            cases.append({"case": name, "result": "FAIL", "errorType": type(exc).__name__})
            print("FAIL", name, type(exc).__name__, flush=True)

    def route_check(page, label, route, selector, viewport_label):
        page.goto(base + route, wait_until="domcontentloaded", timeout=45000)
        page.locator(f'#cla-page-content[data-cla-route="{route}"]').wait_for(
            state="visible", timeout=45000
        )
        page.locator(selector).first.wait_for(state="visible", timeout=45000)
        page.wait_for_timeout(450)
        content = page.locator("#cla-page-content")
        text_length = len(content.inner_text(timeout=10000))
        if text_length < 20:
            raise AssertionError("Empty route content")
        if page.get_by_role("heading", name="Bạn chưa đăng nhập").count():
            raise AssertionError("Unexpected unauthenticated gate")
        if page.get_by_role("heading", name="Không có quyền truy cập trang này").count():
            raise AssertionError("Student route denied")
        if page.get_by_role("heading", name="Không tìm thấy trang này").count():
            raise AssertionError("Route not found")

        metrics = page.evaluate("""() => {
          const root = document.querySelector('#cla-page-content');
          const images = [...root.querySelectorAll('img')].filter(img => {
            const r = img.getBoundingClientRect();
            return img.src.startsWith(location.origin) && r.width > 0 && r.height > 0 && img.complete;
          });
          return {
            route: root?.getAttribute('data-cla-route') || '',
            width: innerWidth,
            scrollWidth: document.documentElement.scrollWidth,
            bodyScrollWidth: document.body.scrollWidth,
            textLength: (root?.innerText || '').length,
            brokenLocalImages: images.filter(img => img.naturalWidth === 0).length
          };
        }""")
        if metrics["route"] != route:
            raise AssertionError("Route identity mismatch")
        if metrics["scrollWidth"] - metrics["width"] > 5 or metrics["bodyScrollWidth"] - metrics["width"] > 5:
            raise AssertionError("Horizontal overflow")
        if metrics["brokenLocalImages"]:
            raise AssertionError("Broken local image")
        shot = shots / f"cp119-{viewport_label}-{label.lower()}.png"
        page.screenshot(path=str(shot), full_page=True, animations="disabled")
        return {"screenshot": str(shot), "metrics": metrics}

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
        page = context.new_page()
        page.on("pageerror", lambda error: js_errors.append(type(error).__name__))

        def inspect_request(request):
            host = (urlsplit(request.url).hostname or "").lower()
            if host in {
                "firestore.googleapis.com",
                "identitytoolkit.googleapis.com",
                "securetoken.googleapis.com",
                "cognitive-learn-ai.firebaseapp.com",
            }:
                external_firebase_requests.append("external-firebase-request")

        page.on("request", inspect_request)

        def register_and_accept_consent():
            marker = page.locator('meta[name="cla-firebase-project-id"]').get_attribute("content")
            if marker != "demo-cla-mvp":
                raise AssertionError("Firebase QA project marker mismatch")
            page.goto(base + "/", wait_until="domcontentloaded", timeout=30000)
            page.get_by_role("button", name="Tạo tài khoản").click()
            email = "cla-cp119-" + uuid.uuid4().hex[:12] + "@example.invalid"
            password = "CLa!" + secrets.token_urlsafe(18)
            page.get_by_placeholder("Nhập họ và tên").fill("CLA QA Student")
            page.get_by_placeholder("Nhập email").fill(email)
            page.get_by_placeholder("Nhập mật khẩu").fill(password)
            page.locator("form.login-form button[type=submit]").click()
            page.wait_for_url("**/student", timeout=45000)

            page.get_by_role("heading", name="Cần xác nhận quyền dữ liệu").wait_for(
                state="visible", timeout=30000
            )
            page.get_by_role("link", name="Xem và quản lý quyền dữ liệu").click()
            page.wait_for_url("**/student/consent", timeout=30000)
            page.get_by_role("heading", name="Bạn quyết định CLA được sử dụng dữ liệu học tập như thế nào.").wait_for(
                state="visible", timeout=30000
            )
            page.locator(".cla-consent-ack input").check()
            page.get_by_role("button", name="Đồng ý dùng CLA").click()
            page.locator(".cla-consent-notice").filter(
                has_text="Đã ghi nhận quyết định sử dụng sản phẩm"
            ).wait_for(state="visible", timeout=30000)
            page.get_by_role("link", name="Vào không gian học sinh").click()
            page.wait_for_url("**/student", timeout=30000)
            page.locator('#cla-page-content[data-cla-route="/student"]').wait_for(
                state="visible", timeout=30000
            )
            page.locator(".cla-student-home-hero").wait_for(state="visible", timeout=30000)
            return True

        add_case("synthetic student registration and server-recorded product consent", register_and_accept_consent)

        if cases and cases[-1]["result"] == "PASS":
            for viewport_label, width, height in VIEWPORTS:
                page.set_viewport_size({"width": width, "height": height})
                def home_check(viewport_label=viewport_label):
                    page.goto(base + "/student", wait_until="domcontentloaded", timeout=45000)
                    page.locator('#cla-page-content[data-cla-route="/student"]').wait_for(
                        state="visible", timeout=45000
                    )
                    page.locator(".cla-student-home-hero").wait_for(state="visible", timeout=30000)
                    metric = page.evaluate("""() => ({
                      width: innerWidth,
                      scrollWidth: document.documentElement.scrollWidth,
                      route: document.querySelector('#cla-page-content')?.getAttribute('data-cla-route') || ''
                    })""")
                    if metric["scrollWidth"] - metric["width"] > 5:
                        raise AssertionError("Student home horizontal overflow")
                    shot = shots / f"cp119-{viewport_label}-student-home.png"
                    page.screenshot(path=str(shot), full_page=True, animations="disabled")
                    return {"screenshot": str(shot)}
                add_case(f"{viewport_label} student first-use home", home_check)

                for label, route, selector in ROUTES:
                    add_case(
                        f"{viewport_label} {label} canonical workspace",
                        lambda label=label, route=route, selector=selector, viewport_label=viewport_label:
                            route_check(page, label, route, selector, viewport_label)
                    )

            def student_denied_admin():
                page.goto(base + "/admin", wait_until="domcontentloaded", timeout=45000)
                page.get_by_role("heading", name="Không có quyền truy cập trang này").wait_for(
                    state="visible", timeout=30000
                )
                if page.locator(".nexus-audit-item,.nexus-action-card,[data-nexus-task]").count():
                    raise AssertionError("Student received admin-only content")
                return True
            add_case("student role is denied NEXUS admin workspace", student_denied_admin)

        browser.close()

    status = "PASS" if len(cases) == 16 and all(row["result"] == "PASS" for row in cases) and not js_errors and not external_firebase_requests else "FAIL"
    report = {
        "schema": "cla-cp119-browser-acceptance-v1",
        "scope": "LOCAL_SYNTHETIC_ONLY",
        "qaProjectId": "demo-cla-mvp",
        "status": status,
        "expectedCases": 16,
        "executedCases": len(cases),
        "passed": sum(row["result"] == "PASS" for row in cases),
        "failed": sum(row["result"] == "FAIL" for row in cases),
        "screenshotCount": screenshot_count,
        "javascriptErrorCount": len(js_errors),
        "externalFirebaseRequestCount": len(external_firebase_requests),
        "cases": cases,
        "limitations": [
            "Synthetic local Firebase Emulator account only; no production account was used.",
            "Empty-profile states were tested; this does not validate real learner records or real-account isolation.",
            "This is browser/route/accessibility-layout smoke evidence, not scientific model validation.",
            "No Vercel or Firebase deployment was performed."
        ]
    }
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"CP119 BROWSER ACCEPTANCE: {report['passed']}/{report['expectedCases']} PASS; "
          f"FAIL={report['failed']}; screenshots={screenshot_count}; status={status}", flush=True)
    print("Report:", report_path, flush=True)
    print("Screenshots:", shots, flush=True)
    return 0 if status == "PASS" else 1

if __name__ == "__main__":
    raise SystemExit(main())
'@

    $runnerPath = Join-Path $LogRoot 'cp119_browser_acceptance.py'
    [IO.File]::WriteAllText($runnerPath, $browserRunner, [Text.UTF8Encoding]::new($false))
    $evidenceRoot = Join-Path $RepoRoot 'reports\e2e\cp119'
    $screenshotsRoot = Join-Path $evidenceRoot 'screenshots'
    $browserReport = Join-Path $evidenceRoot 'browser-acceptance.json'
    New-Item -ItemType Directory -Path $screenshotsRoot -Force | Out-Null

    $pythonLog = Join-Path $LogRoot 'cp119-browser.log'
    Invoke-LoggedPython @($runnerPath,'--base-url',$baseUrl,'--report',$browserReport,'--screenshots-dir',$screenshotsRoot) $pythonLog 'CP119 real React browser acceptance'

    $browserEvidence = Get-Content -LiteralPath $browserReport -Raw | ConvertFrom-Json
    Assert-Condition ($browserEvidence.status -eq 'PASS' -and $browserEvidence.passed -eq 16 -and $browserEvidence.screenshotCount -ge 14) 'CP119 browser acceptance did not meet the complete PASS gate.'

    $completed = $true
    Write-Host "`n===== CP119 PACKAGE PASS =====" -ForegroundColor Green
    Write-Host "Decision-path contract: PASS"
    Write-Host "Full offline regression: PASS"
    Write-Host "Firestore static + emulator authorization: PASS"
    Write-Host "Layout + API TypeScript + temporary production build: PASS"
    Write-Host "Real React browser cases: $($browserEvidence.passed)/$($browserEvidence.expectedCases) PASS"
    Write-Host "Screenshots: $screenshotsRoot"
    Write-Host "Report: $browserReport"
}
catch {
    Write-Host "`n===== CP119 PACKAGE BLOCKED / FAILED =====" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    Write-Host "Diagnostics: $LogRoot"
    if (Test-Path -LiteralPath (Join-Path $LogRoot 'emulator.stderr.log')) {
        Write-Host "`n--- Firebase Emulator stderr (tail) ---" -ForegroundColor Yellow
        Get-Content -LiteralPath (Join-Path $LogRoot 'emulator.stderr.log') -Tail 30
    }
    if (Test-Path -LiteralPath (Join-Path $LogRoot 'vite.stderr.log')) {
        Write-Host "`n--- Vite stderr (tail) ---" -ForegroundColor Yellow
        Get-Content -LiteralPath (Join-Path $LogRoot 'vite.stderr.log') -Tail 30
    }
    throw
}
finally {
    Stop-ProcessTree $ViteProcess
    Stop-ProcessTree $EmulatorProcess

    # Restore the exact previous local env file; remove the temporary one if absent before.
    if ($hadDevelopmentEnv) {
        [IO.File]::WriteAllBytes($envFile, $developmentEnvBackup)
    } elseif (Test-Path -LiteralPath $envFile) {
        Remove-Item -LiteralPath $envFile -Force
    }

    # Restore the caller's process environment exactly.
    foreach ($name in $processEnvNames) {
        [Environment]::SetEnvironmentVariable($name, $oldProcessEnv[$name], 'Process')
    }

    # Restore build metadata and pre-existing test reports byte-for-byte.
    foreach ($entry in $tsBuildInfoBackup.GetEnumerator()) {
        [IO.File]::WriteAllBytes($entry.Key, $entry.Value)
    }
    foreach ($entry in $reportBackup.GetEnumerator()) {
        [IO.File]::WriteAllBytes($entry.Key, $entry.Value)
    }

    # Remove only the temporary junction and emulator stage created by this run.
    $junctionPath = Join-Path $StageRoot 'node_modules'
    if (Test-Path -LiteralPath $junctionPath) {
        & $ComSpecPath /d /s /c "rmdir `"$junctionPath`"" *> $null
    }
    if (Test-Path -LiteralPath $StageRoot) {
        Remove-Item -LiteralPath $StageRoot -Recurse -Force -ErrorAction SilentlyContinue
    }

    if ($completed) {
        Write-Host "`nSafety: no commit, push, merge, Vercel deploy or Firebase deploy was performed." -ForegroundColor Green
    } else {
        Write-Host "`nSafety: source changes were not reset; local env/build metadata were restored. No deploy was performed." -ForegroundColor Yellow
        Write-Host "Keep diagnostics at: $LogRoot" -ForegroundColor Yellow
    }

    Write-Host "`n===== FINAL GIT STATUS =====" -ForegroundColor Cyan
    & git status --short --branch
}
