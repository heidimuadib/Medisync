Write-Host "Starting MediSync Backend with Network Access..." -ForegroundColor Green
Write-Host ""
Write-Host "This will allow the backend to be accessed from:" -ForegroundColor Yellow
Write-Host "- Localhost: http://localhost:3001" -ForegroundColor Cyan
Write-Host "- Network IPs: http://[your-ip]:3001" -ForegroundColor Cyan
Write-Host ""
Write-Host "Make sure your firewall allows connections on port 3001" -ForegroundColor Red
Write-Host ""

$env:CORS_ORIGINS = "http://localhost:8081,http://10.219.159.86:8081"
$env:CORS_ALLOW_ALL = "true"

Write-Host "Environment variables set:" -ForegroundColor Yellow
Write-Host "CORS_ORIGINS=$env:CORS_ORIGINS" -ForegroundColor Cyan
Write-Host "CORS_ALLOW_ALL=$env:CORS_ALLOW_ALL" -ForegroundColor Cyan
Write-Host ""

Write-Host "Starting backend server..." -ForegroundColor Green
npm run dev
