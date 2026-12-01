# SwingScout one-time setup: installs packages, links the Expo project,
# registers your iPhone, and starts the iPhone build in Expo's cloud.
# Run from this folder:  powershell -ExecutionPolicy Bypass -File .\setup.ps1

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$env:EAS_NO_VCS = "1"   # build from this folder without needing a git repo

Write-Host "`n[1/5] Installing packages..." -ForegroundColor Yellow
npm install

Write-Host "`n[2/5] Checking your Expo sign-in..." -ForegroundColor Yellow
npx --yes eas-cli@latest whoami
if ($LASTEXITCODE -ne 0) { npx --yes eas-cli@latest login }

Write-Host "`n[3/5] Linking this folder to a SwingScout project on your Expo account..." -ForegroundColor Yellow
npx --yes eas-cli@latest init

Write-Host "`n[4/5] Registering your iPhone." -ForegroundColor Yellow
Write-Host "Choose 'Website', then open the link or QR code ON YOUR IPHONE and install the profile." -ForegroundColor Cyan
npx --yes eas-cli@latest device:create
Read-Host "Press Enter after the profile is installed on your iPhone"

Write-Host "`n[5/5] Starting the iPhone build (sign in with your Apple ID when asked)..." -ForegroundColor Yellow
npx --yes eas-cli@latest build --profile development --platform ios --no-wait

Write-Host "`nDone. The build is running in Expo's cloud (about 15-25 minutes)." -ForegroundColor Green
Write-Host "Tell Claude it's started - it will watch the build and send you the install link." -ForegroundColor Green
