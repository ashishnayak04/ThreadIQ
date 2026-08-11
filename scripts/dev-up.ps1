# Install dependencies and start the ThreadIQ stack in separate windows:
#   1. AI service  (uvicorn, port 8100)
#   2. Backend     (tsx watch, port 4000)
#   3. Frontend    (Next.js dev server, port 3000)
#
# Prereqs: PostgreSQL running, backend/.env and ai-service/.env configured.
# Press Ctrl+C in each window to stop; the windows stay open if you rerun this.

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot

function Invoke-In {
    param([string]$Dir, [string[]]$Args)
    Push-Location (Join-Path $root $Dir)
    try {
        & $Args[0] @($Args[1..($Args.Length - 1)])
        if ($LASTEXITCODE -ne 0) { throw "Command failed in $Dir" }
    } finally {
        Pop-Location
    }
}

Write-Host "Installing dependencies..." -ForegroundColor Cyan
Invoke-In "shared" @("npm", "install")
Invoke-In "frontend" @("npm", "install")
Invoke-In "backend" @("npm", "install")

if (-not (Test-Path (Join-Path $root "ai-service\.venv"))) {
    Write-Host "Creating AI service virtualenv..." -ForegroundColor Cyan
    Push-Location (Join-Path $root "ai-service")
    try { python -m venv .venv } finally { Pop-Location }
}
Invoke-In "ai-service" @("$root\ai-service\.venv\Scripts\pip.exe", "install", "-r", "requirements.txt", "-r", "requirements-dev.txt")

Write-Host ""
Write-Host "Starting ThreadIQ stack..." -ForegroundColor Cyan
Write-Host "  AI service  -> http://localhost:8100"
Write-Host "  Backend     -> http://localhost:4000"
Write-Host "  Frontend    -> http://localhost:3000"
Write-Host ""

$ai = Start-Process powershell -ArgumentList "-NoExit", "-Command", "& '$root\ai-service\.venv\Scripts\python.exe' -m uvicorn app.main:app --reload --port 8100", -WorkingDirectory (Join-Path $root "ai-service")
$be = Start-Process powershell -ArgumentList "-NoExit", "-Command", "npm run dev", -WorkingDirectory (Join-Path $root "backend")
$fe = Start-Process powershell -ArgumentList "-NoExit", "-Command", "npm run dev", -WorkingDirectory (Join-Path $root "frontend")

Write-Host "All three services launched in separate windows." -ForegroundColor Green
