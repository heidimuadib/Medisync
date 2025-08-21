Write-Host "========================================" -ForegroundColor Cyan
Write-Host "    MediSync Network Startup Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Get the local IP address automatically
try {
    $localIP = (Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias "Wi-Fi", "Ethernet", "Local Area Connection" | Where-Object {$_.IPAddress -notlike "169.254.*" -and $_.IPAddress -notlike "127.*"} | Select-Object -First 1).IPAddress
    
    if (-not $localIP) {
        # Fallback method
        $localIP = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object {$_.IPAddress -notlike "169.254.*" -and $_.IPAddress -notlike "127.*"} | Select-Object -First 1).IPAddress
    }
} catch {
    Write-Host "Could not automatically detect IP. Using fallback..." -ForegroundColor Yellow
    $localIP = "192.168.1.100" # Fallback IP
}

Write-Host "Detected local IP: $localIP" -ForegroundColor Green
Write-Host ""
Write-Host "This will start both servers with network access:" -ForegroundColor White
Write-Host ""
Write-Host "Backend Server:" -ForegroundColor Cyan
Write-Host "- Localhost: http://localhost:3001" -ForegroundColor White
Write-Host "- Network IP: http://$localIP`:3001" -ForegroundColor White
Write-Host ""
Write-Host "Web App:" -ForegroundColor Cyan
Write-Host "- Localhost: http://localhost:5173" -ForegroundColor White
Write-Host "- Network IP: http://$localIP`:5173" -ForegroundColor White
Write-Host ""
Write-Host "Mobile App can access via: http://$localIP`:8081" -ForegroundColor Yellow
Write-Host ""

Write-Host "Environment variables will be set in each server window." -ForegroundColor Green
Write-Host ""
Write-Host "Starting both servers..." -ForegroundColor Green
Write-Host ""

# Start backend in a new window with environment variables
$backendCommand = "cd 'Medisync\backend'; `$env:CORS_ORIGINS='http://localhost:8081,http://$localIP`:8081,http://localhost:5173,http://$localIP`:5173'; `$env:CORS_ALLOW_ALL='true'; `$env:LOCAL_IP_ADDRESS='$localIP'; npm run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $backendCommand -WindowStyle Normal

# Wait a moment for backend to start
Start-Sleep -Seconds 3

# Start web app in a new window with environment variables
$webCommand = "cd 'Medisync\web'; `$env:VITE_API_URL='http://$localIP`:3001/api'; `$env:VITE_SOCKET_URL='http://$localIP`:4000'; npm run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $webCommand -WindowStyle Normal

Write-Host ""
Write-Host "Both servers are starting in separate windows." -ForegroundColor Green
Write-Host ""
Write-Host "You can now access:" -ForegroundColor White
Write-Host "- Web App: http://$localIP`:5173" -ForegroundColor Cyan
Write-Host "- Backend API: http://$localIP`:3001" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press Enter to exit this startup script..." -ForegroundColor Yellow
Read-Host

