<#
  verify-facit.ps1: kör hela bygget (mvnw verify) mot facit för T31-T37 i en tillfällig git worktree.
  Din arbetsyta rörs inte. Resultatet hamnar i .loop\facit-verify.log.

  Användning (från repots rot):
    powershell -ExecutionPolicy Bypass -File .\tools\verify-facit.ps1
#>
$ErrorActionPreference = 'Stop'
$Root = Split-Path $PSScriptRoot -Parent
$Facit = Join-Path $Root 'blocks\facit'
$Wt = Join-Path (Split-Path $Root -Parent) 'kson-facit-check'
$LoopDir = Join-Path $Root '.loop'
$Log = Join-Path $LoopDir 'facit-verify.log'
New-Item -ItemType Directory -Force $LoopDir | Out-Null
Set-Location $Root

if (Test-Path $Wt) {
    & git worktree remove --force $Wt 2>$null
    if (Test-Path $Wt) { Remove-Item -Recurse -Force $Wt }
}
& git worktree add --detach $Wt HEAD
if ($LASTEXITCODE -ne 0) { throw 'git worktree add misslyckades' }

try {
    Copy-Item -Recurse -Force (Join-Path $Facit '*') $Wt
    Copy-Item -Recurse -Force (Join-Path $Root '.mvn') $Wt
    Write-Host 'Kör mvnw verify mot facit (tar några minuter, Docker måste vara igång) ...' -ForegroundColor Cyan
    Push-Location $Wt
    & cmd /c "mvnw.cmd -B verify > `"$Log`" 2>&1"
    $code = $LASTEXITCODE
    Pop-Location
    if ($code -eq 0) {
        Write-Host 'Facit är grönt.' -ForegroundColor Green
    } else {
        Write-Host "Facit är rött. Se $Log" -ForegroundColor Red
    }
}
finally {
    Set-Location $Root
    & git worktree remove --force $Wt 2>$null
    if (Test-Path $Wt) { Remove-Item -Recurse -Force $Wt }
}
