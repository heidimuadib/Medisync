@echo off
echo ========================================
echo    MediSync Network Startup Script
echo ========================================
echo.

REM Get the local IP address automatically
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /r /c:"IPv4 Address"') do (
    set LOCAL_IP=%%a
    goto :found_ip
)
:found_ip

REM Clean up the IP address (remove spaces and extra characters)
set LOCAL_IP=%LOCAL_IP: =%
set LOCAL_IP=%LOCAL_IP:(=%
set LOCAL_IP=%LOCAL_IP:)=%

echo Detected local IP: %LOCAL_IP%
echo.
echo This will start both servers with network access:
echo.
echo Backend Server:
echo - Localhost: http://localhost:3001
echo - Network IP: http://%LOCAL_IP%:3001
echo.
echo Web App:
echo - Localhost: http://localhost:5173
echo - Network IP: http://%LOCAL_IP%:5173
echo.
echo Mobile App can access via: http://%LOCAL_IP%:8081
echo.

echo Environment variables will be set in each server window.
echo.
echo Starting both servers...
echo.

REM Start backend in a new window with environment variables
start "MediSync Backend" cmd /k "cd Medisync\backend && set CORS_ORIGINS=http://localhost:8081,http://%LOCAL_IP%:8081,http://localhost:5173,http://%LOCAL_IP%:5173 && set CORS_ALLOW_ALL=true && set LOCAL_IP_ADDRESS=%LOCAL_IP% && npm run dev"

REM Wait a moment for backend to start
timeout /t 3 /nobreak > nul

REM Start web app in a new window with environment variables
start "MediSync Web App" cmd /k "cd Medisync\web && set VITE_API_URL=http://%LOCAL_IP%:3001/api && set VITE_SOCKET_URL=http://%LOCAL_IP%:4000 && npm run dev"

echo.
echo Both servers are starting in separate windows.
echo.
echo You can now access:
echo - Web App: http://%LOCAL_IP%:5173
echo - Backend API: http://%LOCAL_IP%:3001
echo.
echo Press any key to exit this startup script...
pause > nul

