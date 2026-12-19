@echo off
setlocal
cd /d "%~dp0"
set "JAVA_HOME=C:\Users\ADMIN\Downloads\jdk17\jdk-17.0.21.1+2"
set "TOMCAT=C:\Users\ADMIN\Downloads\apache-tomcat-10.1.57-windows-x64\apache-tomcat-10.1.57"
set "NETBEANS=C:\Program Files\Apache NetBeans"
set "WEB=%~dp0target\MelodyKoel"
set "LOG=%~dp0defense-jsp-check.log"
if not exist "%WEB%\WEB-INF\classes" exit /b 2
if not exist "%~dp0target\jspc-check" mkdir "%~dp0target\jspc-check"
> "%LOG%" echo JSP precompile check - %DATE% %TIME%
"%JAVA_HOME%\bin\java.exe" -cp "%TOMCAT%\lib\*;%TOMCAT%\bin\tomcat-juli.jar;%NETBEANS%\extide\ant\lib\*;%NETBEANS%\java\ant\lib\*;%WEB%\WEB-INF\lib\*;%WEB%\WEB-INF\classes" org.apache.jasper.JspC -uriroot "%WEB%" -d "%~dp0target\jspc-check" -compile >> "%LOG%" 2>&1
set "RESULT=%ERRORLEVEL%"
>> "%LOG%" echo JSPC_EXIT=%RESULT%
type "%LOG%"
exit /b %RESULT%
