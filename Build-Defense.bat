@echo off
setlocal
cd /d "%~dp0"
set "JAVA_HOME=C:\Users\ADMIN\Downloads\jdk17\jdk-17.0.21.1+2"
set "PATH=%JAVA_HOME%\bin;%PATH%"
set "MAVEN=C:\Program Files\Apache NetBeans\java\maven\bin\mvn.cmd"
set "LOG=%~dp0defense-build.log"
> "%LOG%" echo Clean Maven build - %DATE% %TIME%
call "%MAVEN%" -o clean package >> "%LOG%" 2>&1
set "RESULT=%ERRORLEVEL%"
>> "%LOG%" echo MAVEN_EXIT=%RESULT%
type "%LOG%"
echo Build only - no Tomcat deployment and no database changes.
exit /b %RESULT%
