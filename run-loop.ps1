<#
  run-loop.ps1: kör PLAN.md task för task med aider + lokal modell.

  Användning (från repots rot, på en arbetsbranch, t.ex. agent/v1):
    powershell -ExecutionPolicy Bypass -File .\run-loop.ps1                 # kör alla tasks
    powershell -ExecutionPolicy Bypass -File .\run-loop.ps1 -MaxTasks 1     # pilot: en task
    powershell -ExecutionPolicy Bypass -File .\run-loop.ps1 -NoPush         # pusha inte

  Paus:      New-Item PAUSE   (loopen stannar efter pågående task)
  Fortsätt:  Remove-Item PAUSE; kör skriptet igen
  Ctrl+C:    vid nästa start erbjuds återställning till senaste gröna commit
#>
param(
    [int]$MaxTasks = 100,
    [int]$MaxAttempts = 3,
    [switch]$NoPush,
    [switch]$AutoReset
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
[Console]::OutputEncoding = [Text.Encoding]::UTF8

$Root = $PSScriptRoot
Set-Location $Root
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$PlanPath = Join-Path $Root 'PLAN.md'
$LoopDir = Join-Path $Root '.loop'
$TaskFile = Join-Path $LoopDir 'current-task.md'
$FailureFile = Join-Path $LoopDir 'last-failure.txt'
$VerifyLog = Join-Path $LoopDir 'verify.log'
$RunLog = Join-Path $LoopDir 'run.log'
New-Item -ItemType Directory -Force -Path $LoopDir | Out-Null

function Write-Log([string]$Message) {
    $line = '[{0}] {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message
    Write-Host $line -ForegroundColor Cyan
    [IO.File]::AppendAllText($RunLog, $line + "`r`n", $Utf8NoBom)
}

function Invoke-Git {
    # Kör git utan att fånga stderr (undviker PowerShell 5.1-felet med native stderr).
    & git @args
    if ($LASTEXITCODE -ne 0) { throw "git $($args -join ' ') misslyckades (exit $LASTEXITCODE)" }
}

function Get-GitOutput {
    $out = & git @args
    if ($LASTEXITCODE -ne 0) { throw "git $($args -join ' ') misslyckades (exit $LASTEXITCODE)" }
    return $out
}

function Test-NativeQuiet([scriptblock]$Block) {
    # Kör ett native-kommando tyst och returnerar om det lyckades.
    $old = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    $global:LASTEXITCODE = 1
    try { & $Block *> $null } catch { $ErrorActionPreference = $old; return $false }
    finally { $ErrorActionPreference = $old }
    return ($LASTEXITCODE -eq 0)
}

function Reset-ToHead {
    Invoke-Git reset --hard HEAD -q
    Invoke-Git clean -fdq
}

function Invoke-Verify {
    # Kör via cmd så att Maven-output hamnar i loggfilen utan PowerShell-stderr-problem.
    & cmd /c "mvnw.cmd -B verify > .loop\verify.log 2>&1"
    return ($LASTEXITCODE -eq 0)
}

function Get-NextTask {
    $plan = [IO.File]::ReadAllText($PlanPath, [Text.Encoding]::UTF8)
    $heads = [regex]::Matches($plan, '(?m)^### \[ \] (T\d+): (.+?)\r?$')
    if ($heads.Count -eq 0) { return $null }
    $m = $heads[0]
    $next = [regex]::Match($plan.Substring($m.Index + $m.Length), '(?m)^### ')
    $end = if ($next.Success) { $m.Index + $m.Length + $next.Index } else { $plan.Length }
    $block = $plan.Substring($m.Index, $end - $m.Index).TrimEnd("`r", "`n", '-', ' ')

    $files = @()
    $fm = [regex]::Match($block, '\*\*Files:\*\*\r?\n((?:- `[^`]+`\r?\n?)+)')
    if ($fm.Success) { $files = @([regex]::Matches($fm.Groups[1].Value, '`([^`]+)`') | ForEach-Object { $_.Groups[1].Value }) }
    $reads = @()
    $rm = [regex]::Match($block, '\*\*Read:\*\*\r?\n((?:- `[^`]+`\r?\n?)+)')
    if ($rm.Success) { $reads = @([regex]::Matches($rm.Groups[1].Value, '`([^`]+)`') | ForEach-Object { $_.Groups[1].Value }) }

    if ($files.Count -eq 0) { throw "Task $($m.Groups[1].Value) saknar **Files:**-lista i PLAN.md" }
    return [pscustomobject]@{
        Id    = $m.Groups[1].Value
        Title = $m.Groups[2].Value.Trim()
        Block = $block
        Files = $files
        Reads = $reads
    }
}

function Set-TaskDone([string]$Id) {
    $plan = [IO.File]::ReadAllText($PlanPath, [Text.Encoding]::UTF8)
    $plan = ([regex]"(?m)^### \[ \] ${Id}:").Replace($plan, "### [x] ${Id}:", 1)
    [IO.File]::WriteAllText($PlanPath, $plan, $Utf8NoBom)
}

function Get-ChangedFiles {
    $lines = Get-GitOutput status --porcelain --untracked-files=all
    $files = @()
    foreach ($line in @($lines)) {
        if ([string]::IsNullOrWhiteSpace($line)) { continue }
        $path = $line.Substring(3)
        if ($path -match ' -> ') { $path = ($path -split ' -> ')[1] }
        $files += $path.Trim('"')
    }
    return $files
}

function Repair-MisplacedFiles($Task) {
    # Flyttar filer som hamnat på fel sökväg (t.ex. bara filnamnet i roten) till sökvägen tasken anger.
    $allowed = @($Task.Files | ForEach-Object { $_.Replace('\', '/') })
    $changed = @(Get-ChangedFiles)
    Write-Log "Efter aider: $($changed.Count) ändrade filer: $($changed -join ', ')"
    foreach ($c in $changed) {
        $cn = $c.Replace('\', '/')
        if ($allowed -contains $cn) { continue }
        $leaf = [IO.Path]::GetFileName($cn)
        $target = $null
        foreach ($al in $allowed) { if ([IO.Path]::GetFileName($al) -eq $leaf) { $target = $al; break } }
        if ($null -eq $target) { Write-Log "Ingen matchande taskfil för $cn"; continue }
        $src = Join-Path $Root ($cn.Replace('/', '\'))
        $dst = Join-Path $Root ($target.Replace('/', '\'))
        if (-not (Test-Path -LiteralPath $src -PathType Leaf)) { Write-Log "Hittar inte $src"; continue }
        if ((Test-Path -LiteralPath $dst) -and ((Get-Item -LiteralPath $dst).Length -gt 0)) { Write-Log "Flyttar inte $cn, $target har redan innehåll"; continue }
        Copy-Item -Force -LiteralPath $src -Destination $dst
        Remove-Item -Force -LiteralPath $src
        Write-Log "Flyttade felplacerad fil $cn till $target"
    }
}

function Test-TaskGuard($Task) {
    # Returnerar $null om allt är ok, annars en felbeskrivning.
    $allowed = $Task.Files | ForEach-Object { $_.Replace('\', '/') }
    $changed = Get-ChangedFiles
    $outside = @($changed | Where-Object { $allowed -notcontains $_.Replace('\', '/') })
    if ($outside.Count -gt 0) {
        return "You changed files that are NOT listed for this task: $($outside -join ', '). Only edit the files under **Files**."
    }
    foreach ($f in $Task.Files) {
        $full = Join-Path $Root $f
        if (-not (Test-Path $full)) { return "Required file was not created: $f" }
        if ((Get-Item $full).Length -eq 0) { return "Required file is empty: $f" }
        if ($f -like 'src/test/*Test.java') {
            $content = [IO.File]::ReadAllText($full, [Text.Encoding]::UTF8)
            if ($content -notmatch '@Test') { return "Test file has no @Test methods: $f" }
            if ($content -match '@Disabled') { return "Test file uses @Disabled, which is forbidden: $f" }
        }
    }
    return $null
}

function Save-Failure([string]$Reason) {
    $text = "Previous attempt failed.`r`nReason: $Reason`r`n"
    if (Test-Path $VerifyLog) {
        $log = Get-Content $VerifyLog -Encoding UTF8
        $errors = @($log | Where-Object { $_ -match '\[ERROR\]|FAIL|Exception|expected|but was' } | Select-Object -First 60)
        $text += "`r`nRelevant build output:`r`n" + ($errors -join "`r`n")
    }
    [IO.File]::WriteAllText($FailureFile, $text, $Utf8NoBom)
}

# ---------- Förkontroller ----------
$branch = (Get-GitOutput rev-parse --abbrev-ref HEAD).Trim()
if ($branch -in @('main', 'master')) { throw "Du står på '$branch'. Byt till en arbetsbranch först: git switch -c agent/v1" }

if (-not (Test-NativeQuiet { docker info })) { throw 'Docker svarar inte. Starta Docker Desktop (behövs för Testcontainers).' }

try { Invoke-WebRequest -Uri 'http://127.0.0.1:11434/api/tags' -UseBasicParsing -TimeoutSec 5 | Out-Null }
catch { throw 'Ollama svarar inte på 127.0.0.1:11434. Starta Ollama.' }

if (@(Get-ChangedFiles).Count -gt 0) {
    Write-Log 'Ocommittade ändringar hittades (troligen en avbruten task).'
    $answer = if ($AutoReset) { 'j' } else { Read-Host 'Återställa till senaste gröna commit? Ändringarna försvinner. (j/n)' }
    if ($answer -ne 'j') { throw 'Avbrutet. Committa eller ta bort ändringarna själv och kör igen.' }
    Reset-ToHead
}

Write-Log "Kontrollerar att bygget är grönt innan start ..."
if (-not (Invoke-Verify)) { throw "Bygget är rött innan loopen startar. Se $VerifyLog" }

$hasRemote = Test-NativeQuiet { git remote get-url origin }

# ---------- Huvudloop ----------
$done = 0
$runStart = Get-Date
function Format-Duration([TimeSpan]$t) { '{0:00}:{1:00}:{2:00}' -f [int][math]::Floor($t.TotalHours), $t.Minutes, $t.Seconds }
while ($done -lt $MaxTasks) {
    if (Test-Path (Join-Path $Root 'PAUSE')) { Write-Log 'PAUSE-fil hittad. Stoppar. Ta bort den och kör igen för att fortsätta.'; break }

    $task = Get-NextTask
    if ($null -eq $task) { Write-Log 'Alla tasks i PLAN.md är klara!'; break }

    Write-Log "=== $($task.Id): $($task.Title) ==="
    $taskStart = Get-Date
    [IO.File]::WriteAllText($TaskFile, $task.Block, $Utf8NoBom)
    if (Test-Path $FailureFile) { Remove-Item $FailureFile }

    foreach ($f in $task.Files) {
        $dir = Split-Path (Join-Path $Root $f) -Parent
        New-Item -ItemType Directory -Force -Path $dir | Out-Null
    }

    $ok = $false
    $keepCode = $false
    $pathList = $task.Files -join ', '
    for ($attempt = 1; $attempt -le $MaxAttempts; $attempt++) {
        Write-Log "$($task.Id) försök $attempt av $MaxAttempts$(if ($keepCode) { ' (rättar föregående försök)' })"
        $attemptStart = Get-Date
        if (-not $keepCode) { Reset-ToHead }

        # --read på kommandoraden ersätter listan i .aider.conf.yml, så alla läsfiler anges här.
        $aiderArgs = @('--read', 'AGENTS.md', '--read', 'SPEC.md', '--read', '.loop/current-task.md')
        foreach ($r in $task.Reads) { $aiderArgs += @('--read', $r) }
        foreach ($f in $task.Files) { $aiderArgs += @('--file', $f) }
        if ($attempt -gt 1) { $aiderArgs += @('--read', '.loop/last-failure.txt') }
        # Obs: nämn inga andra filnamn i meddelandet, då vill aider lägga till dem som redigerbara.
        if ($keepCode) {
            $message = "The code from the previous attempt fails the build. The failure details are in the read-only failure file you were given. Fix the code so the build and all tests pass. Edit only these files, using exactly these full paths: $pathList."
        } else {
            $message = "Implement the task described in the read-only task file. Follow the read-only agent rules and spec strictly. Create or edit ONLY these files, using exactly these full paths from the repository root: $pathList. Write the tests for every listed behaviour and the production code. Make the build and all tests pass."
            if ($attempt -gt 1) { $message += " An earlier attempt failed. The reason is in the read-only failure file you were given: avoid the same mistake." }
        }
        $aiderArgs += @('--message', $message)

        & aider @aiderArgs
        # aiders exitkod ignoreras: vi kontrollerar själva nedan.

        Repair-MisplacedFiles $task
        $guardError = Test-TaskGuard $task
        if ($null -ne $guardError) {
            Write-Log "Vakten stoppade försöket: $guardError"
            if (Test-Path $VerifyLog) { Remove-Item $VerifyLog }
            Save-Failure $guardError
            $keepCode = $false
            continue
        }

        Write-Log 'Kör mvnw verify ...'
        if (Invoke-Verify) { $ok = $true; break }
        Write-Log "Försök $attempt tog $(Format-Duration ((Get-Date) - $attemptStart))"
        Copy-Item $VerifyLog (Join-Path $LoopDir "$($task.Id)-attempt$attempt-verify.log") -Force
        Write-Log "Bygget rött. Detaljer i .loop\$($task.Id)-attempt$attempt-verify.log"
        Save-Failure 'The build or tests failed.'
        # Första röda försöket: låt nästa försök rätta samma kod. Andra: börja om från ren start.
        $keepCode = -not $keepCode
    }

    if (-not $ok) {
        Write-Log "$($task.Id) misslyckades efter $MaxAttempts försök ($(Format-Duration ((Get-Date) - $taskStart))). Stoppar. Se .loop\last-failure.txt och .loop\verify.log"
        exit 1
    }

    Set-TaskDone $task.Id
    Invoke-Git add -A
    Invoke-Git commit -q -m "$($task.Id): $($task.Title)"
    Write-Log "$($task.Id) klar och committad på $(Format-Duration ((Get-Date) - $taskStart)) (försök $attempt). Total tid: $(Format-Duration ((Get-Date) - $runStart))"

    if ($hasRemote -and -not $NoPush) {
        & git push -q -u origin $branch
        if ($LASTEXITCODE -ne 0) { Write-Log 'Push misslyckades (fortsätter lokalt).' }
    }
    $done++
}

Write-Log "Klart för den här körningen. Tasks avklarade: $done. Total tid: $(Format-Duration ((Get-Date) - $runStart))"
