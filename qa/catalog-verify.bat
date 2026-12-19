@echo off
cd /d "%~dp0.."
call Build-Defense.bat
if errorlevel 1 exit /b 1
call Check-Defense-JSP.bat
if errorlevel 1 exit /b 1
call Test-Defense-Routes.bat
exit /b %errorlevel%
