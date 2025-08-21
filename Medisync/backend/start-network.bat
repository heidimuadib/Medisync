@echo off
echo Starting MediSync Backend with Network Access...
echo.
echo This will allow the backend to be accessed from:
echo - Localhost: http://localhost:3001
echo - Network IPs: http://10.219.159.86:3001
echo.
echo Make sure your firewall allows connections on port 3001
echo.

set CORS_ORIGINS=http://localhost:8081,http://10.219.159.86:8081
set CORS_ALLOW_ALL=true

echo Environment variables set:
echo CORS_ORIGINS=%CORS_ORIGINS%
echo CORS_ALLOW_ALL=%CORS_ALLOW_ALL%
echo.

echo Starting backend server...
npm run dev

pause
