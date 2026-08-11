# Verify every ThreadIQ component. Any failing gate stops the run with a non-zero exit code.

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot

Write-Host ""
Write-Host "=== ThreadIQ verification ===" -ForegroundColor Cyan
Write-Host ""

# --- Backend (Node.js/Express/Prisma) ---
Push-Location (Join-Path $root "backend")
try {
    Write-Host "[backend] typecheck" -ForegroundColor Yellow
    npm run typecheck
    Write-Host "[backend] lint" -ForegroundColor Yellow
    npm run lint
    Write-Host "[backend] format:check" -ForegroundColor Yellow
    npm run format:check
    Write-Host "[backend] build" -ForegroundColor Yellow
    npm run build
    Write-Host "[backend] test" -ForegroundColor Yellow
    npm test
} finally {
    Pop-Location
}

# --- AI service (Python/FastAPI) ---
Push-Location (Join-Path $root "ai-service")
try {
    Write-Host "[ai-service] ruff check" -ForegroundColor Yellow
    ruff check app tests
    Write-Host "[ai-service] ruff format" -ForegroundColor Yellow
    ruff format --check app tests
    Write-Host "[ai-service] mypy" -ForegroundColor Yellow
    mypy app
    Write-Host "[ai-service] pytest" -ForegroundColor Yellow
    pytest -q
} finally {
    Pop-Location
}

# --- Frontend (Next.js) ---
Push-Location (Join-Path $root "frontend")
try {
    Write-Host "[frontend] lint" -ForegroundColor Yellow
    npm run lint
    Write-Host "[frontend] build" -ForegroundColor Yellow
    npm run build
} finally {
    Pop-Location
}

# --- Shared contracts ---
Push-Location (Join-Path $root "shared")
try {
    Write-Host "[shared] typecheck" -ForegroundColor Yellow
    npm run typecheck
    Write-Host "[shared] build" -ForegroundColor Yellow
    npm run build
} finally {
    Pop-Location
}

Write-Host ""
Write-Host "All checks passed." -ForegroundColor Green
