@echo off
title Toyoder RAV4 Game Server
echo ===================================================
echo   TOYODER - 2012 Toyota RAV4 V6 Limited Simulator
echo ===================================================
echo.
echo Starting local static web server to support ES6 Modules...
echo.

:: Open the browser after a 2-second delay to allow the server to boot up
start /b cmd /c "timeout /t 2 /nobreak > nul && start http://localhost:5000"

:: Run the server directly
call npx -y serve -l 5000 .
pause
