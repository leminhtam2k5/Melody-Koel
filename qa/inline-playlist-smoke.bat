@echo off
cd /d "%~dp0"
node inline-playlist-smoke.cjs > inline-playlist-smoke.log 2>&1
exit /b %errorlevel%
