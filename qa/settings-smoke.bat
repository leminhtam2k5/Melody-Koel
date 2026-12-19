@echo off
cd /d "%~dp0"
node settings-smoke.cjs > settings-smoke.log 2>&1
exit /b %errorlevel%
