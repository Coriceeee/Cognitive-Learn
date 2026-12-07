[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'

# Resolve the repository without decoding Git's absolute path output.
# Windows PowerShell 5.1 can mis-decode Git's UTF-8 path when the directory
# contains Vietnamese characters. The current PowerShell path is already a
# native Unicode .NET string, so walk upward and identify the Git root using
# --show-prefix (empty only at the working-tree root).
$InvocationDirectory = (Get-Location).Path
$RepoRoot = $null
$candidates = New-Object System.Collections.Generic.List[string]
$seeds = @($InvocationDirectory, $PSScriptRoot)
foreach ($seed in $seeds) {
    if ([string]::IsNullOrWhiteSpace($seed)) { continue }
    try { $current = [System.IO.DirectoryInfo]::new([System.IO.Path]::GetFullPath($seed)) }
    catch { continue }
    while ($null -ne $current) {
        $full = $current.FullName
        $seen = $false
        foreach ($existing in $candidates) {
            if ([System.StringComparer]::OrdinalIgnoreCase.Equals($existing, $full)) { $seen = $true; break }
        }
        if (-not $seen) { $candidates.Add($full) }
        $current = $current.Parent
    }
}
foreach ($candidate in $candidates) {
    $inside = & git -C $candidate rev-parse --is-inside-work-tree 2>$null
    $insideExit = $LASTEXITCODE
    if ($insideExit -ne 0 -or ([string]($inside | Select-Object -First 1)).Trim() -ne 'true') { continue }
    $prefix = & git -C $candidate rev-parse --show-prefix 2>$null
    $prefixExit = $LASTEXITCODE
    if ($prefixExit -eq 0 -and [string]::IsNullOrWhiteSpace(($prefix -join "`n").Trim())) {
        $RepoRoot = [System.IO.Path]::GetFullPath($candidate)
        break
    }
}
if (-not $RepoRoot) {
    throw "Cannot locate the Git working-tree root from '$InvocationDirectory' or '$PSScriptRoot'. Open PowerShell in the Cognitive-Learn repository and run this script again."
}
Set-Location -LiteralPath $RepoRoot

$ExpectedHead = '9172f2634ad858e2c3bbf59677d4097beb1c89f8'
$ExpectedRemote = 'https://github.com/Coriceeee/Cognitive-Learn.git'
$RunId = Get-Date -Format 'yyyyMMdd_HHmmss'
$TempRoot = Join-Path $env:TEMP "CLA_CP118_$RunId"
$BackupRoot = Join-Path $TempRoot 'backup'
$PreExistingBackup = Join-Path $BackupRoot 'preexisting'
$TargetSourceBackup = Join-Path $BackupRoot 'source'
$TargetAssetBackup = Join-Path $BackupRoot 'assets'
$BaselineBuild = Join-Path $TempRoot 'build-before'
$FinalBuild = Join-Path $TempRoot 'build-after'
$PreviewDir = Join-Path $TempRoot 'webp-preview'
$StateJson = Join-Path $TempRoot 'preflight.json'
$AppliedJson = Join-Path $TempRoot 'applied.json'
$ImageMetricsJson = Join-Path $TempRoot 'image-metrics.json'
$BundleMetricsJson = Join-Path $TempRoot 'bundle-metrics.json'
$ReportDir = Join-Path $RepoRoot 'reports/cp118'
$ReportPath = Join-Path $RepoRoot 'docs/CP118_PERFORMANCE_AUDIT_20261206.md'
$TestPath = Join-Path $RepoRoot 'tests/cp118-image-optimization.test.cjs'
$CreatedTest = $false
$CreatedReport = $false
$CreatedReportDir = $false
$CreatedImageJson = $false
$CreatedBundleJson = $false
$ReportJsonOutputsChecked = $false
$SourcePaths = @(
    'src/data/moduleClusters.ts',
    'src/page/origo/OrigoPage.tsx',
    'src/page/main/AboutPage.tsx',
    'src/page/main/ContactPage.tsx',
    'src/page/lumen/LumenPage.tsx',
    'src/page/seed/StudentStorageStatusPage.tsx',
    'src/page/seed/StudentProfilePage.tsx',
    'src/page/seed/StudentGuidePage.tsx',
    'src/page/companion/DailyCompanionPage.tsx',
    'src/page/study-abroad/StudyAbroadPage.tsx',
    'src/page/orion/OrionPage.tsx',
    'src/page/pulse/PulsePage.tsx',
    'src/page/seed/components/StudentHeader.tsx',
    'src/page/haven/HavenPage.tsx',
    'src/page/seed/StudentTranscriptPage.tsx',
    'src/page/atlas/AtlasPage.tsx',
    'src/page/nexus/AdminAuditPage.tsx',
    'src/page/nexus/AdminDiagnosticsPage.tsx',
    'src/page/nexus/AdminPage.tsx',
    'src/page/evidentia/EvidentiaPage.tsx',
    'src/components/common/ModuleClusterGrid.tsx',
    'tests/scientific-visuals.test.cjs'
)
$TargetAssets = @(
    'src/assets/logo cla.webp',
    'src/assets/modules/atlas-admission.webp',
    'src/assets/modules/seed-profile.webp',
    'src/assets/modules/pulse-monitor.webp',
    'src/assets/modules/nexus-core.webp',
    'src/assets/modules/lumen-intelligence.webp',
    'src/assets/modules/orion-strategy.webp',
    'src/assets/modules/haven-support.webp'
)
$PreExistingPaths = @()
$Checks = New-Object System.Collections.Generic.List[string]
$TargetBackupReady = $false
$Succeeded = $false
$hadTsBuildInfo = $false
$tsBuildInfoBackupReady = $false
$tsBuildInfo = Join-Path $RepoRoot 'tsconfig.tsbuildinfo'
$tsBuildInfoBackup = Join-Path $BackupRoot 'tsconfig.tsbuildinfo'

function Invoke-Npm {
    param(
        [Parameter(Mandatory = $true)][string[]]$NpmArgs,
        [Parameter(Mandatory = $true)][string]$Label
    )
    Write-Host "`n===== $Label =====" -ForegroundColor Cyan
    & npm @NpmArgs
    if ($LASTEXITCODE -ne 0) {
        throw "$Label FAILED (exit code $LASTEXITCODE)"
    }
    $script:Checks.Add($Label)
    Write-Host "$Label PASS" -ForegroundColor Green
}

function Invoke-CapturedPythonFile {
    param(
        [Parameter(Mandatory = $true)][string]$Executable,
        [Parameter(Mandatory = $true)][string]$ScriptPath,
        [Parameter(Mandatory = $true)][string]$WorkingDirectory
    )
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $Executable
    $psi.Arguments = '"' + $ScriptPath.Replace('"', '\"') + '"'
    $psi.WorkingDirectory = $WorkingDirectory
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true

    $process = New-Object System.Diagnostics.Process
    $process.StartInfo = $psi
    [void]$process.Start()
    $stdoutTask = $process.StandardOutput.ReadToEndAsync()
    $stderrTask = $process.StandardError.ReadToEndAsync()
    $process.WaitForExit()
    $result = [PSCustomObject]@{
        ExitCode = $process.ExitCode
        StdOut = $stdoutTask.Result
        StdErr = $stderrTask.Result
    }
    $process.Dispose()
    return $result
}

function Get-GitDirtyPaths {
    param(
        [Parameter(Mandatory = $true)][string]$WorkingDirectory
    )

    # -z makes Git emit raw path bytes separated by NUL instead of quoting
    # paths containing spaces, quotes, tabs, or non-ASCII characters.
    # Decode the byte stream as UTF-8; do not parse human-readable porcelain.
    $gitCommand = (Get-Command git -ErrorAction Stop).Source
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $gitCommand
    $psi.Arguments = 'status --porcelain=v1 --untracked-files=all --no-renames -z'
    $psi.WorkingDirectory = $WorkingDirectory
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true

    $process = New-Object System.Diagnostics.Process
    $process.StartInfo = $psi
    [void]$process.Start()

    # Drain stderr concurrently while copying stdout bytes, avoiding pipe deadlocks.
    $stderrTask = $process.StandardError.ReadToEndAsync()
    $buffer = New-Object System.IO.MemoryStream
    $process.StandardOutput.BaseStream.CopyTo($buffer)
    $process.WaitForExit()
    $stderr = $stderrTask.Result
    $exitCode = $process.ExitCode
    $stdoutBytes = $buffer.ToArray()
    $buffer.Dispose()
    $process.Dispose()

    if ($exitCode -ne 0) {
        throw "git status failed (exit code $exitCode): $stderr"
    }

    $raw = [System.Text.Encoding]::UTF8.GetString($stdoutBytes)
    $separator = [char[]]@([char]0)
    $records = $raw.Split($separator, [System.StringSplitOptions]::RemoveEmptyEntries)
    $items = New-Object System.Collections.Generic.List[object]

    foreach ($record in $records) {
        # Porcelain v1 -z record: XY<space>path<NUL>.
        if ($record.Length -lt 4 -or $record[2] -ne ' ') {
            throw 'Unexpected git status -z record; refusing to guess a file path.'
        }
        $status = $record.Substring(0, 2)
        $relative = $record.Substring(3)
        if ([string]::IsNullOrWhiteSpace($relative)) {
            throw 'Git returned an empty changed path; refusing to continue.'
        }
        if ([System.IO.Path]::IsPathRooted($relative) -or $relative -match '(^|[\\/])\.\.([\\/]|$)') {
            throw "Git returned an unsafe repository-relative path: $relative"
        }
        $items.Add([PSCustomObject]@{
            Status = $status
            RelativePath = $relative
        })
    }

    return $items.ToArray()
}

function Restore-PreExistingFiles {
    foreach ($rel in $script:PreExistingPaths) {
        $saved = Join-Path $script:PreExistingBackup $rel
        $destination = Join-Path $script:RepoRoot $rel
        if (Test-Path -LiteralPath $saved -PathType Leaf) {
            New-Item -ItemType Directory -Force -Path (Split-Path $destination) | Out-Null
            Copy-Item -LiteralPath $saved -Destination $destination -Force
        }
    }
}

function Rollback-CP118Changes {
    Write-Host "`n===== ROLLBACK CP118-ONLY CHANGES =====" -ForegroundColor Red

    if (Test-Path $TargetSourceBackup) {
        Get-ChildItem $TargetSourceBackup -Recurse -File | ForEach-Object {
            $relative = $_.FullName.Substring($TargetSourceBackup.Length).TrimStart('\','/')
            $destination = Join-Path $RepoRoot $relative
            New-Item -ItemType Directory -Force -Path (Split-Path $destination) | Out-Null
            Copy-Item $_.FullName $destination -Force
        }
    }

    foreach ($relative in $script:TargetAssets) {
        $saved = Join-Path $script:TargetAssetBackup $relative
        $destination = Join-Path $script:RepoRoot $relative
        if (Test-Path -LiteralPath $saved -PathType Leaf) {
            New-Item -ItemType Directory -Force -Path (Split-Path $destination) | Out-Null
            Copy-Item -LiteralPath $saved -Destination $destination -Force
        } elseif (Test-Path -LiteralPath $destination) {
            Remove-Item -LiteralPath $destination -Force
        }
    }

    if ($CreatedTest -and (Test-Path $TestPath)) {
        Remove-Item $TestPath -Force
    }
    if ($CreatedReport -and (Test-Path $ReportPath)) {
        Remove-Item $ReportPath -Force
    }
    if ($ReportJsonOutputsChecked) {
        if ($CreatedImageJson) { $path = Join-Path $ReportDir 'image-optimization.json'; if (Test-Path $path) { Remove-Item $path -Force } }
        if ($CreatedBundleJson) { $path = Join-Path $ReportDir 'bundle-metrics.json'; if (Test-Path $path) { Remove-Item $path -Force } }
    }
    if ($CreatedReportDir -and (Test-Path $ReportDir)) {
        $remaining = @(Get-ChildItem $ReportDir -Force -ErrorAction SilentlyContinue)
        if ($remaining.Count -eq 0) { Remove-Item $ReportDir -Force }
    }
}

try {
    Write-Host '===== CLA CP118 – ONE-SHOT PERFORMANCE PACKAGE =====' -ForegroundColor Cyan
    Write-Host "Repository: $RepoRoot"

    # Verify root without reading any absolute path from Git stdout.
    $inside = & git -C $RepoRoot rev-parse --is-inside-work-tree 2>$null
    $insideExit = $LASTEXITCODE
    $prefix = & git -C $RepoRoot rev-parse --show-prefix 2>$null
    $prefixExit = $LASTEXITCODE
    if ($insideExit -ne 0 -or ([string]($inside | Select-Object -First 1)).Trim() -ne 'true' -or $prefixExit -ne 0 -or -not [string]::IsNullOrWhiteSpace(($prefix -join "`n").Trim())) {
        throw 'Git could not verify the current directory as the repository root.'
    }
    Write-Host "Verified Git root from native PowerShell path: $RepoRoot" -ForegroundColor Green

    $branch = (git branch --show-current).Trim()
    $head = (git rev-parse HEAD).Trim()
    $remote = (git remote get-url origin).Trim()
    $remoteHeadLine = @(git ls-remote origin refs/heads/main | Select-Object -First 1)
    $remoteHead = if ($remoteHeadLine.Count -gt 0) { ($remoteHeadLine[0] -split '\s+')[0] } else { '' }

    if ($branch -ne 'main') { throw "Expected branch main; found $branch" }
    if ($head -ne $ExpectedHead) { throw "Baseline mismatch. Expected $ExpectedHead; found $head. Stop and inspect Git before proceeding." }
    if ($remote -ne $ExpectedRemote) { throw "Unexpected origin remote: $remote" }
    if ($remoteHead -ne $ExpectedHead) { throw "origin/main moved or could not be verified. Expected $ExpectedHead; found $remoteHead" }

    if (Test-Path $ReportPath) { throw "Report already exists; refusing to overwrite: $ReportPath" }
    if (!(Test-Path '.\package-lock.json')) { throw 'package-lock.json is missing.' }

    $Python = Join-Path $RepoRoot '.venv\Scripts\python.exe'
    if (!(Test-Path $Python)) { $Python = (Get-Command python -ErrorAction Stop).Source }
    $VenvScripts = Join-Path $RepoRoot '.venv\Scripts'
    if (Test-Path $VenvScripts) { $env:PATH = $VenvScripts + ';' + $env:PATH }

    Write-Host "`n===== TOOLCHAIN =====" -ForegroundColor Cyan
    node --version
    npm --version
    & $Python --version

    if (!(Test-Path '.\node_modules')) {
        Invoke-Npm -NpmArgs @('ci','--no-audit','--no-fund') -Label 'Install exact locked dependencies'
    }
    Write-Host "`n===== DEPENDENCY PREFLIGHT =====" -ForegroundColor Cyan
    & npm run check:dependencies
    if ($LASTEXITCODE -ne 0) {
        Invoke-Npm -NpmArgs @('ci','--no-audit','--no-fund') -Label 'Repair exact locked dependencies'
        Invoke-Npm -NpmArgs @('run','check:dependencies') -Label 'Recheck dependency and lockfile integrity'
    }

    # Probe Pillow through redirected .NET process streams. Do not invoke Python
    # with native stderr flowing into PowerShell's ErrorActionPreference=Stop path:
    # Windows PowerShell may promote an ordinary native stderr line to a terminating
    # NativeCommandError before $LASTEXITCODE can be inspected.
    New-Item -ItemType Directory -Force -Path $TempRoot | Out-Null
    $PillowProbe = Join-Path $TempRoot 'pillow_probe.py'
    @'
import sys
try:
    import PIL
    from PIL import features
    if not features.check('webp'):
        raise RuntimeError('Pillow was found but its WebP encoder is unavailable')
    print('Pillow:', PIL.__version__)
    print('WebP encoder:', features.version('webp'))
except Exception as exc:
    print('PILLOW_PROBE_FAILED:', type(exc).__name__, str(exc), file=sys.stderr)
    sys.exit(1)
'@ | Set-Content -LiteralPath $PillowProbe -Encoding UTF8

    $pillowProbeResult = Invoke-CapturedPythonFile -Executable $Python -ScriptPath $PillowProbe -WorkingDirectory $RepoRoot
    if ($pillowProbeResult.StdOut) { Write-Host $pillowProbeResult.StdOut.TrimEnd() }
    if ($pillowProbeResult.ExitCode -ne 0) {
        if ($pillowProbeResult.StdErr) { Write-Host $pillowProbeResult.StdErr.TrimEnd() -ForegroundColor Yellow }
        Write-Host 'Pillow/WebP encoder unavailable; installing binary wheel into the selected project Python environment.' -ForegroundColor Yellow
        $PipStdout = Join-Path $TempRoot 'pillow-install.stdout.txt'
        $PipStderr = Join-Path $TempRoot 'pillow-install.stderr.txt'
        $pipProcess = Start-Process -FilePath $Python -ArgumentList @('-m','pip','install','--only-binary=:all:','Pillow') -WorkingDirectory $RepoRoot -Wait -PassThru -NoNewWindow -RedirectStandardOutput $PipStdout -RedirectStandardError $PipStderr
        if (Test-Path $PipStdout) { Get-Content $PipStdout | ForEach-Object { Write-Host $_ } }
        if (Test-Path $PipStderr) { Get-Content $PipStderr | ForEach-Object { Write-Host $_ -ForegroundColor DarkGray } }
        if ($pipProcess.ExitCode -ne 0) { throw "Pillow installation failed in the selected Python environment (exit code $($pipProcess.ExitCode))." }
        $pillowProbeResult = Invoke-CapturedPythonFile -Executable $Python -ScriptPath $PillowProbe -WorkingDirectory $RepoRoot
        if ($pillowProbeResult.StdOut) { Write-Host $pillowProbeResult.StdOut.TrimEnd() }
        if ($pillowProbeResult.ExitCode -ne 0) {
            if ($pillowProbeResult.StdErr) { Write-Host $pillowProbeResult.StdErr.TrimEnd() -ForegroundColor Red }
            throw 'Pillow/WebP encoder preflight failed after installation.'
        }
    }

    New-Item -ItemType Directory -Force -Path $BackupRoot | Out-Null
    New-Item -ItemType Directory -Force -Path $TargetSourceBackup | Out-Null
    New-Item -ItemType Directory -Force -Path $TargetAssetBackup | Out-Null

    # Preserve every pre-existing dirty/untracked file except the exact CP118 target files,
    # which have their own scoped rollback backup below.
    $excluded = @($SourcePaths + $TargetAssets + @('tests/cp118-image-optimization.test.cjs','docs/CP118_PERFORMANCE_AUDIT_20261206.md','reports/cp118/image-optimization.json','reports/cp118/bundle-metrics.json'))
    $dirtyEntries = @(Get-GitDirtyPaths -WorkingDirectory $RepoRoot)
    foreach ($entry in $dirtyEntries) {
        $relative = [string]$entry.RelativePath
        if ($excluded -contains $relative) { continue }
        $source = Join-Path $RepoRoot $relative
        if (Test-Path -LiteralPath $source -PathType Leaf) {
            $saved = Join-Path $PreExistingBackup $relative
            New-Item -ItemType Directory -Force -Path (Split-Path $saved) | Out-Null
            Copy-Item -LiteralPath $source -Destination $saved -Force
            $PreExistingPaths += $relative
        }
    }

    # Back up only the files this package may change. This also preserves a valid
    # WebP migration if an earlier local run already created it.
    foreach ($relative in $SourcePaths) {
        $source = Join-Path $RepoRoot $relative
        if (!(Test-Path -LiteralPath $source -PathType Leaf)) { throw "Required source file missing: $relative" }
        $saved = Join-Path $TargetSourceBackup $relative
        New-Item -ItemType Directory -Force -Path (Split-Path $saved) | Out-Null
        Copy-Item -LiteralPath $source -Destination $saved -Force
    }
    foreach ($relative in $TargetAssets) {
        $source = Join-Path $RepoRoot $relative
        if (Test-Path -LiteralPath $source -PathType Leaf) {
            $saved = Join-Path $TargetAssetBackup $relative
            New-Item -ItemType Directory -Force -Path (Split-Path $saved) | Out-Null
            Copy-Item -LiteralPath $source -Destination $saved -Force
        }
    }
    $TargetBackupReady = $true

    # Preserve the incremental TypeScript build cache exactly as it existed before this run.
    $hadTsBuildInfo = Test-Path -LiteralPath $tsBuildInfo
    if ($hadTsBuildInfo) { Copy-Item $tsBuildInfo $tsBuildInfoBackup -Force }
    $tsBuildInfoBackupReady = $true

    $env:CLA_CP118_PREVIEW = $PreviewDir
    $env:CLA_CP118_STATE = $StateJson
    $env:CLA_CP118_APPLIED = $AppliedJson
    $env:CLA_CP118_ROOT = $RepoRoot

    Write-Host "`n===== 1. IMAGE PREFLIGHT / PIXEL VALIDATION =====" -ForegroundColor Cyan
    @'
from PIL import Image, ImageChops, ImageStat
from pathlib import Path
import os, json, subprocess, sys

root = Path(os.environ['CLA_CP118_ROOT'])
preview = Path(os.environ['CLA_CP118_PREVIEW'])
state_path = Path(os.environ['CLA_CP118_STATE'])
preview.mkdir(parents=True, exist_ok=True)

pairs = [
    ('src/assets/logo cla.png', 'src/assets/logo cla.webp', 'logo cla.webp', 94),
    ('src/assets/modules/atlas-admission.png', 'src/assets/modules/atlas-admission.webp', 'atlas-admission.webp', 90),
    ('src/assets/modules/seed-profile.png', 'src/assets/modules/seed-profile.webp', 'seed-profile.webp', 90),
    ('src/assets/modules/pulse-monitor.png', 'src/assets/modules/pulse-monitor.webp', 'pulse-monitor.webp', 90),
    ('src/assets/modules/nexus-core.png', 'src/assets/modules/nexus-core.webp', 'nexus-core.webp', 90),
    ('src/assets/modules/lumen-intelligence.png', 'src/assets/modules/lumen-intelligence.webp', 'lumen-intelligence.webp', 90),
    ('src/assets/modules/orion-strategy.png', 'src/assets/modules/orion-strategy.webp', 'orion-strategy.webp', 90),
    ('src/assets/modules/haven-support.png', 'src/assets/modules/haven-support.webp', 'haven-support.webp', 90),
]
old_to_new = {Path(old).name: Path(new).name for old, new, _, _ in pairs}
records = []
created_assets = []

for original_rel, target_rel, preview_name, quality in pairs:
    original_path = root / original_rel
    target_path = root / target_rel
    preview_path = preview / preview_name
    if not original_path.exists():
        sys.exit(f'ORIGINAL PNG MISSING: {original_rel}')

    with Image.open(original_path) as original:
        original.load()
        has_alpha = 'A' in original.getbands() or 'transparency' in original.info
        mode = 'RGBA' if has_alpha else 'RGB'
        source = original.convert(mode)
        options = {'format': 'WEBP', 'quality': quality, 'method': 6}
        if has_alpha:
            options.update(alpha_quality=100, exact=True)
        if original.info.get('icc_profile'):
            options['icc_profile'] = original.info['icc_profile']
        source.save(preview_path, **options)

    with Image.open(preview_path) as converted:
        converted.load()
        with Image.open(original_path) as original:
            original.load()
            baseline = original.convert('RGBA')
        result = converted.convert('RGBA')
        if baseline.size != result.size:
            sys.exit(f'DIMENSION MISMATCH: {original_rel}')
        alpha_diff = ImageChops.difference(baseline.getchannel('A'), result.getchannel('A'))
        if alpha_diff.getbbox() is not None:
            sys.exit(f'ALPHA CHANNEL MISMATCH: {original_rel}')
        diff = ImageChops.difference(baseline, result)
        mae = sum(ImageStat.Stat(diff).mean) / 4

    effective_path = target_path if target_path.exists() else preview_path
    if target_path.exists():
        with Image.open(target_path) as existing:
            existing.load()
            if existing.format != 'WEBP' or existing.size != baseline.size:
                sys.exit(f'EXISTING TARGET IS NOT A VALID MATCHING WEBP: {target_rel}')
            existing_rgba = existing.convert('RGBA')
            existing_alpha = ImageChops.difference(baseline.getchannel('A'), existing_rgba.getchannel('A'))
            if existing_alpha.getbbox() is not None:
                sys.exit(f'EXISTING WEBP ALPHA MISMATCH: {target_rel}')
            existing_diff = ImageChops.difference(baseline, existing_rgba)
            existing_mae = sum(ImageStat.Stat(existing_diff).mean) / 4
            if existing_mae > 2.5:
                sys.exit(f'EXISTING WEBP QUALITY CHECK FAILED: {target_rel}; MAE={existing_mae:.3f}')

    old_size = original_path.stat().st_size
    new_size = effective_path.stat().st_size
    saving = (1 - new_size / old_size) * 100
    if saving < 50 or mae > 2.5:
        sys.exit(f'IMAGE OPTIMIZATION GATE FAILED: {original_rel}; saving={saving:.2f}%; MAE={mae:.3f}')
    records.append({
        'original': original_rel,
        'optimized': target_rel,
        'width': baseline.width,
        'height': baseline.height,
        'alpha': has_alpha,
        'quality': quality,
        'original_bytes': old_size,
        'webp_bytes': new_size,
        'saving_percent': round(saving, 3),
        'pixel_mae_preview': round(mae, 4),
        'alpha_exact': True,
        'target_preexisting': target_path.exists(),
    })

# Discover every source file that references one of the optimized names.
source_files = set()
for path in (root / 'src').rglob('*'):
    if not path.is_file() or path.suffix.lower() not in {'.ts','.tsx','.js','.jsx','.css','.html'}:
        continue
    text = path.read_text(encoding='utf-8-sig')
    if any(name in text for name in list(old_to_new) + list(old_to_new.values())):
        source_files.add(path.relative_to(root).as_posix())
source_files.update([
    'src/page/main/AboutPage.tsx',
    'src/components/common/ModuleClusterGrid.tsx',
])

# Permit only the expected earlier CP118 migration in the current worktree.
# Any unrelated edit in a file this package touches stops the run.
for relative in sorted(source_files):
    current_path = root / relative
    current = current_path.read_text(encoding='utf-8-sig').replace('\r\n','\n')
    baseline = subprocess.check_output(['git','show',f'HEAD:{relative}'],cwd=root).decode('utf-8-sig').replace('\r\n','\n')
    normalized = current
    for old, new in old_to_new.items():
        normalized = normalized.replace(new, old)
    normalized = normalized.replace(' alt="Cognitive Learn AI" decoding="async"', ' alt="Cognitive Learn AI"')
    normalized = normalized.replace(' aria-hidden="true" loading="lazy" decoding="async"', ' aria-hidden="true"')
    normalized = normalized.replace(' aria-hidden="true" decoding="async"', ' aria-hidden="true"')
    if normalized != baseline:
        sys.exit(f'UNRELATED LOCAL SOURCE EDIT DETECTED; refusing to overwrite: {relative}')

# The CP34 handler contract is newline-sensitive on Windows. Verify the test file
# is otherwise untouched before making the matcher accept both LF and CRLF.
test_path = root / 'tests/scientific-visuals.test.cjs'
test_current = test_path.read_bytes().decode('utf-8-sig')
test_baseline = subprocess.check_output(
    ['git','show','HEAD:tests/scientific-visuals.test.cjs'], cwd=root
).decode('utf-8-sig')
if test_current.replace('\r\n','\n') != test_baseline.replace('\r\n','\n'):
    sys.exit('UNRELATED LOCAL TEST EDIT DETECTED; refusing to modify tests/scientific-visuals.test.cjs')
old_handler_match = r'/function handleLoadDemoPreset\(\) \{([\s\S]*?)\n  \}\n\n  async function handleSubmit/'
new_handler_match = r'/function handleLoadDemoPreset\(\) \{([\s\S]*?)\r?\n  \}\r?\n\r?\n  async function handleSubmit/'
if old_handler_match not in test_current and new_handler_match not in test_current:
    sys.exit('EXPECTED CP34 handler matcher not found; refusing to patch an unknown test contract.')

all_old_references = {}
for old in old_to_new:
    count = 0
    for relative in source_files:
        count += (root / relative).read_text(encoding='utf-8-sig').count(old)
    if count == 0:
        # If already migrated, the baseline import still proves this asset is expected.
        baseline_count = subprocess.check_output(['git','grep','-n','-I','-F',old,'--','src'],cwd=root,stderr=subprocess.DEVNULL).decode('utf-8',errors='ignore').count(old)
        if baseline_count == 0:
            sys.exit(f'NO BASELINE IMPORT FOUND FOR: {old}')
    all_old_references[old] = count

has_new_references = any((root / relative).read_text(encoding='utf-8-sig').find(new) >= 0 for relative in source_files for new in old_to_new.values())
state = {
    'pairs': pairs,
    'source_files': sorted(source_files),
    'records': records,
    'created_assets': created_assets,
    'already_migrated': all(record['target_preexisting'] for record in records) and all(count == 0 for count in all_old_references.values()),
    'can_baseline_build': not has_new_references,
    'old_reference_counts': all_old_references,
}
state_path.write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding='utf-8')
print('Validated images:', len(records), '/ 8')
print('Source files in migration scope:', len(source_files))
print('Already migrated:', state['already_migrated'])
print('Can build true baseline:', state['can_baseline_build'])
for item in records:
    print(f"{Path(item['original']).name}: {item['original_bytes']/1024:.2f} KB -> {item['webp_bytes']/1024:.2f} KB; saved {item['saving_percent']:.2f}%; MAE {item['pixel_mae_preview']:.3f}; alpha exact")
'@ | & $Python -
    if ($LASTEXITCODE -ne 0) { throw 'Image preflight or local-edit safety check failed.' }
    $state = Get-Content $StateJson -Raw | ConvertFrom-Json
    $unexpectedSourcePaths = @($state.source_files | Where-Object { $SourcePaths -notcontains $_ })
    if ($unexpectedSourcePaths.Count -gt 0) { throw ('Unexpected image-reference source paths; add scoped backup before proceeding: ' + ($unexpectedSourcePaths -join ', ')) }

    # If the local worktree is still on PNG, capture a true before-build in TEMP.
    # If an earlier run already migrated it, do not pretend this is a pre-migration build.
    if ($state.can_baseline_build) {
        Invoke-Npm -NpmArgs @('run','build','--','--outDir',$BaselineBuild,'--manifest') -Label 'Baseline production build (temporary output)'
    } else {
        Write-Host 'Pre-existing or partial WebP references detected; baseline build skipped to avoid mislabeling the before state.' -ForegroundColor Yellow
    }

    Write-Host "`n===== 2. APPLY IMAGE MIGRATION / SAFE LOADING HINTS =====" -ForegroundColor Cyan
    @'
from PIL import Image
from pathlib import Path
import os, json, shutil, sys
root = Path(os.environ['CLA_CP118_ROOT'])
preview = Path(os.environ['CLA_CP118_PREVIEW'])
state_path = Path(os.environ['CLA_CP118_STATE'])
applied_path = Path(os.environ['CLA_CP118_APPLIED'])
state = json.loads(state_path.read_text(encoding='utf-8'))
created_assets = []
changed_sources = []

def read_text_exact(path):
    raw = path.read_bytes()
    return raw.decode('utf-8-sig'), raw.startswith(b'\xef\xbb\xbf')

def write_text_exact(path, value, had_bom):
    payload = value.encode('utf-8')
    if had_bom:
        payload = b'\xef\xbb\xbf' + payload
    path.write_bytes(payload)

for original_rel, target_rel, preview_name, quality in state['pairs']:
    target = root / target_rel
    if not target.exists():
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(preview / preview_name, target)
        created_assets.append(target_rel)

for relative in state['source_files']:
    path = root / relative
    text, had_bom = read_text_exact(path)
    updated = text
    for original_rel, target_rel, preview_name, quality in state['pairs']:
        updated = updated.replace(Path(original_rel).name, Path(target_rel).name)

    if relative == 'src/page/main/AboutPage.tsx':
        updated = updated.replace(
            '<img src={appLogo} alt="Cognitive Learn AI" />',
            '<img src={appLogo} alt="Cognitive Learn AI" decoding="async" />'
        )
        updated = updated.replace(
            '<img src={module.icon} alt="" aria-hidden="true" />',
            '<img src={module.icon} alt="" aria-hidden="true" loading="lazy" decoding="async" />'
        )
    if relative == 'src/components/common/ModuleClusterGrid.tsx':
        updated = updated.replace(
            '<img src={module.icon} alt="" aria-hidden="true" />',
            '<img src={module.icon} alt="" aria-hidden="true" decoding="async" />'
        )
        updated = updated.replace(
            '<img src={activeModule.icon} alt="" aria-hidden="true" />',
            '<img src={activeModule.icon} alt="" aria-hidden="true" decoding="async" />'
        )

    if updated != text:
        write_text_exact(path, updated, had_bom)
        changed_sources.append(relative)

# Make the existing CP34 source-contract test portable across LF and CRLF checkouts.
test_path = root / 'tests/scientific-visuals.test.cjs'
test_text, test_had_bom = read_text_exact(test_path)
old_handler_match = r'/function handleLoadDemoPreset\(\) \{([\s\S]*?)\n  \}\n\n  async function handleSubmit/'
new_handler_match = r'/function handleLoadDemoPreset\(\) \{([\s\S]*?)\r?\n  \}\r?\n\r?\n  async function handleSubmit/'
if old_handler_match in test_text:
    test_text = test_text.replace(old_handler_match, new_handler_match, 1)
elif new_handler_match not in test_text:
    sys.exit('CP34 handler matcher changed after preflight; refusing to continue.')
if test_text != read_text_exact(test_path)[0]:
    write_text_exact(test_path, test_text, test_had_bom)
    changed_sources.append('tests/scientific-visuals.test.cjs')

# Do not leave any old import/name in the application source.
old_names = [Path(pair[0]).name for pair in state['pairs']]
for path in (root / 'src').rglob('*'):
    if path.is_file() and path.suffix.lower() in {'.ts','.tsx','.js','.jsx','.css','.html'}:
        text = path.read_text(encoding='utf-8-sig')
        for old in old_names:
            if old in text:
                sys.exit(f'OLD IMAGE REFERENCE REMAINS: {path.relative_to(root)} -> {old}')

applied = {'created_assets': created_assets, 'changed_sources': changed_sources}
applied_path.write_text(json.dumps(applied, ensure_ascii=False, indent=2), encoding='utf-8')
print('New WebP files created:', len(created_assets))
print('Source files updated:', len(changed_sources))
print('Original PNG files retained: 8/8')
'@ | & $Python -
    if ($LASTEXITCODE -ne 0) { throw 'Image migration failed.' }

    if (!(Test-Path $TestPath)) {
        @'
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');
const assets = [
  ['src/assets/logo cla.png', 'src/assets/logo cla.webp'],
  ['src/assets/modules/atlas-admission.png', 'src/assets/modules/atlas-admission.webp'],
  ['src/assets/modules/seed-profile.png', 'src/assets/modules/seed-profile.webp'],
  ['src/assets/modules/pulse-monitor.png', 'src/assets/modules/pulse-monitor.webp'],
  ['src/assets/modules/nexus-core.png', 'src/assets/modules/nexus-core.webp'],
  ['src/assets/modules/lumen-intelligence.png', 'src/assets/modules/lumen-intelligence.webp'],
  ['src/assets/modules/orion-strategy.png', 'src/assets/modules/orion-strategy.webp'],
  ['src/assets/modules/haven-support.png', 'src/assets/modules/haven-support.webp'],
];
function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(absolute) : [absolute];
  });
}
test('CP118: eight WebP assets are valid, smaller and retain PNG originals', () => {
  for (const [original, optimized] of assets) {
    const originalPath = path.join(root, original);
    const optimizedPath = path.join(root, optimized);
    assert.ok(fs.existsSync(originalPath), `PNG original missing: ${original}`);
    assert.ok(fs.existsSync(optimizedPath), `WebP missing: ${optimized}`);
    const bytes = fs.readFileSync(optimizedPath);
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    assert.ok(bytes.length < fs.statSync(originalPath).size * 0.5, `${optimized} must save at least 50%`);
  }
});
test('CP118: optimized PNG names are no longer referenced from application source', () => {
  const sourceFiles = walk(path.join(root, 'src')).filter((file) => /\.(ts|tsx|js|jsx|css|html)$/i.test(file));
  for (const [original] of assets) {
    const oldName = path.basename(original);
    for (const file of sourceFiles) {
      assert.ok(!fs.readFileSync(file, 'utf8').includes(oldName), `${path.relative(root, file)} still references ${oldName}`);
    }
  }
});
test('CP118: public favicon remains the original PNG', () => {
  assert.match(read('index.html'), /href="\/logo cla\.png"/);
  assert.ok(fs.existsSync(path.join(root, 'public/logo cla.png')));
});
test('CP118: module illustrations use lazy loading and asynchronous decoding', () => {
  const about = read('src/page/main/AboutPage.tsx');
  assert.match(about, /<img src=\{module\.icon\} alt="" aria-hidden="true" loading="lazy" decoding="async" \/>/);
  assert.match(about, /<img src=\{appLogo\} alt="Cognitive Learn AI" decoding="async" \/>/);
  const grid = read('src/components/common/ModuleClusterGrid.tsx');
  assert.match(grid, /<img src=\{module\.icon\} alt="" aria-hidden="true" decoding="async" \/>/);
  assert.match(grid, /<img src=\{activeModule\.icon\} alt="" aria-hidden="true" decoding="async" \/>/);
});
test('CP118: route-level lazy loading and vendor code splitting remain enabled', () => {
  const routes = read('src/lib/routeModules.ts');
  const app = read('src/App.tsx');
  const vite = read('vite.config.ts');
  assert.ok((routes.match(/\(\) => import\(/g) || []).length >= 20);
  assert.match(app, /lazy\(routeModules\.login\)/);
  assert.match(app, /lazy\(routeModules\.student\)/);
  assert.match(vite, /codeSplitting/);
  assert.match(vite, /name: 'firebase'/);
  assert.match(vite, /name: 'charts'/);
  assert.match(vite, /name: 'icons'/);
});
'@ | Set-Content -Path $TestPath -Encoding UTF8
        $CreatedTest = $true
    }

    if (!(Test-Path $ReportDir)) {
        New-Item -ItemType Directory -Force -Path $ReportDir | Out-Null
        $CreatedReportDir = $true
    }
    if (Test-Path (Join-Path $ReportDir 'image-optimization.json')) { throw 'CP118 image report already exists; refusing to overwrite.' }
    if (Test-Path (Join-Path $ReportDir 'bundle-metrics.json')) { throw 'CP118 bundle report already exists; refusing to overwrite.' }
    $ReportJsonOutputsChecked = $true

    Write-Host "`n===== CP118 image and chunking contracts =====" -ForegroundColor Cyan
    & node --test tests/cp118-image-optimization.test.cjs
    if ($LASTEXITCODE -ne 0) { throw 'CP118 image and chunking contracts FAILED' }
    $Checks.Add('CP118 image and chunking contracts')
    Invoke-Npm -NpmArgs @('run','test:cp110:foundation') -Label 'CP110 foundation regression'
    Invoke-Npm -NpmArgs @('run','test:cp110:astryx') -Label 'CP110 Astryx regression'
    Invoke-Npm -NpmArgs @('run','test:cp110:workspace') -Label 'CP110 workspace regression'
    Invoke-Npm -NpmArgs @('run','test:cp109:student-experience') -Label 'CP109 student experience regression'
    Invoke-Npm -NpmArgs @('test') -Label 'Full project regression suite'
    Invoke-Npm -NpmArgs @('run','test:rules:static') -Label 'Firestore static rules contracts'
    Invoke-Npm -NpmArgs @('run','check:layout') -Label 'Repository layout audit'
    Invoke-Npm -NpmArgs @('run','check:dependencies') -Label 'Dependency and lockfile integrity'
    Invoke-Npm -NpmArgs @('run','typecheck:api') -Label 'API TypeScript check'

    Invoke-Npm -NpmArgs @('run','build','--','--outDir',$FinalBuild,'--manifest') -Label 'Final production build (temporary output; no deploy)'

    Write-Host "`n===== 3. BUNDLE / CSS / ROUTE METRICS =====" -ForegroundColor Cyan
    $env:CLA_CP118_FINAL_BUILD = $FinalBuild
    $env:CLA_CP118_BASELINE_BUILD = if (Test-Path $BaselineBuild) { $BaselineBuild } else { '' }
    $env:CLA_CP118_BUNDLE_JSON = $BundleMetricsJson
    @'
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const root = process.cwd();
const finalDir = process.env.CLA_CP118_FINAL_BUILD;
const baselineDir = process.env.CLA_CP118_BASELINE_BUILD || '';
const outFile = process.env.CLA_CP118_BUNDLE_JSON;
function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, {withFileTypes:true}).flatMap((entry) => {
    const p = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(p) : [p];
  });
}
function metric(buffer) {
  return {
    bytes: buffer.length,
    gzip_bytes: zlib.gzipSync(buffer, {level:9}).length,
    brotli_bytes: zlib.brotliCompressSync(buffer, {params:{[zlib.constants.BROTLI_PARAM_QUALITY]:11}}).length,
  };
}
function buildMetrics(dir) {
  const files = walk(dir);
  const byExt = {};
  function aggregate(paths) {
    const total = {bytes:0,gzip_bytes:0,brotli_bytes:0};
    for (const file of paths) {
      const item = metric(fs.readFileSync(file));
      total.bytes += item.bytes;
      total.gzip_bytes += item.gzip_bytes;
      total.brotli_bytes += item.brotli_bytes;
    }
    return total;
  }
  for (const ext of ['.js','.css','.png','.webp']) {
    const group = files.filter((f) => path.extname(f).toLowerCase() === ext);
    byExt[ext] = {...aggregate(group), files:group.length};
  }
  const manifestPath = path.join(dir,'.vite','manifest.json');
  let entry = null;
  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath,'utf8'));
    const entryPair = Object.entries(manifest).find(([key,value]) => value.isEntry && (key === 'index.html' || /main\.tsx$/.test(key)))
      || Object.entries(manifest).find(([,value]) => value.isEntry);
    if (entryPair) {
      const seen = new Set();
      const included = new Set();
      function visit(key) {
        if (seen.has(key) || !manifest[key]) return;
        seen.add(key);
        const item = manifest[key];
        if (item.file) included.add(item.file);
        for (const css of item.css || []) included.add(css);
        for (const imported of item.imports || []) visit(imported);
      }
      visit(entryPair[0]);
      const entryFiles = [...included].map((f) => path.join(dir,f)).filter((f) => fs.existsSync(f));
      entry = {
        key:entryPair[0],
        js:aggregate(entryFiles.filter((f) => f.endsWith('.js'))),
        css:aggregate(entryFiles.filter((f) => f.endsWith('.css'))),
        files:included.size,
      };
    }
  }
  const top = files.filter((f) => /\.(js|css|png|webp)$/i.test(f))
    .map((f) => ({name:path.relative(dir,f).replace(/\\/g,'/'), ...metric(fs.readFileSync(f))}))
    .sort((a,b) => b.bytes-a.bytes).slice(0,15);
  return {by_extension:byExt, entry, top_assets:top};
}
const stylesEntry = fs.readFileSync(path.join(root,'src/styles.css'),'utf8');
const imports = [...stylesEntry.matchAll(/@import\s+["']([^"']+)["']/g)].map((m)=>m[1]);
const localBuffers = imports.filter((p)=>!p.startsWith('@')).map((p)=>path.resolve(root,'src',p)).filter(fs.existsSync).map((p)=>fs.readFileSync(p));
const cssSource = metric(Buffer.concat(localBuffers));
const routes = fs.readFileSync(path.join(root,'src/lib/routeModules.ts'),'utf8');
const vite = fs.readFileSync(path.join(root,'vite.config.ts'),'utf8');
const final = buildMetrics(finalDir);
const baseline = baselineDir ? buildMetrics(baselineDir) : null;
const result = {
  generated_at: new Date().toISOString(),
  css_source: {local_import_count:localBuffers.length, raw_gzip_brotli:cssSource},
  route_lazy_import_count: (routes.match(/\(\) => import\(/g)||[]).length,
  vite_vendor_groups: ['firebase','charts','icons'].filter((name)=>new RegExp(`name:\\s*['"]${name}['"]`).test(vite)),
  final_build: final,
  baseline_build: baseline,
};
fs.writeFileSync(outFile, JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
'@ | node -
    if ($LASTEXITCODE -ne 0) { throw 'Bundle metrics generation failed.' }

    $CreatedReport = $true
    $CreatedImageJson = $true
    $CreatedBundleJson = $true
    $env:CLA_CP118_IMAGE_METRICS = $ImageMetricsJson
    $env:CLA_CP118_BUNDLE_METRICS = $BundleMetricsJson
    $env:CLA_CP118_REPORT_PATH = $ReportPath
    $env:CLA_CP118_REPORT_DIR = $ReportDir
    $env:CLA_CP118_CHECKS = ($Checks -join '|')
    @'
from pathlib import Path
import os, json
root=Path.cwd()
state=json.loads(Path(os.environ['CLA_CP118_STATE']).read_text(encoding='utf-8'))
bundle=json.loads(Path(os.environ['CLA_CP118_BUNDLE_METRICS']).read_text(encoding='utf-8'))
records=state['records']
image_total=sum(x['original_bytes'] for x in records)
webp_total=sum(x['webp_bytes'] for x in records)
saving=(1-webp_total/image_total)*100
image_json=Path(os.environ['CLA_CP118_IMAGE_METRICS'])
image_json.parent.mkdir(parents=True,exist_ok=True)
image_json.write_text(json.dumps({'images':records,'total_original_bytes':image_total,'total_webp_bytes':webp_total,'saving_percent':round(saving,3)},ensure_ascii=False,indent=2),encoding='utf-8')
Path(os.environ['CLA_CP118_REPORT_DIR'],'image-optimization.json').write_text(image_json.read_text(encoding='utf-8'),encoding='utf-8')
Path(os.environ['CLA_CP118_REPORT_DIR'],'bundle-metrics.json').write_text(json.dumps(bundle,ensure_ascii=False,indent=2),encoding='utf-8')

lines=[]
lines += ['# CP118 — Performance & System Audit','',
          '- Baseline: `9172f2634ad858e2c3bbf59677d4097beb1c89f8` (`main`).',
          '- Scope: source asset optimization, CSS/JS bundle measurement, route chunking audit and regression.',
          '- No Firebase data, Firestore Rules, environment secrets, package versions or deployment settings were changed.','',
          '## Image optimization','',
          '| Asset | Original | WebP | Saved | Pixel MAE | Alpha |',
          '|---|---:|---:|---:|---:|---|']
for x in records:
    lines.append(f"| `{Path(x['original']).name}` | {x['original_bytes']/1024:.2f} KB | {x['webp_bytes']/1024:.2f} KB | {x['saving_percent']:.2f}% | {x['pixel_mae_preview']:.3f} | exact |")
lines += ['',f"**Total:** {image_total/1024:.2f} KB PNG → {webp_total/1024:.2f} KB WebP; **{saving:.2f}% saved** ({(image_total-webp_total)/1024/1024:.2f} MiB).", '',
          '- All 8 original PNG files are retained.',
          '- Dimensions and alpha channel are preserved.',
          '- Public favicon `/logo cla.png`, app icons and existing chat mascot are unchanged.',
          '- Module illustrations use lazy loading where they appear in the public module cards; image decoding is asynchronous.', '',
          '## CSS / JavaScript / route architecture','',
          f"- Local CSS imports: {bundle['css_source']['local_import_count']} files.",
          f"- Local CSS source: {bundle['css_source']['raw_gzip_brotli']['bytes']/1024:.2f} KB raw; {bundle['css_source']['raw_gzip_brotli']['gzip_bytes']/1024:.2f} KB gzip; {bundle['css_source']['raw_gzip_brotli']['brotli_bytes']/1024:.2f} KB Brotli.",
          f"- Route-level dynamic imports in `src/lib/routeModules.ts`: {bundle['route_lazy_import_count']}.",
          f"- Vite vendor groups retained: {', '.join(bundle['vite_vendor_groups'])}.",
          '- No broad CSS deletion or manual chunk rewrite was made: CSS ownership is cascade-sensitive, and the existing route-level lazy imports/vendor groups are already present. Measurements are recorded before considering any risky refactor.', '']

if bundle.get('baseline_build'):
    before=bundle['baseline_build']['by_extension']
    after=bundle['final_build']['by_extension']
    lines += ['## Production build comparison','', '| Asset class | Before raw | After raw | After gzip | After Brotli |', '|---|---:|---:|---:|---:|']
    for ext,label in [('.png','PNG'),('.webp','WebP'),('.js','JavaScript'),('.css','CSS')]:
        b=before.get(ext,{}); a=after.get(ext,{})
        lines.append(f"| {label} | {b.get('bytes',0)/1024:.2f} KB | {a.get('bytes',0)/1024:.2f} KB | {a.get('gzip_bytes',0)/1024:.2f} KB | {a.get('brotli_bytes',0)/1024:.2f} KB |")
    if bundle['final_build'].get('entry'):
        e=bundle['final_build']['entry']
        lines += ['',f"Initial static entry closure: {e['files']} files; JS {e['js']['bytes']/1024:.2f} KB raw / {e['js']['gzip_bytes']/1024:.2f} KB gzip; CSS {e['css']['bytes']/1024:.2f} KB raw / {e['css']['gzip_bytes']/1024:.2f} KB gzip."]
else:
    lines += ['## Production build comparison','', '- A trustworthy pre-migration local build was not captured because the local worktree was not in a clean pre-migration state. The final production build was measured; image savings are independently calculated from retained PNG originals versus WebP files.']

lines += ['', '## Verification', '']
for check in os.environ.get('CLA_CP118_CHECKS','').split('|'):
    if check: lines.append(f'- PASS — {check}')
lines += ['', '## Explicitly not claimed', '',
          '- No source file, dependency or route was deleted based solely on static reachability.',
          '- The 37 unreachable candidates and 26 no-importer candidates remain review-only; dynamic/runtime/CSS ownership needs separate proof.',
          '- Browser route E2E, production telemetry and deployment smoke are not claimed by this package.',
          '- No deployment was performed.', '',
          '## Disposition', '',
          '**CP118 performance optimization: implemented and locally verified when this report is generated.** Static dependency cleanup and browser/runtime audit remain open until their own evidence gates pass.', '']
Path(os.environ['CLA_CP118_REPORT_PATH']).write_text('\n'.join(lines),encoding='utf-8')
print('Report written:',os.environ['CLA_CP118_REPORT_PATH'])
print('Total image saving:',round(saving,2),'%')
'@ | & $Python -
    if ($LASTEXITCODE -ne 0) { throw 'CP118 report generation failed.' }
    $Succeeded = $true
    Write-Host "`n===== CP118 PERFORMANCE PACKAGE PASS =====" -ForegroundColor Green
    Write-Host "Report: $ReportPath" -ForegroundColor Green
    Write-Host "Metrics: $ReportDir" -ForegroundColor Green
}
catch {
    Write-Host "`n===== CP118 FAILED =====" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    if ($TargetBackupReady) { Rollback-CP118Changes }
    throw
}
finally {
    # Restore any dirty/untracked files that existed before this package.
    Restore-PreExistingFiles

    # Restore the pre-existing incremental TypeScript cache exactly.
    if ($tsBuildInfoBackupReady) {
        if ($hadTsBuildInfo) {
            Copy-Item $tsBuildInfoBackup $tsBuildInfo -Force
        } elseif (Test-Path $tsBuildInfo) {
            Remove-Item $tsBuildInfo -Force
        }
    }
}

Write-Host "`n===== FINAL GIT STATUS =====" -ForegroundColor Cyan
git status --short --branch
git rev-parse HEAD
Write-Host "`n===== SAFETY =====" -ForegroundColor Green
Write-Host 'No commit, push, Vercel deployment or Firebase deployment was performed.'
Write-Host 'Pre-existing dirty files were restored; PNG originals remain intact.'
Write-Host 'Temporary build outputs are under:' $TempRoot
