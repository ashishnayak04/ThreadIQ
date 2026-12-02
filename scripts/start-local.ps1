# Start an already-built local stack without visible terminal windows or reinstalling packages.
param([int]$WaitSeconds = 90)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$runtime = Join-Path $projectRoot '.tmp-browser/local-stack'
New-Item -ItemType Directory -Path $runtime -Force | Out-Null
$stateFile = Join-Path $runtime 'processes.json'

foreach ($required in @('backend/.env', 'ai-service/.env', 'backend/dist/server.js', 'frontend/.next/BUILD_ID', 'ai-service/.venv/Scripts/python.exe')) {
    if (-not (Test-Path -LiteralPath (Join-Path $projectRoot $required))) {
        throw "Missing $required. Configure .env files and run scripts/check-all.ps1 first."
    }
}

$node = (Get-Command node).Source
$services = @(
    @{ Name = 'ai'; Port = 8100; Executable = (Join-Path $projectRoot 'ai-service/.venv/Scripts/python.exe'); Arguments = '-m uvicorn app.main:app --host 127.0.0.1 --port 8100'; Directory = 'ai-service'; Health = 'http://localhost:8100/health' },
    @{ Name = 'backend'; Port = 4000; Executable = $node; Arguments = ('"' + (Join-Path $projectRoot 'backend/dist/server.js') + '"'); Directory = 'backend'; Health = 'http://localhost:4000/health' },
    @{ Name = 'frontend'; Port = 3000; Executable = $node; Arguments = ('"' + (Join-Path $projectRoot 'frontend/node_modules/next/dist/bin/next') + '" start --hostname 127.0.0.1 --port 3000'); Directory = 'frontend'; Health = 'http://localhost:3000/login' }
)
$owned = @()
if (Test-Path -LiteralPath $stateFile) {
    $owned = Get-Content -LiteralPath $stateFile -Raw | ConvertFrom-Json
}
foreach ($service in $services) {
    $listener = Get-NetTCPConnection -LocalPort $service.Port -State Listen -ErrorAction SilentlyContinue
    if ($listener) {
        $tracked = @($owned | Where-Object { $_.Name -eq $service.Name -and $_.Id -in $listener.OwningProcess })
        if (-not $tracked) { throw "Port $($service.Port) is occupied by an untracked process; stop it before starting this stack." }
    } else {
        $outLog = Join-Path $runtime "$($service.Name).out.log"
        $errLog = Join-Path $runtime "$($service.Name).err.log"
        $previousDebug = $env:DEBUG
        try {
            # Some desktop launchers export DEBUG=release, which is not a Python boolean.
            if ($service.Name -eq 'ai') { $env:DEBUG = 'false' }
            $process = Start-Process -FilePath $service.Executable -ArgumentList $service.Arguments -WorkingDirectory (Join-Path $projectRoot $service.Directory) -WindowStyle Hidden -RedirectStandardOutput $outLog -RedirectStandardError $errLog -PassThru
        } finally {
            $env:DEBUG = $previousDebug
        }
        $owned = @($owned | Where-Object { $_.Name -ne $service.Name })
        $launched = Get-Process -Id $process.Id
        $owned += @{ Name = $service.Name; Id = $process.Id; StartTicks = [string]$launched.StartTime.ToUniversalTime().Ticks }
        ConvertTo-Json -InputObject $owned | Set-Content -LiteralPath $stateFile
    }
    $deadline = (Get-Date).AddSeconds($WaitSeconds)
    $ready = $false
    while ((Get-Date) -lt $deadline) {
        try {
            $response = Invoke-WebRequest -Uri $service.Health -UseBasicParsing -TimeoutSec 3
            if ($response.StatusCode -eq 200) { $ready = $true; break }
        } catch { Start-Sleep -Milliseconds 500 }
    }
    if (-not $ready) { throw "$($service.Name) did not become healthy. Inspect $runtime. Use scripts/stop-local.ps1 to stop launched services." }
    # Windows virtualenv Python may launch another Python process that owns the socket.
    # Record that process as well so both the listener and launcher are released.
    foreach ($connection in @(Get-NetTCPConnection -LocalPort $service.Port -State Listen -ErrorAction Stop)) {
        if ($connection.OwningProcess -notin $owned.Id) {
            $listenerProcess = Get-Process -Id $connection.OwningProcess
            $owned += @{ Name = $service.Name; Id = $listenerProcess.Id; StartTicks = [string]$listenerProcess.StartTime.ToUniversalTime().Ticks }
        }
    }
    ConvertTo-Json -InputObject $owned | Set-Content -LiteralPath $stateFile
    Write-Host "$($service.Name): ready"
}
Write-Host 'ThreadIQ is running at http://localhost:3000/try-on'
Write-Host 'This starts the photo application; genuine live replacement is not enabled.'
