$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $projectRoot

Write-Host ''
Write-Host '=== COGNITIVE LEARN AI - LOCAL DEV RECOVERY ===' -ForegroundColor Cyan
Write-Host "Project: $projectRoot"
Write-Host 'Checking port 3000...'

$connections = @(Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue)
$seenPids = @{}

foreach ($connection in $connections) {
    $listenerPid = [int]$connection.OwningProcess
    if ($listenerPid -le 0 -or $seenPids.ContainsKey([string]$listenerPid)) {
        continue
    }
    $seenPids[[string]$listenerPid] = $true

    $processInfo = Get-CimInstance Win32_Process -Filter "ProcessId = $listenerPid" -ErrorAction SilentlyContinue
    if (-not $processInfo) {
        continue
    }

    $commandLine = [string]$processInfo.CommandLine
    $isCognitiveLearnVite = $commandLine -match '(?i)cla_vite_dev\.mjs'
    $isThisProject = $commandLine.IndexOf($projectRoot, [StringComparison]::OrdinalIgnoreCase) -ge 0

    if ($isCognitiveLearnVite -or $isThisProject) {
        Write-Host "Stopping stale Cognitive Learn dev process (PID $listenerPid)..." -ForegroundColor Yellow
        Stop-Process -Id $listenerPid -Force
    }
    else {
        throw "Port 3000 belongs to another process (PID $listenerPid). It was NOT stopped. Close that app manually before starting Cognitive Learn."
    }
}

Start-Sleep -Milliseconds 900

$npmCommand = Get-Command npm.cmd -ErrorAction Stop
Write-Host ''
Write-Host 'Starting the project using its official Vite launcher...' -ForegroundColor Green
Write-Host 'The browser will open at http://127.0.0.1:3000'
Write-Host 'Press Ctrl+C in this window to stop the dev server.'
Write-Host ''

& $npmCommand.Source run dev
if ($LASTEXITCODE -ne 0) {
    throw "Vite exited with code $LASTEXITCODE."
}
