@echo off
setlocal
cd /d "%~dp0"
set "LOG=%~dp0defense-route-qa.log"
if exist "D:\node-v24.21.0-win-x64\node.exe" (
  "D:\node-v24.21.0-win-x64\node.exe" qa\defense-route-smoke.cjs > "%LOG%" 2>&1
) else (
  node qa\defense-route-smoke.cjs > "%LOG%" 2>&1
)
set "RESULT=%ERRORLEVEL%"
>> "%LOG%" echo ROUTE_QA_EXIT=%RESULT%
type "%LOG%"
exit /b %RESULT%
