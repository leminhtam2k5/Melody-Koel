@echo off
cd /d "%~dp0"
node explore-smoke.cjs > explore-smoke.log 2>&1
exit /b %errorlevel%
