@echo off
set "JAVA_HOME=C:\Users\ADMIN\Downloads\jdk17\jdk-17.0.21.1+2"
set "PATH=%JAVA_HOME%\bin;%PATH%"
set "NETBEANS=C:\Program Files\Apache NetBeans\bin\netbeans64.exe"
start "" "%NETBEANS%" --jdkhome "%JAVA_HOME%"
