# Stop only processes recorded by start-local.ps1; protect against reused process IDs.
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$stateFile = Join-Path $projectRoot '.tmp-browser/local-stack/processes.json'
if (-not (Test-Path -LiteralPath $stateFile)) { Write-Host 'No tracked local stack.'; exit 0 }
$owned = Get-Content -LiteralPath $stateFile -Raw | ConvertFrom-Json
$mismatched = $false
foreach ($entry in $owned) {
    $process = Get-Process -Id $entry.Id -ErrorAction SilentlyContinue
    if ($process -and [string]$process.StartTime.ToUniversalTime().Ticks -eq [string]$entry.StartTicks) {
        Stop-Process -Id $entry.Id
        Write-Host "$($entry.Name): stopped"
    } elseif ($process) {
        $mismatched = $true
        Write-Warning "Skipped reused or unverifiable process ID $($entry.Id)."
    }
}
if ($mismatched) { throw 'Some tracked processes could not be verified; metadata retained.' }
Remove-Item -LiteralPath $stateFile
