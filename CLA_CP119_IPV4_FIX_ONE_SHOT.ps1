#requires -Version 5.1
<#
CLA CP119 — IPv4 loopback fix + full browser acceptance
- Patches only the local Vite development launcher and CP119 acceptance URL.
- Requires the verified main baseline; no commit, push, merge, or deployment.
- Preserves backups of the two patched files under %TEMP%.
- Runs the existing parser-safe CP119 acceptance package.
#>

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$RepoRoot = (Get-Location).Path
$ExpectedCommit = '9172f2634ad858e2c3bbf59677d4097beb1c89f8'

function Assert-Condition([bool]$Condition, [string]$Message) {
    if (-not $Condition) { throw $Message }
}

Write-Host "`n===== CP119 IPV4 FIX + BROWSER ACCEPTANCE =====" -ForegroundColor Cyan

# Verify repository identity and frozen baseline before editing anything.
$prefix = (& git rev-parse --show-prefix 2>$null | Out-String).Trim()
Assert-Condition ($LASTEXITCODE -eq 0 -and $prefix -eq '') 'Run this script from the Cognitive-Learn repository root.'

$branch = (& git branch --show-current 2>$null | Out-String).Trim()
$head = (& git rev-parse HEAD 2>$null | Out-String).Trim()
$remoteMain = (& git rev-parse origin/main 2>$null | Out-String).Trim()

Assert-Condition ($branch -eq 'main') "Safety stop: expected main; found '$branch'."
Assert-Condition ($head -eq $ExpectedCommit) "Safety stop: HEAD differs from verified baseline. Found $head."
Assert-Condition ($remoteMain -eq $ExpectedCommit) "Safety stop: origin/main differs from verified baseline. Found $remoteMain."

$launcherPath = Join-Path $RepoRoot 'tools\cla_vite_dev.mjs'
$acceptancePath = Join-Path $RepoRoot 'CLA_CP119_ONE_SHOT_PARSERFIX2.ps1'

Assert-Condition (Test-Path -LiteralPath $launcherPath -PathType Leaf) 'Missing tools\cla_vite_dev.mjs.'
Assert-Condition (Test-Path -LiteralPath $acceptancePath -PathType Leaf) 'Missing CLA_CP119_ONE_SHOT_PARSERFIX2.ps1. Download/copy the previously supplied PARSERFIX2 file into the repository root first.'

# Do not terminate or take over any existing developer process.
$listeners = @(
    Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
    Where-Object { $_.LocalPort -in @(5173, 8080, 9099) }
)
if ($listeners.Count -gt 0) {
    $listeners | Select-Object LocalAddress,LocalPort,OwningProcess | Format-Table -AutoSize
    throw 'Safety stop: one or more CP119 ports are already occupied. Stop only your own previous QA/dev process, then rerun.'
}

# Keep exact backups outside the repository before applying the two-line fix.
$backupRoot = Join-Path $env:TEMP ("CLA_CP119_IPV4_FIX_" + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null
Copy-Item -LiteralPath $launcherPath -Destination (Join-Path $backupRoot 'cla_vite_dev.mjs.original')
Copy-Item -LiteralPath $acceptancePath -Destination (Join-Path $backupRoot 'CLA_CP119_ONE_SHOT_PARSERFIX2.ps1.original')

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$utf8Bom = New-Object System.Text.UTF8Encoding($true)

# Fix Vite to bind explicitly to IPv4 loopback. This remains local-only.
$launcherText = [System.IO.File]::ReadAllText($launcherPath)
$oldHost = "server: { open: true },"
$newHost = "server: { host: '127.0.0.1', open: true },"
$oldHostCount = [regex]::Matches($launcherText, [regex]::Escape($oldHost)).Count
$newHostCount = [regex]::Matches($launcherText, [regex]::Escape($newHost)).Count

if ($oldHostCount -eq 1) {
    $launcherText = $launcherText.Replace($oldHost, $newHost)
    [System.IO.File]::WriteAllText($launcherPath, $launcherText, $utf8NoBom)
    Write-Host 'Vite host binding: patched to 127.0.0.1' -ForegroundColor Green
} elseif ($newHostCount -eq 1) {
    Write-Host 'Vite host binding: already patched' -ForegroundColor Green
} else {
    throw 'Safety stop: tools/cla_vite_dev.mjs does not match the reviewed source pattern. No guessed edit was applied.'
}

# Make the HTTP health check and Playwright browser use the same IPv4 origin.
$acceptanceText = [System.IO.File]::ReadAllText($acceptancePath)
$oldUrl = "`$baseUrl = 'http://localhost:5173'"
$newUrl = "`$baseUrl = 'http://127.0.0.1:5173'"
$oldUrlCount = [regex]::Matches($acceptanceText, [regex]::Escape($oldUrl)).Count
$newUrlCount = [regex]::Matches($acceptanceText, [regex]::Escape($newUrl)).Count

if ($oldUrlCount -eq 1) {
    $acceptanceText = $acceptanceText.Replace($oldUrl, $newUrl)
    [System.IO.File]::WriteAllText($acceptancePath, $acceptanceText, $utf8Bom)
    Write-Host 'CP119 browser base URL: patched to 127.0.0.1' -ForegroundColor Green
} elseif ($newUrlCount -eq 1) {
    Write-Host 'CP119 browser base URL: already patched' -ForegroundColor Green
} else {
    throw 'Safety stop: CP119 base URL does not match the reviewed source pattern. No guessed edit was applied.'
}

# Verify both exact changes before launching the full acceptance package.
$verifyLauncher = [System.IO.File]::ReadAllText($launcherPath)
$verifyAcceptance = [System.IO.File]::ReadAllText($acceptancePath)

Assert-Condition ($verifyLauncher.Contains($newHost)) 'Vite IPv4 binding verification failed.'
Assert-Condition ($verifyAcceptance.Contains($newUrl)) 'CP119 IPv4 base URL verification failed.'

Write-Host "`n===== PATCH VERIFICATION =====" -ForegroundColor Cyan
Write-Host 'Vite bind: 127.0.0.1:5173'
Write-Host 'HTTP health check: http://127.0.0.1:5173/'
Write-Host 'Playwright origin: http://127.0.0.1:5173/'
Write-Host "Original file backups: $backupRoot"
Write-Host 'No production Firebase endpoint or deployment configuration was changed.'

Write-Host "`n===== START FULL CP119 ACCEPTANCE =====" -ForegroundColor Green
try {
    & $acceptancePath
} catch {
    Write-Host "`nCP119 did not reach full acceptance. Diagnostics from the acceptance script are retained." -ForegroundColor Yellow
    throw
}

Write-Host "`n===== CP119 IPV4 PATCH FINAL STATUS =====" -ForegroundColor Cyan
git status --short --branch
Write-Host "`nSafety: no commit, push, merge, Vercel deploy, or Firebase deploy was performed." -ForegroundColor Green
