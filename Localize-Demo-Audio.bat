@echo off
setlocal EnableExtensions
cd /d "%~dp0"
set "MEDIA=%USERPROFILE%\MelodyKoel-media"
if defined MELODY_MEDIA_DIR set "MEDIA=%MELODY_MEDIA_DIR%"
if not exist "%MEDIA%" mkdir "%MEDIA%"
set "MYSQL=C:\xampp\mysql\bin\mysql.exe"
set "DATABASE=melody_koel_db"
if defined MELODY_CACHE_DATABASE if not defined MELODY_MEDIA_DIR (
  echo Set MELODY_MEDIA_DIR when caching media for a separate database.
  exit /b 1
)
if defined MELODY_CACHE_DATABASE set "DATABASE=%MELODY_CACHE_DATABASE%"
set "CACHE_LOG=%~dp0local-audio-check.txt"
if defined MELODY_CACHE_LOG set "CACHE_LOG=%MELODY_CACHE_LOG%"
set "JAVA=java.exe"
if defined JAVA_HOME set "JAVA=%JAVA_HOME%\bin\java.exe"
if not defined JAVA_HOME if exist "%USERPROFILE%\Downloads\jdk17\jdk-17.0.21.1+2\bin\java.exe" set "JAVA=%USERPROFILE%\Downloads\jdk17\jdk-17.0.21.1+2\bin\java.exe"
> "%CACHE_LOG%" echo Local demo audio migration
"%MYSQL%" -u root -e "SELECT 1" >nul 2>&1
if errorlevel 1 (
  >> "%CACHE_LOG%" echo MySQL unavailable
  exit /b 1
)
call :track 1 4d656c6f-6479-4000-8000-000000000001
call :track 2 4d656c6f-6479-4000-8000-000000000002
call :track 3 4d656c6f-6479-4000-8000-000000000003
call :track 4 4d656c6f-6479-4000-8000-000000000004
call :track 5 4d656c6f-6479-4000-8000-000000000005
call :track 6 4d656c6f-6479-4000-8000-000000000006
call :track 7 4d656c6f-6479-4000-8000-000000000007
call :track 8 4d656c6f-6479-4000-8000-000000000008
call :track 9 4d656c6f-6479-4000-8000-000000000009
call :track 10 4d656c6f-6479-4000-8000-000000000010
call :track 11 4d656c6f-6479-4000-8000-000000000011
call :track 12 4d656c6f-6479-4000-8000-000000000012
>> "%CACHE_LOG%" echo DONE
exit /b 0
:track
set "N=%~1"
set "ID=%~2"
set "SOURCE=https://www.soundhelix.com/examples/mp3/SoundHelix-Song-%N%.mp3"
"%JAVA%" "%~dp0src\main\java\com\melody\util\Mp3File.java" "%MEDIA%\%ID%.mp3" >> "%CACHE_LOG%" 2>&1
if errorlevel 1 (
  curl.exe --fail --location --proto "=https" --connect-timeout 15 --max-time 300 --silent --show-error "%SOURCE%" -o "%MEDIA%\%ID%.part" >> "%CACHE_LOG%" 2>&1
  if errorlevel 1 (
    >> "%CACHE_LOG%" echo Track %N% download failed; remote URL preserved
    exit /b 0
  )
  "%JAVA%" "%~dp0src\main\java\com\melody\util\Mp3File.java" "%MEDIA%\%ID%.part" >> "%CACHE_LOG%" 2>&1
  if errorlevel 1 (
    >> "%CACHE_LOG%" echo Track %N% failed MP3 validation; remote URL preserved
    exit /b 0
  )
  move /y "%MEDIA%\%ID%.part" "%MEDIA%\%ID%.mp3" >nul
  if errorlevel 1 (
    >> "%CACHE_LOG%" echo Track %N% could not be installed; remote URL preserved
    exit /b 0
  )
)
"%MYSQL%" -u root -N -B "%DATABASE%" -e "UPDATE songs SET audio_url='/MelodyKoel/media/%ID%.mp3' WHERE audio_url='%SOURCE%'; SELECT COUNT(*) FROM songs WHERE audio_url='/MelodyKoel/media/%ID%.mp3';" >> "%CACHE_LOG%" 2>&1
if errorlevel 1 (
  >> "%CACHE_LOG%" echo Track %N% DB update failed
) else (
  >> "%CACHE_LOG%" echo Track %N% local file available
)
exit /b 0
