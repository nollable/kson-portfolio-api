<#
  prepare-task.ps1: förbereder en task ur PLAN.md för att köras för hand i aider.
  - skriver tasken till .loop\current-task.md
  - lägger in skelett (bara om filen saknas eller är tom) och givna tester (alltid) från blocks\
  - skriver ut aider-kommandot, prompten och testkommandot

  Användning (från repots rot):
    powershell -ExecutionPolicy Bypass -File .\tools\prepare-task.ps1 T31
#>
param([Parameter(Mandatory = $true)][string]$Id)

$ErrorActionPreference = 'Stop'
$Root = Split-Path $PSScriptRoot -Parent
Set-Location $Root
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

$plan = [IO.File]::ReadAllText((Join-Path $Root 'PLAN.md'), [Text.Encoding]::UTF8)
$m = [regex]::Match($plan, "(?m)^### \[[ x]\] ${Id}: (.+?)\r?$")
if (-not $m.Success) { throw "Hittar inte $Id i PLAN.md" }
$next = [regex]::Match($plan.Substring($m.Index + $m.Length), '(?m)^### ')
$end = if ($next.Success) { $m.Index + $m.Length + $next.Index } else { $plan.Length }
$block = $plan.Substring($m.Index, $end - $m.Index).TrimEnd("`r", "`n", '-', ' ')

function Get-List([string]$Header) {
    $lm = [regex]::Match($block, "\*\*${Header}:\*\*\r?\n((?:- ``[^``]+``\r?\n?)+)")
    if (-not $lm.Success) { return @() }
    return @([regex]::Matches($lm.Groups[1].Value, '`([^`]+)`') | ForEach-Object { $_.Groups[1].Value })
}
$files = Get-List 'Files'
$reads = Get-List 'Read'
$given = Get-List 'Given tests'

New-Item -ItemType Directory -Force (Join-Path $Root '.loop') | Out-Null
[IO.File]::WriteAllText((Join-Path $Root '.loop\current-task.md'), $block, $Utf8NoBom)

foreach ($f in $files) {
    $src = Join-Path $Root "blocks\$f"
    $dst = Join-Path $Root $f
    New-Item -ItemType Directory -Force (Split-Path $dst -Parent) | Out-Null
    if ((Test-Path $src) -and (-not (Test-Path $dst) -or (Get-Item $dst).Length -eq 0)) {
        Copy-Item -Force $src $dst
        (Get-Item $dst).LastWriteTime = Get-Date
        Write-Host "Skelett: $f"
    }
}
foreach ($g in $given) {
    $src = Join-Path $Root "blocks\$g"
    $dst = Join-Path $Root $g
    if (-not (Test-Path $src)) { throw "Givet test saknas i blocks\: $g" }
    New-Item -ItemType Directory -Force (Split-Path $dst -Parent) | Out-Null
    Copy-Item -Force $src $dst
    (Get-Item $dst).LastWriteTime = Get-Date
    Write-Host "Givet test: $g"
}

$aider = @('aider', '--model ollama_chat/qwen3-coder:30b', '--no-auto-test',
           '--read AGENTS.md', '--read SPEC.md', '--read .loop/current-task.md')
foreach ($r in $reads) { $aider += "--read $r" }
foreach ($g in $given) { $aider += "--read $g" }
foreach ($f in $files) { $aider += "--file $f" }

$testClasses = @(@($files) + @($given) | Where-Object { $_ -like '*Test.java' } |
        ForEach-Object { [IO.Path]::GetFileNameWithoutExtension($_) })
$pathList = $files -join ', '

Write-Host ''
Write-Host "=== $Id $($m.Groups[1].Value) ===" -ForegroundColor Cyan
Write-Host ''
Write-Host '1. Starta aider:' -ForegroundColor Yellow
Write-Host ($aider -join ' ')
Write-Host ''
Write-Host '2. Klistra in prompten:' -ForegroundColor Yellow
Write-Host "Implement the task described in the read-only task file. Follow the read-only agent rules and spec strictly. Create or edit ONLY these files, using exactly these full paths from the repository root: $pathList. Some files are pre-filled skeletons: keep the package, imports, annotations and signatures, and replace every TODO(loop) with working code. Make the build and all tests pass."
Write-Host ''
Write-Host '3. Kör taskens tester i aider (felutskriften hamnar i chatten):' -ForegroundColor Yellow
if ($testClasses.Count -gt 0) {
    Write-Host "/test .\mvnw.cmd -B -q test -Dsurefire.failIfNoSpecifiedTests=false -Dtest=$($testClasses -join ',')"
}
Write-Host ''
Write-Host '4. Klart när hela bygget är grönt (utanför aider):' -ForegroundColor Yellow
Write-Host '.\mvnw.cmd -B -q verify'
