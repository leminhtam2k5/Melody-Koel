@echo off
cd /d "%~dp0"
"C:\xampp\mysql\bin\mysql.exe" -u root < "..\database\upgrade_play_count.sql" > upgrade-play-count.log 2>&1
exit /b %errorlevel%
