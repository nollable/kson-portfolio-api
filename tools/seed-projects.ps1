# Lägger in eller uppdaterar projekten i tools/seed/projects.json via admin-API:t.
# Kör från repo-roten med API:t igång:
#   powershell -ExecutionPolicy Bypass -File .\tools\seed-projects.ps1
# Mot en annan adress:
#   powershell -ExecutionPolicy Bypass -File .\tools\seed-projects.ps1 -BaseUrl http://localhost:8080
# Finns projektet redan uppdateras det (PUT med versionen som API:t har). Andra projekt rörs inte.
param([string]$BaseUrl = 'http://localhost:8080')
$ErrorActionPreference = 'Stop'

$file = Join-Path $PSScriptRoot 'seed\projects.json'
$projects = Get-Content $file -Raw -Encoding UTF8 | ConvertFrom-Json
$admin = "$BaseUrl/api/admin/projects"

# Skickar JSON som UTF-8, annars blir å, ä och ö fel i PowerShell 5.1.
function Send-Json([string]$Method, [string]$Url, $Body) {
    $json = $Body | ConvertTo-Json -Depth 5
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
    Invoke-RestMethod -Method $Method -Uri $Url -Body $bytes -ContentType 'application/json; charset=utf-8'
}

foreach ($p in $projects) {
    $existing = $null
    try {
        $existing = Invoke-RestMethod -Uri "$admin/$($p.slug)"
    } catch {
        if ($_.Exception.Response.StatusCode.value__ -ne 404) { throw }
    }
    if ($null -eq $existing) {
        Send-Json 'Post' $admin $p | Out-Null
        Write-Host "Skapade      $($p.slug)"
    } else {
        $p | Add-Member -NotePropertyName version -NotePropertyValue $existing.version -Force
        Send-Json 'Put' "$admin/$($p.slug)" $p | Out-Null
        Write-Host "Uppdaterade  $($p.slug)"
    }
}

$slugs = @($projects | ForEach-Object { $_.slug })
$all = Invoke-RestMethod -Uri $admin
foreach ($o in @($all)) {
    if ($slugs -notcontains $o.slug) { Write-Host "Finns också, rörs inte: $($o.slug)" }
}
Write-Host 'Klart.'
