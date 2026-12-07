#requires -Version 5.1
<#
CLA CP119 — one-shot local browser acceptance (parser-safe, isolated Playwright)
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
    'CLA_E2E_STUDENT_PASSWORD',
    'PLAYWRIGHT_BROWSERS_PATH'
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

try {
    # Do not let inherited shell variables redirect offline checks to a stale emulator
    # or override the verified .env.live.local used by the temporary production build.
    foreach ($name in $processEnvNames) {
        if ($name -like 'VITE_*' -or $name -in @('FIRESTORE_EMULATOR_HOST','CLA_E2E_QA_ACK','CLA_E2E_STUDENT_EMAIL','CLA_E2E_STUDENT_PASSWORD')) {
            [Environment]::SetEnvironmentVariable($name, $null, 'Process')
        }
    }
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
    $qaPythonEnv = Join-Path $RunRoot 'browser-python'
    $browserCache = Join-Path $RunRoot 'playwright-browsers'
    Invoke-LoggedPython @('-m','venv',$qaPythonEnv) (Join-Path $LogRoot 'playwright-venv.log') 'Create isolated browser-test Python environment'
    $script:PythonExe = Join-Path $qaPythonEnv 'Scripts\python.exe'
    [Environment]::SetEnvironmentVariable('PLAYWRIGHT_BROWSERS_PATH',$browserCache,'Process')
    Invoke-LoggedPython @('-m','pip','install','--disable-pip-version-check','playwright') (Join-Path $LogRoot 'playwright-install.log') 'Install isolated Playwright test dependency'
    Write-Host 'Using installed Google Chrome; Chromium download skipped.' -ForegroundColor Green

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
    $baseUrl = 'http://127.0.0.1:5173'
    $indexResponse = Invoke-WebRequest -Uri "$baseUrl/" -TimeoutSec 15
    Assert-Condition ($indexResponse.StatusCode -eq 200) 'Vite QA server did not return HTTP 200.'
    Assert-Condition ($indexResponse.Content -match 'name="cla-firebase-project-id"[^>]*content="demo-cla-mvp"') 'Served app is not pinned to demo-cla-mvp. Credentials were not created.'

$browserRunnerBase64Parts = @(
'aW1wb3J0IGFyZ3BhcnNlCmltcG9ydCBqc29uCmltcG9ydCByZQppbXBvcnQgc2VjcmV0cwppbXBvcnQgdXVpZApmcm9tIHBhdGhsaWIgaW1wb3J0IFBhdGgKZnJvbSB1cmxsaWIucGFyc2UgaW1wb3J0IHVybHNwbGl0CmZyb20gcGxheXdyaWdodC5zeW5jX2FwaSBpbXBvcnQgc3luY19wbGF5d3JpZ2h0CgpST1VURVMgPSBbCiAgICAoIk9SSUdPIiwgIi9vcmlnbyIsICIuY2xhLW9yaWdvLXN1bW1hcnkiKSwKICAgICgiTk9FU0lTIiwgIi9ub2VzaXMiLCAiLmx1bWVuLXBhZ2UiKSwKICAgICgiQVRMQVMiLCAiL2F0bGFzIiwgIi5hdGxhcy1oZXJvIiksCiAgICAoIlBST05PSUEiLCAiL3Byb25vaWEiLCAiLm9yaW9uLXBhZ2UiKSwKICAgICgiRVZJREVOVElBIiwgIi9ldmlkZW50aWEiLCAiLmNsYS1ldmlkZW50aWEtaGVybyIpLAogICAgKCJQUkFYSVMiLCAiL3ByYXhpcyIsICIucHVsc2UtcGFnZSIpLApdClZJRVdQT1JUUyA9IFsKICAgICgiZGVza3RvcCIsIDEyODAsIDgwMCksCiAgICAoIm1vYmlsZSIsIDM5MCwgODQ0KSwKXQoKZGVmIG1haW4oKToKICAgIHBhcnNlciA9IGFyZ3BhcnNlLkFyZ3VtZW50UGFyc2VyKCkKICAgIHBhcnNlci5hZGRfYXJndW1lbnQoIi0tYmFzZS11cmwiLCByZXF1aXJlZD1UcnVlKQogICAgcGFyc2VyLmFkZF9hcmd1bWVudCgiLS1yZXBvcnQiLCByZXF1aXJlZD1UcnVlKQogICAgcGFyc2VyLmFkZF9hcmd1bWVudCgiLS1zY3JlZW5zaG90cy1kaXIiLCByZXF1aXJlZD1UcnVlKQogICAgYXJn'
'cyA9IHBhcnNlci5wYXJzZV9hcmdzKCkKCiAgICBiYXNlID0gYXJncy5iYXNlX3VybC5yc3RyaXAoIi8iKQogICAgcmVwb3J0X3BhdGggPSBQYXRoKGFyZ3MucmVwb3J0KQogICAgc2hvdHMgPSBQYXRoKGFyZ3Muc2NyZWVuc2hvdHNfZGlyKQogICAgc2hvdHMubWtkaXIocGFyZW50cz1UcnVlLCBleGlzdF9vaz1UcnVlKQogICAgcmVwb3J0X3BhdGgucGFyZW50Lm1rZGlyKHBhcmVudHM9VHJ1ZSwgZXhpc3Rfb2s9VHJ1ZSkKCiAgICBjYXNlcyA9IFtdCiAgICBqc19lcnJvcnMgPSBbXQogICAgZXh0ZXJuYWxfZmlyZWJhc2VfcmVxdWVzdHMgPSBbXQogICAgc2NyZWVuc2hvdF9jb3VudCA9IDAKCiAgICBkZWYgYWRkX2Nhc2UobmFtZSwgb3BlcmF0aW9uKToKICAgICAgICBub25sb2NhbCBzY3JlZW5zaG90X2NvdW50CiAgICAgICAgdHJ5OgogICAgICAgICAgICByZXN1bHQgPSBvcGVyYXRpb24oKQogICAgICAgICAgICBjYXNlcy5hcHBlbmQoeyJjYXNlIjogbmFtZSwgInJlc3VsdCI6ICJQQVNTIn0pCiAgICAgICAgICAgIGlmIGlzaW5zdGFuY2UocmVzdWx0LCBkaWN0KSBhbmQgcmVzdWx0LmdldCgic2NyZWVuc2hvdCIpOgogICAgICAgICAgICAgICAgc2NyZWVuc2hvdF9jb3VudCArPSAxCiAgICAgICAgICAgIHByaW50KCJQQVNTIiwgbmFtZSwgZmx1c2g9VHJ1ZSkKICAgICAgICBleGNlcHQgRXhjZXB0aW9uIGFzIGV4YzoKICAgICAgICAgICAgY2FzZXMuYXBwZW5kKHsiY2FzZSI6IG5hbWUsICJyZXN1bHQiOiAiRkFJ'
'TCIsICJlcnJvclR5cGUiOiB0eXBlKGV4YykuX19uYW1lX199KQogICAgICAgICAgICBwcmludCgiRkFJTCIsIG5hbWUsIHR5cGUoZXhjKS5fX25hbWVfXywgZmx1c2g9VHJ1ZSkKCiAgICBkZWYgcm91dGVfY2hlY2socGFnZSwgbGFiZWwsIHJvdXRlLCBzZWxlY3Rvciwgdmlld3BvcnRfbGFiZWwpOgogICAgICAgIHBhZ2UuZ290byhiYXNlICsgcm91dGUsIHdhaXRfdW50aWw9ImRvbWNvbnRlbnRsb2FkZWQiLCB0aW1lb3V0PTQ1MDAwKQogICAgICAgIHBhZ2UubG9jYXRvcihmJyNjbGEtcGFnZS1jb250ZW50W2RhdGEtY2xhLXJvdXRlPSJ7cm91dGV9Il0nKS53YWl0X2ZvcigKICAgICAgICAgICAgc3RhdGU9InZpc2libGUiLCB0aW1lb3V0PTQ1MDAwCiAgICAgICAgKQogICAgICAgIHBhZ2UubG9jYXRvcihzZWxlY3RvcikuZmlyc3Qud2FpdF9mb3Ioc3RhdGU9InZpc2libGUiLCB0aW1lb3V0PTQ1MDAwKQogICAgICAgIHBhZ2Uud2FpdF9mb3JfdGltZW91dCg0NTApCiAgICAgICAgY29udGVudCA9IHBhZ2UubG9jYXRvcigiI2NsYS1wYWdlLWNvbnRlbnQiKQogICAgICAgIHRleHRfbGVuZ3RoID0gbGVuKGNvbnRlbnQuaW5uZXJfdGV4dCh0aW1lb3V0PTEwMDAwKSkKICAgICAgICBpZiB0ZXh0X2xlbmd0aCA8IDIwOgogICAgICAgICAgICByYWlzZSBBc3NlcnRpb25FcnJvcigiRW1wdHkgcm91dGUgY29udGVudCIpCiAgICAgICAgaWYgcGFnZS5nZXRfYnlfcm9sZSgiaGVhZGluZyIsIG5hbWU9IkLhuqFuIGNoxrBhIMSR'
'xINuZyBuaOG6rXAiKS5jb3VudCgpOgogICAgICAgICAgICByYWlzZSBBc3NlcnRpb25FcnJvcigiVW5leHBlY3RlZCB1bmF1dGhlbnRpY2F0ZWQgZ2F0ZSIpCiAgICAgICAgaWYgcGFnZS5nZXRfYnlfcm9sZSgiaGVhZGluZyIsIG5hbWU9Iktow7RuZyBjw7MgcXV54buBbiB0cnV5IGPhuq1wIHRyYW5nIG7DoHkiKS5jb3VudCgpOgogICAgICAgICAgICByYWlzZSBBc3NlcnRpb25FcnJvcigiU3R1ZGVudCByb3V0ZSBkZW5pZWQiKQogICAgICAgIGlmIHBhZ2UuZ2V0X2J5X3JvbGUoImhlYWRpbmciLCBuYW1lPSJLaMO0bmcgdMOsbSB0aOG6pXkgdHJhbmcgbsOgeSIpLmNvdW50KCk6CiAgICAgICAgICAgIHJhaXNlIEFzc2VydGlvbkVycm9yKCJSb3V0ZSBub3QgZm91bmQiKQoKICAgICAgICBtZXRyaWNzID0gcGFnZS5ldmFsdWF0ZSgiIiIoKSA9PiB7CiAgICAgICAgICBjb25zdCByb290ID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcignI2NsYS1wYWdlLWNvbnRlbnQnKTsKICAgICAgICAgIGNvbnN0IGltYWdlcyA9IFsuLi5yb290LnF1ZXJ5U2VsZWN0b3JBbGwoJ2ltZycpXS5maWx0ZXIoaW1nID0+IHsKICAgICAgICAgICAgY29uc3QgciA9IGltZy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTsKICAgICAgICAgICAgcmV0dXJuIGltZy5zcmMuc3RhcnRzV2l0aChsb2NhdGlvbi5vcmlnaW4pICYmIHIud2lkdGggPiAwICYmIHIuaGVpZ2h0ID4gMCAmJiBpbWcuY29tcGxldGU7CiAgICAgICAgICB9KTsKICAgICAgICAgIHJl'
'dHVybiB7CiAgICAgICAgICAgIHJvdXRlOiByb290Py5nZXRBdHRyaWJ1dGUoJ2RhdGEtY2xhLXJvdXRlJykgfHwgJycsCiAgICAgICAgICAgIHdpZHRoOiBpbm5lcldpZHRoLAogICAgICAgICAgICBzY3JvbGxXaWR0aDogZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50LnNjcm9sbFdpZHRoLAogICAgICAgICAgICBib2R5U2Nyb2xsV2lkdGg6IGRvY3VtZW50LmJvZHkuc2Nyb2xsV2lkdGgsCiAgICAgICAgICAgIHRleHRMZW5ndGg6IChyb290Py5pbm5lclRleHQgfHwgJycpLmxlbmd0aCwKICAgICAgICAgICAgYnJva2VuTG9jYWxJbWFnZXM6IGltYWdlcy5maWx0ZXIoaW1nID0+IGltZy5uYXR1cmFsV2lkdGggPT09IDApLmxlbmd0aAogICAgICAgICAgfTsKICAgICAgICB9IiIiKQogICAgICAgIGlmIG1ldHJpY3NbInJvdXRlIl0gIT0gcm91dGU6CiAgICAgICAgICAgIHJhaXNlIEFzc2VydGlvbkVycm9yKCJSb3V0ZSBpZGVudGl0eSBtaXNtYXRjaCIpCiAgICAgICAgaWYgbWV0cmljc1sic2Nyb2xsV2lkdGgiXSAtIG1ldHJpY3NbIndpZHRoIl0gPiA1IG9yIG1ldHJpY3NbImJvZHlTY3JvbGxXaWR0aCJdIC0gbWV0cmljc1sid2lkdGgiXSA+IDU6CiAgICAgICAgICAgIHJhaXNlIEFzc2VydGlvbkVycm9yKCJIb3Jpem9udGFsIG92ZXJmbG93IikKICAgICAgICBpZiBtZXRyaWNzWyJicm9rZW5Mb2NhbEltYWdlcyJdOgogICAgICAgICAgICByYWlzZSBBc3NlcnRpb25FcnJvcigiQnJva2VuIGxvY2FsIGltYWdlIikKICAg'
'ICAgICBzaG90ID0gc2hvdHMgLyBmImNwMTE5LXt2aWV3cG9ydF9sYWJlbH0te2xhYmVsLmxvd2VyKCl9LnBuZyIKICAgICAgICBwYWdlLnNjcmVlbnNob3QocGF0aD1zdHIoc2hvdCksIGZ1bGxfcGFnZT1UcnVlLCBhbmltYXRpb25zPSJkaXNhYmxlZCIpCiAgICAgICAgcmV0dXJuIHsic2NyZWVuc2hvdCI6IHN0cihzaG90KSwgIm1ldHJpY3MiOiBtZXRyaWNzfQoKICAgIHdpdGggc3luY19wbGF5d3JpZ2h0KCkgYXMgcGxheXdyaWdodDoKICAgICAgICBicm93c2VyID0gcGxheXdyaWdodC5jaHJvbWl1bS5sYXVuY2goaGVhZGxlc3M9VHJ1ZSkKICAgICAgICBjb250ZXh0ID0gYnJvd3Nlci5uZXdfY29udGV4dCh2aWV3cG9ydD17IndpZHRoIjogMTI4MCwgImhlaWdodCI6IDgwMH0sIHJlZHVjZWRfbW90aW9uPSJyZWR1Y2UiKQogICAgICAgIHBhZ2UgPSBjb250ZXh0Lm5ld19wYWdlKCkKICAgICAgICBwYWdlLm9uKCJwYWdlZXJyb3IiLCBsYW1iZGEgZXJyb3I6IGpzX2Vycm9ycy5hcHBlbmQodHlwZShlcnJvcikuX19uYW1lX18pKQoKICAgICAgICBkZWYgaW5zcGVjdF9yZXF1ZXN0KHJlcXVlc3QpOgogICAgICAgICAgICBob3N0ID0gKHVybHNwbGl0KHJlcXVlc3QudXJsKS5ob3N0bmFtZSBvciAiIikubG93ZXIoKQogICAgICAgICAgICBpZiBob3N0IGluIHsKICAgICAgICAgICAgICAgICJmaXJlc3RvcmUuZ29vZ2xlYXBpcy5jb20iLAogICAgICAgICAgICAgICAgImlkZW50aXR5dG9vbGtpdC5nb29nbGVhcGlzLmNv'
'bSIsCiAgICAgICAgICAgICAgICAic2VjdXJldG9rZW4uZ29vZ2xlYXBpcy5jb20iLAogICAgICAgICAgICAgICAgImZpcmViYXNlc3RvcmFnZS5nb29nbGVhcGlzLmNvbSIsCiAgICAgICAgICAgICAgICAiZmlyZWJhc2VpbnN0YWxsYXRpb25zLmdvb2dsZWFwaXMuY29tIiwKICAgICAgICAgICAgICAgICJmaXJlYmFzZS5nb29nbGVhcGlzLmNvbSIsCiAgICAgICAgICAgICAgICAiY29nbml0aXZlLWxlYXJuLWFpLmZpcmViYXNlYXBwLmNvbSIsCiAgICAgICAgICAgICAgICAiY29nbml0aXZlLWxlYXJuLWFpLndlYi5hcHAiLAogICAgICAgICAgICB9OgogICAgICAgICAgICAgICAgZXh0ZXJuYWxfZmlyZWJhc2VfcmVxdWVzdHMuYXBwZW5kKCJleHRlcm5hbC1maXJlYmFzZS1yZXF1ZXN0IikKCiAgICAgICAgcGFnZS5vbigicmVxdWVzdCIsIGluc3BlY3RfcmVxdWVzdCkKCiAgICAgICAgZGVmIHJlZ2lzdGVyX2FuZF9hY2NlcHRfY29uc2VudCgpOgogICAgICAgICAgICBtYXJrZXIgPSBwYWdlLmxvY2F0b3IoJ21ldGFbbmFtZT0iY2xhLWZpcmViYXNlLXByb2plY3QtaWQiXScpLmdldF9hdHRyaWJ1dGUoImNvbnRlbnQiKQogICAgICAgICAgICBpZiBtYXJrZXIgIT0gImRlbW8tY2xhLW12cCI6CiAgICAgICAgICAgICAgICByYWlzZSBBc3NlcnRpb25FcnJvcigiRmlyZWJhc2UgUUEgcHJvamVjdCBtYXJrZXIgbWlzbWF0Y2giKQogICAgICAgICAgICBwYWdlLmdvdG8oYmFzZSArICIvIiwgd2FpdF91bnRpbD0iZG9tY29u'
'dGVudGxvYWRlZCIsIHRpbWVvdXQ9MzAwMDApCiAgICAgICAgICAgIHBhZ2UuZ2V0X2J5X3JvbGUoImJ1dHRvbiIsIG5hbWU9IlThuqFvIHTDoGkga2hv4bqjbiIpLmNsaWNrKCkKICAgICAgICAgICAgZW1haWwgPSAiY2xhLWNwMTE5LSIgKyB1dWlkLnV1aWQ0KCkuaGV4WzoxMl0gKyAiQGV4YW1wbGUuaW52YWxpZCIKICAgICAgICAgICAgcGFzc3dvcmQgPSAiQ0xhISIgKyBzZWNyZXRzLnRva2VuX3VybHNhZmUoMTgpCiAgICAgICAgICAgIHBhZ2UuZ2V0X2J5X3BsYWNlaG9sZGVyKCJOaOG6rXAgaOG7jSB2w6AgdMOqbiIpLmZpbGwoIkNMQSBRQSBTdHVkZW50IikKICAgICAgICAgICAgcGFnZS5nZXRfYnlfcGxhY2Vob2xkZXIoIk5o4bqtcCBlbWFpbCIpLmZpbGwoZW1haWwpCiAgICAgICAgICAgIHBhZ2UuZ2V0X2J5X3BsYWNlaG9sZGVyKCJOaOG6rXAgbeG6rXQga2jhuql1IikuZmlsbChwYXNzd29yZCkKICAgICAgICAgICAgcGFnZS5sb2NhdG9yKCJmb3JtLmxvZ2luLWZvcm0gYnV0dG9uW3R5cGU9c3VibWl0XSIpLmNsaWNrKCkKICAgICAgICAgICAgcGFnZS53YWl0X2Zvcl91cmwoIioqL3N0dWRlbnQiLCB0aW1lb3V0PTQ1MDAwKQoKICAgICAgICAgICAgcGFnZS5nZXRfYnlfcm9sZSgiaGVhZGluZyIsIG5hbWU9IkPhuqduIHjDoWMgbmjhuq1uIHF1eeG7gW4gZOG7ryBsaeG7h3UiKS53YWl0X2ZvcigKICAgICAgICAgICAgICAgIHN0YXRlPSJ2aXNpYmxlIiwgdGltZW91dD0zMDAwMAogICAgICAgICAgICApCiAg'
'ICAgICAgICAgIHBhZ2UuZ2V0X2J5X3JvbGUoImxpbmsiLCBuYW1lPSJYZW0gdsOgIHF14bqjbiBsw70gcXV54buBbiBk4buvIGxp4buHdSIpLmNsaWNrKCkKICAgICAgICAgICAgcGFnZS53YWl0X2Zvcl91cmwoIioqL3N0dWRlbnQvY29uc2VudCIsIHRpbWVvdXQ9MzAwMDApCiAgICAgICAgICAgIHBhZ2UuZ2V0X2J5X3JvbGUoImhlYWRpbmciLCBuYW1lPSJC4bqhbiBxdXnhur90IMSR4buLbmggQ0xBIMSRxrDhu6NjIHPhu60gZOG7pW5nIGThu68gbGnhu4d1IGjhu41jIHThuq1wIG5oxrAgdGjhur8gbsOgby4iKS53YWl0X2ZvcigKICAgICAgICAgICAgICAgIHN0YXRlPSJ2aXNpYmxlIiwgdGltZW91dD0zMDAwMAogICAgICAgICAgICApCiAgICAgICAgICAgIHBhZ2UubG9jYXRvcigiLmNsYS1jb25zZW50LWFjayBpbnB1dCIpLmNoZWNrKCkKICAgICAgICAgICAgcGFnZS5nZXRfYnlfcm9sZSgiYnV0dG9uIiwgbmFtZT0ixJDhu5NuZyDDvSBkw7luZyBDTEEiKS5jbGljaygpCiAgICAgICAgICAgIHBhZ2UubG9jYXRvcigiLmNsYS1jb25zZW50LW5vdGljZSIpLmZpbHRlcigKICAgICAgICAgICAgICAgIGhhc190ZXh0PSLEkMOjIGdoaSBuaOG6rW4gcXV54bq/dCDEkeG7i25oIHPhu60gZOG7pW5nIHPhuqNuIHBo4bqpbSIKICAgICAgICAgICAgKS53YWl0X2ZvcihzdGF0ZT0idmlzaWJsZSIsIHRpbWVvdXQ9MzAwMDApCiAgICAgICAgICAgIHBhZ2UuZ2V0X2J5X3JvbGUoImxpbmsiLCBuYW1lPSJWw6BvIGtow7RuZyBn'
'aWFuIGjhu41jIHNpbmgiKS5jbGljaygpCiAgICAgICAgICAgIHBhZ2Uud2FpdF9mb3JfdXJsKCIqKi9zdHVkZW50IiwgdGltZW91dD0zMDAwMCkKICAgICAgICAgICAgcGFnZS5sb2NhdG9yKCcjY2xhLXBhZ2UtY29udGVudFtkYXRhLWNsYS1yb3V0ZT0iL3N0dWRlbnQiXScpLndhaXRfZm9yKAogICAgICAgICAgICAgICAgc3RhdGU9InZpc2libGUiLCB0aW1lb3V0PTMwMDAwCiAgICAgICAgICAgICkKICAgICAgICAgICAgcGFnZS5sb2NhdG9yKCIuY2xhLXN0dWRlbnQtaG9tZS1oZXJvIikud2FpdF9mb3Ioc3RhdGU9InZpc2libGUiLCB0aW1lb3V0PTMwMDAwKQogICAgICAgICAgICByZXR1cm4gVHJ1ZQoKICAgICAgICBhZGRfY2FzZSgic3ludGhldGljIHN0dWRlbnQgcmVnaXN0cmF0aW9uIGFuZCBzZXJ2ZXItcmVjb3JkZWQgcHJvZHVjdCBjb25zZW50IiwgcmVnaXN0ZXJfYW5kX2FjY2VwdF9jb25zZW50KQoKICAgICAgICBpZiBjYXNlcyBhbmQgY2FzZXNbLTFdWyJyZXN1bHQiXSA9PSAiUEFTUyI6CiAgICAgICAgICAgIGZvciB2aWV3cG9ydF9sYWJlbCwgd2lkdGgsIGhlaWdodCBpbiBWSUVXUE9SVFM6CiAgICAgICAgICAgICAgICBwYWdlLnNldF92aWV3cG9ydF9zaXplKHsid2lkdGgiOiB3aWR0aCwgImhlaWdodCI6IGhlaWdodH0pCiAgICAgICAgICAgICAgICBkZWYgaG9tZV9jaGVjayh2aWV3cG9ydF9sYWJlbD12aWV3cG9ydF9sYWJlbCk6CiAgICAgICAgICAgICAgICAgICAgcGFnZS5nb3RvKGJhc2UgKyAi'
'L3N0dWRlbnQiLCB3YWl0X3VudGlsPSJkb21jb250ZW50bG9hZGVkIiwgdGltZW91dD00NTAwMCkKICAgICAgICAgICAgICAgICAgICBwYWdlLmxvY2F0b3IoJyNjbGEtcGFnZS1jb250ZW50W2RhdGEtY2xhLXJvdXRlPSIvc3R1ZGVudCJdJykud2FpdF9mb3IoCiAgICAgICAgICAgICAgICAgICAgICAgIHN0YXRlPSJ2aXNpYmxlIiwgdGltZW91dD00NTAwMAogICAgICAgICAgICAgICAgICAgICkKICAgICAgICAgICAgICAgICAgICBwYWdlLmxvY2F0b3IoIi5jbGEtc3R1ZGVudC1ob21lLWhlcm8iKS53YWl0X2ZvcihzdGF0ZT0idmlzaWJsZSIsIHRpbWVvdXQ9MzAwMDApCiAgICAgICAgICAgICAgICAgICAgbWV0cmljID0gcGFnZS5ldmFsdWF0ZSgiIiIoKSA9PiAoewogICAgICAgICAgICAgICAgICAgICAgd2lkdGg6IGlubmVyV2lkdGgsCiAgICAgICAgICAgICAgICAgICAgICBzY3JvbGxXaWR0aDogZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50LnNjcm9sbFdpZHRoLAogICAgICAgICAgICAgICAgICAgICAgcm91dGU6IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJyNjbGEtcGFnZS1jb250ZW50Jyk/LmdldEF0dHJpYnV0ZSgnZGF0YS1jbGEtcm91dGUnKSB8fCAnJwogICAgICAgICAgICAgICAgICAgIH0pIiIiKQogICAgICAgICAgICAgICAgICAgIGlmIG1ldHJpY1sic2Nyb2xsV2lkdGgiXSAtIG1ldHJpY1sid2lkdGgiXSA+IDU6CiAgICAgICAgICAgICAgICAgICAgICAgIHJhaXNlIEFzc2VydGlvbkVycm9yKCJTdHVk'
'ZW50IGhvbWUgaG9yaXpvbnRhbCBvdmVyZmxvdyIpCiAgICAgICAgICAgICAgICAgICAgc2hvdCA9IHNob3RzIC8gZiJjcDExOS17dmlld3BvcnRfbGFiZWx9LXN0dWRlbnQtaG9tZS5wbmciCiAgICAgICAgICAgICAgICAgICAgcGFnZS5zY3JlZW5zaG90KHBhdGg9c3RyKHNob3QpLCBmdWxsX3BhZ2U9VHJ1ZSwgYW5pbWF0aW9ucz0iZGlzYWJsZWQiKQogICAgICAgICAgICAgICAgICAgIHJldHVybiB7InNjcmVlbnNob3QiOiBzdHIoc2hvdCl9CiAgICAgICAgICAgICAgICBhZGRfY2FzZShmInt2aWV3cG9ydF9sYWJlbH0gc3R1ZGVudCBmaXJzdC11c2UgaG9tZSIsIGhvbWVfY2hlY2spCgogICAgICAgICAgICAgICAgZm9yIGxhYmVsLCByb3V0ZSwgc2VsZWN0b3IgaW4gUk9VVEVTOgogICAgICAgICAgICAgICAgICAgIGFkZF9jYXNlKAogICAgICAgICAgICAgICAgICAgICAgICBmInt2aWV3cG9ydF9sYWJlbH0ge2xhYmVsfSBjYW5vbmljYWwgd29ya3NwYWNlIiwKICAgICAgICAgICAgICAgICAgICAgICAgbGFtYmRhIGxhYmVsPWxhYmVsLCByb3V0ZT1yb3V0ZSwgc2VsZWN0b3I9c2VsZWN0b3IsIHZpZXdwb3J0X2xhYmVsPXZpZXdwb3J0X2xhYmVsOgogICAgICAgICAgICAgICAgICAgICAgICAgICAgcm91dGVfY2hlY2socGFnZSwgbGFiZWwsIHJvdXRlLCBzZWxlY3Rvciwgdmlld3BvcnRfbGFiZWwpCiAgICAgICAgICAgICAgICAgICAgKQoKICAgICAgICAgICAgZGVmIHN0dWRlbnRfZGVuaWVkX2FkbWluKCk6CiAg'
'ICAgICAgICAgICAgICBwYWdlLmdvdG8oYmFzZSArICIvYWRtaW4iLCB3YWl0X3VudGlsPSJkb21jb250ZW50bG9hZGVkIiwgdGltZW91dD00NTAwMCkKICAgICAgICAgICAgICAgIHBhZ2UuZ2V0X2J5X3JvbGUoImhlYWRpbmciLCBuYW1lPSJLaMO0bmcgY8OzIHF1eeG7gW4gdHJ1eSBj4bqtcCB0cmFuZyBuw6B5Iikud2FpdF9mb3IoCiAgICAgICAgICAgICAgICAgICAgc3RhdGU9InZpc2libGUiLCB0aW1lb3V0PTMwMDAwCiAgICAgICAgICAgICAgICApCiAgICAgICAgICAgICAgICBpZiBwYWdlLmxvY2F0b3IoIi5uZXh1cy1hdWRpdC1pdGVtLC5uZXh1cy1hY3Rpb24tY2FyZCxbZGF0YS1uZXh1cy10YXNrXSIpLmNvdW50KCk6CiAgICAgICAgICAgICAgICAgICAgcmFpc2UgQXNzZXJ0aW9uRXJyb3IoIlN0dWRlbnQgcmVjZWl2ZWQgYWRtaW4tb25seSBjb250ZW50IikKICAgICAgICAgICAgICAgIHJldHVybiBUcnVlCiAgICAgICAgICAgIGFkZF9jYXNlKCJzdHVkZW50IHJvbGUgaXMgZGVuaWVkIE5FWFVTIGFkbWluIHdvcmtzcGFjZSIsIHN0dWRlbnRfZGVuaWVkX2FkbWluKQoKICAgICAgICBicm93c2VyLmNsb3NlKCkKCiAgICBzdGF0dXMgPSAiUEFTUyIgaWYgbGVuKGNhc2VzKSA9PSAxNiBhbmQgYWxsKHJvd1sicmVzdWx0Il0gPT0gIlBBU1MiIGZvciByb3cgaW4gY2FzZXMpIGFuZCBub3QganNfZXJyb3JzIGFuZCBub3QgZXh0ZXJuYWxfZmlyZWJhc2VfcmVxdWVzdHMgZWxzZSAiRkFJTCIKICAgIHJlcG9ydCA9'
'IHsKICAgICAgICAic2NoZW1hIjogImNsYS1jcDExOS1icm93c2VyLWFjY2VwdGFuY2UtdjEiLAogICAgICAgICJzY29wZSI6ICJMT0NBTF9TWU5USEVUSUNfT05MWSIsCiAgICAgICAgInFhUHJvamVjdElkIjogImRlbW8tY2xhLW12cCIsCiAgICAgICAgInN0YXR1cyI6IHN0YXR1cywKICAgICAgICAiZXhwZWN0ZWRDYXNlcyI6IDE2LAogICAgICAgICJleGVjdXRlZENhc2VzIjogbGVuKGNhc2VzKSwKICAgICAgICAicGFzc2VkIjogc3VtKHJvd1sicmVzdWx0Il0gPT0gIlBBU1MiIGZvciByb3cgaW4gY2FzZXMpLAogICAgICAgICJmYWlsZWQiOiBzdW0ocm93WyJyZXN1bHQiXSA9PSAiRkFJTCIgZm9yIHJvdyBpbiBjYXNlcyksCiAgICAgICAgInNjcmVlbnNob3RDb3VudCI6IHNjcmVlbnNob3RfY291bnQsCiAgICAgICAgImphdmFzY3JpcHRFcnJvckNvdW50IjogbGVuKGpzX2Vycm9ycyksCiAgICAgICAgImV4dGVybmFsRmlyZWJhc2VSZXF1ZXN0Q291bnQiOiBsZW4oZXh0ZXJuYWxfZmlyZWJhc2VfcmVxdWVzdHMpLAogICAgICAgICJjYXNlcyI6IGNhc2VzLAogICAgICAgICJsaW1pdGF0aW9ucyI6IFsKICAgICAgICAgICAgIlN5bnRoZXRpYyBsb2NhbCBGaXJlYmFzZSBFbXVsYXRvciBhY2NvdW50IG9ubHk7IG5vIHByb2R1Y3Rpb24gYWNjb3VudCB3YXMgdXNlZC4iLAogICAgICAgICAgICAiRW1wdHktcHJvZmlsZSBzdGF0ZXMgd2VyZSB0ZXN0ZWQ7IHRoaXMgZG9lcyBub3QgdmFsaWRhdGUgcmVhbCBsZWFybmVy'
'IHJlY29yZHMgb3IgcmVhbC1hY2NvdW50IGlzb2xhdGlvbi4iLAogICAgICAgICAgICAiVGhpcyBpcyBicm93c2VyL3JvdXRlL2FjY2Vzc2liaWxpdHktbGF5b3V0IHNtb2tlIGV2aWRlbmNlLCBub3Qgc2NpZW50aWZpYyBtb2RlbCB2YWxpZGF0aW9uLiIsCiAgICAgICAgICAgICJObyBWZXJjZWwgb3IgRmlyZWJhc2UgZGVwbG95bWVudCB3YXMgcGVyZm9ybWVkLiIKICAgICAgICBdCiAgICB9CiAgICByZXBvcnRfcGF0aC53cml0ZV90ZXh0KGpzb24uZHVtcHMocmVwb3J0LCBlbnN1cmVfYXNjaWk9RmFsc2UsIGluZGVudD0yKSArICJcbiIsIGVuY29kaW5nPSJ1dGYtOCIpCiAgICBwcmludChmIkNQMTE5IEJST1dTRVIgQUNDRVBUQU5DRToge3JlcG9ydFsncGFzc2VkJ119L3tyZXBvcnRbJ2V4cGVjdGVkQ2FzZXMnXX0gUEFTUzsgIgogICAgICAgICAgZiJGQUlMPXtyZXBvcnRbJ2ZhaWxlZCddfTsgc2NyZWVuc2hvdHM9e3NjcmVlbnNob3RfY291bnR9OyBzdGF0dXM9e3N0YXR1c30iLCBmbHVzaD1UcnVlKQogICAgcHJpbnQoIlJlcG9ydDoiLCByZXBvcnRfcGF0aCwgZmx1c2g9VHJ1ZSkKICAgIHByaW50KCJTY3JlZW5zaG90czoiLCBzaG90cywgZmx1c2g9VHJ1ZSkKICAgIHJldHVybiAwIGlmIHN0YXR1cyA9PSAiUEFTUyIgZWxzZSAxCgppZiBfX25hbWVfXyA9PSAiX19tYWluX18iOgogICAgcmFpc2UgU3lzdGVtRXhpdChtYWluKCkpCg=='
)
$browserRunnerBase64 = $browserRunnerBase64Parts -join ''
$browserRunner = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($browserRunnerBase64))
$script:CP119ChromePath = 'C:\Users\nguye\AppData\Local\Google\Chrome\Application\chrome.exe'

if (-not (Test-Path -LiteralPath $script:CP119ChromePath -PathType Leaf)) {
    throw 'Google Chrome executable is unavailable.'
}

$launchNeedle = 'playwright.chromium.launch(headless=True)'

if (-not $browserRunner.Contains($launchNeedle)) {
    throw 'Unexpected Playwright launch configuration. Stopped safely.'
}

$launchReplacement = 'playwright.chromium.launch(executable_path=r"' + $script:CP119ChromePath + '", headless=True)'

$browserRunner = $browserRunner.Replace($launchNeedle, $launchReplacement)
Remove-Variable browserRunnerBase64Parts, browserRunnerBase64 -ErrorAction SilentlyContinue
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
    foreach ($temporaryBrowserPath in @((Join-Path $RunRoot 'browser-python'),(Join-Path $RunRoot 'playwright-browsers'))) {
        if (Test-Path -LiteralPath $temporaryBrowserPath) {
            Remove-Item -LiteralPath $temporaryBrowserPath -Recurse -Force -ErrorAction SilentlyContinue
        }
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
