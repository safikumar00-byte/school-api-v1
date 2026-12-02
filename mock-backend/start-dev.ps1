# PowerShell Development Startup Script for VisionariesAI SMS
param(
    [switch]$Web,
    [switch]$Android,
    [switch]$Ios
)

Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host "🚀 VisionariesAI SMS - PowerShell Development Startup" -ForegroundColor Cyan
Write-Host "==================================================================`n" -ForegroundColor Cyan

# Check if port 8000 is already running
$backendRunning = $false
try {
    $res = Invoke-RestMethod -Uri "http://127.0.0.1:8000/health" -Method Get -TimeoutSec 2 -ErrorAction SilentlyContinue
    if ($res.status -eq "healthy") {
        $backendRunning = $true
        Write-Host "ℹ️  Mock Backend is already running on port 8000." -ForegroundColor Green
    }
} catch {}

$backendJob = $null
if (-not $backendRunning) {
    Write-Host "📦 Starting Mock Backend on port 8000..." -ForegroundColor Yellow
    $backendJob = Start-Process node -ArgumentList "mock-backend/server.js" -PassThru -NoNewWindow
    
    $ready = $false
    for ($i = 0; $i -lt 25; $i++) {
        Start-Sleep -Milliseconds 400
        try {
            $health = Invoke-RestMethod -Uri "http://127.0.0.1:8000/health" -Method Get -TimeoutSec 1 -ErrorAction SilentlyContinue
            if ($health.status -eq "healthy") {
                $ready = $true
                break
            }
        } catch {}
    }

    if (-not $ready) {
        Write-Host "❌ Failed to reach Mock Backend on port 8000." -ForegroundColor Red
        if ($backendJob) { Stop-Process -Id $backendJob.Id -Force }
        exit 1
    }
    Write-Host "✅ Mock Backend is healthy and ready on http://localhost:8000" -ForegroundColor Green
}

# Configure Expo CLI arguments
$expoArgs = @("start")
if ($Web) { $expoArgs += "--web" }
if ($Android) { $expoArgs += "--android" }
if ($Ios) { $expoArgs += "--ios" }

Write-Host "`n📱 Starting Expo ($($expoArgs -join ' '))..." -ForegroundColor Cyan
$env:EXPO_PUBLIC_MOCK_AUTH = "true"
$env:EXPO_PUBLIC_MOCK_API_URL = "http://localhost:8000"

try {
    & npx expo @expoArgs
} finally {
    if ($backendJob) {
        Write-Host "`n🛑 Stopping background Mock Backend..." -ForegroundColor Yellow
        Stop-Process -Id $backendJob.Id -Force -ErrorAction SilentlyContinue
    }
}
