@echo off
cd /d "%~dp0"
node plays-artwork-smoke.cjs > plays-artwork-smoke.log 2>&1
exit /b %errorlevel%
