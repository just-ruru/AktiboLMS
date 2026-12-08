# start-backend.ps1
#
# One-command backend startup for AktiboLMS.
#
#   .\backend\start-backend.ps1     (run from repo root)
#   or
#   cd backend; .\start-backend.ps1
#
# What it does:
#   1. On first run, generates a 64-byte random JWT secret and saves it to
#      backend/.env (gitignored — never committed).
#   2. On every run, loads JWT_SECRET from backend/.env into this PowerShell
#      session so Spring Boot's ${JWT_SECRET} placeholder resolves to a real,
#      non-placeholder value.
#   3. Starts the backend with `mvn spring-boot:run` on http://localhost:8080.
#
# The secret is generated ONCE and persisted, so your existing login tokens
# keep working across restarts. Re-run only if you want to rotate the secret
# (which invalidates all outstanding tokens — users must sign in again).

$ErrorActionPreference = 'Stop'

# Resolve the directory this script lives in so it works from any CWD.
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$envFile   = Join-Path $scriptDir '.env'

# --- Step 1: ensure .env exists with a JWT_SECRET ---------------------------
if (-not (Test-Path $envFile)) {
    $bytes = New-Object byte[] 64
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $secret = [Convert]::ToBase64String($bytes)

    "JWT_SECRET=$secret" | Out-File -FilePath $envFile -Encoding utf8

    Write-Host "Generated new JWT secret and saved to $envFile" -ForegroundColor Green
    Write-Host "This secret is persisted; existing login tokens remain valid across restarts." -ForegroundColor Cyan
    Write-Host ""
}

# --- Step 2: load JWT_SECRET into this session ------------------------------
$envContent = Get-Content $envFile -Raw
$match = [regex]::Match($envContent, '(?m)^\s*JWT_SECRET=(.*)$')

if (-not $match.Success) {
    Write-Error "JWT_SECRET not found in $envFile. Delete .env and re-run to regenerate."
}

$env:JWT_SECRET = $match.Groups[1].Value.Trim()
Write-Host "JWT_SECRET loaded into this session." -ForegroundColor Cyan

# --- Step 3: start the backend ----------------------------------------------
# Maven must run from this directory (where pom.xml lives), no matter where
# the user invoked the script from.
Push-Location $scriptDir
try {
    Write-Host "Starting backend on http://localhost:8080 ..." -ForegroundColor Cyan
    mvn.cmd spring-boot:run
}
finally {
    Pop-Location
}
