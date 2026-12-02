# Verify every ThreadIQ component. Any failing gate stops the run with a non-zero exit code.

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$servicePython = Join-Path $root 'ai-service/.venv/Scripts/python.exe'
if (-not (Test-Path -LiteralPath $servicePython)) { $servicePython = 'python' }

function Invoke-Gate {
    param([string]$Executable, [string[]]$Arguments)
    & $Executable @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "Verification failed (exit $LASTEXITCODE): $Executable $($Arguments -join ' ')"
    }
}

Write-Host ""
Write-Host "=== ThreadIQ verification ===" -ForegroundColor Cyan
Write-Host ""

# --- Backend (Node.js/Express/Prisma) ---
Push-Location (Join-Path $root "backend")
try {
    Write-Host "[backend] typecheck" -ForegroundColor Yellow
    Invoke-Gate npm @('run', 'typecheck')
    Write-Host "[backend] lint" -ForegroundColor Yellow
    Invoke-Gate npm @('run', 'lint')
    Write-Host "[backend] format:check" -ForegroundColor Yellow
    Invoke-Gate npm @('run', 'format:check')
    Write-Host "[backend] build" -ForegroundColor Yellow
    Invoke-Gate npm @('run', 'build')
    Write-Host "[backend] test" -ForegroundColor Yellow
    Invoke-Gate npm @('test')
} finally {
    Pop-Location
}

# --- AI service (Python/FastAPI) ---
Push-Location (Join-Path $root "ai-service")
try {
    Write-Host "[ai-service] ruff check" -ForegroundColor Yellow
    Invoke-Gate $servicePython @('-m', 'ruff', 'check', 'app', 'tests', 'experiments')
    Write-Host "[ai-service] ruff format" -ForegroundColor Yellow
    Invoke-Gate $servicePython @('-m', 'ruff', 'format', '--check', 'app', 'tests', 'experiments')
    Write-Host "[ai-service] mypy" -ForegroundColor Yellow
    Invoke-Gate $servicePython @('-m', 'mypy', 'app')
    Write-Host "[ai-service] pytest" -ForegroundColor Yellow
    Invoke-Gate $servicePython @('-m', 'pytest', '-q')
} finally {
    Pop-Location
}

# --- Frontend (Next.js) ---
Push-Location (Join-Path $root "frontend")
try {
    Write-Host "[frontend] lint" -ForegroundColor Yellow
    Invoke-Gate npm @('run', 'lint')
    Write-Host "[frontend] build" -ForegroundColor Yellow
    Invoke-Gate npm @('run', 'build')
} finally {
    Pop-Location
}

# --- Shared contracts ---
Push-Location (Join-Path $root "shared")
try {
    Write-Host "[shared] typecheck" -ForegroundColor Yellow
    Invoke-Gate npm @('run', 'typecheck')
    Write-Host "[shared] build" -ForegroundColor Yellow
    Invoke-Gate npm @('run', 'build')
} finally {
    Pop-Location
}

Write-Host ""
Write-Host "All checks passed." -ForegroundColor Green
