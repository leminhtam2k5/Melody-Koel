@echo off
setlocal
cd /d "%~dp0"
set "JAVA_HOME=C:\Users\ADMIN\Downloads\jdk17\jdk-17.0.21.1+2"
set "PATH=%JAVA_HOME%\bin;%PATH%"
set "MAVEN=C:\Program Files\Apache NetBeans\java\maven\bin\mvn.cmd"
set "TOMCAT_HOME=C:\Users\ADMIN\Downloads\apache-tomcat-10.1.57-windows-x64\apache-tomcat-10.1.57"
set "CATALINA_HOME=%TOMCAT_HOME%"

echo ========================================
echo        MELODY - BUILD AND START
echo ========================================
if not exist "%JAVA_HOME%\bin\java.exe" (
  echo Java 17 was not found. Check JAVA_HOME in this file.
  pause
  exit /b 1
)
if not exist "%MAVEN%" (
  echo Maven was not found. Build the project from NetBeans instead.
  pause
  exit /b 1
)
if not exist "%TOMCAT_HOME%\bin\startup.bat" (
  echo Tomcat 10.1 was not found. Edit TOMCAT_HOME in this file.
  pause
  exit /b 1
)

echo Installing bundled licensed music files...
call "%~dp0Install-Catalog-Media.bat"
if errorlevel 1 (
  echo Catalog media installation failed. No database changes were attempted.
  pause
  exit /b 1
)

echo Checking and upgrading XAMPP database...
"C:\xampp\mysql\bin\mysql.exe" -u root -e "SELECT 1" >nul 2>&1
if errorlevel 1 (
  echo Start MySQL in XAMPP before running Melody.
  pause
  exit /b 1
)
"C:\xampp\mysql\bin\mysql.exe" -u root < "database\melody_koel_db.sql"
if errorlevel 1 (
  echo Database initialization failed.
  pause
  exit /b 1
)
echo Stopping any previous Melody Tomcat instance...
call "%TOMCAT_HOME%\bin\shutdown.bat" >nul 2>&1
timeout /t 2 /nobreak >nul

call "%MAVEN%" clean package
if errorlevel 1 (
  echo.
  echo BUILD FAILED. Read the Maven error above.
  pause
  exit /b 1
)

copy /Y "target\MelodyKoel.war" "%TOMCAT_HOME%\webapps\MelodyKoel.war"
if errorlevel 1 (
  echo Could not copy the WAR into Tomcat.
  pause
  exit /b 1
)

call "%TOMCAT_HOME%\bin\startup.bat"
timeout /t 5 /nobreak >nul
start "" "http://localhost:8080/MelodyKoel/"
echo.
echo Melody has been deployed. Keep Tomcat running while using the website.
pause
endlocal
