@echo off
cd /d "%~dp0"
node featured-hero-smoke.cjs > featured-hero-smoke.log 2>&1
exit /b %errorlevel%
