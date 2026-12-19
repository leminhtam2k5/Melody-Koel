@echo off
"C:\xampp\mysql\bin\mysql.exe" -u root < "C:\Users\ADMIN\Downloads\Melody-Koel\database\upgrade_artist_profiles.sql" > "D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\migration.log" 2>&1
if errorlevel 1 exit /b 1
copy /b "C:\Users\ADMIN\Downloads\apache-tomcat-10.1.57-windows-x64\apache-tomcat-10.1.57\conf\Catalina\localhost\MelodyKoel.xml"+,, > "D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\deploy.log" 2>&1
echo Reload requested>>"D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\deploy.log"
