@echo off
cd /d "%~dp0"
node player-queue-smoke.cjs > player-queue-smoke.log 2>&1
exit /b %errorlevel%
