@echo off
setlocal
cd /d "%~dp0"
set "MELODY_DEMO_QA_PASSWORD=123123"
node qa\staff-account.cjs > staff-account-qa.log 2>&1
set "MELODY_DEMO_QA_PASSWORD="
exit /b %errorlevel%
