@echo off
setlocal
cd /d "%~dp0"
set "MELODY_DEMO_QA_PASSWORD=123123"
node qa\role-isolation.cjs > role-qa.log 2>&1
set "MELODY_DEMO_QA_PASSWORD="
type role-qa.log
pause
