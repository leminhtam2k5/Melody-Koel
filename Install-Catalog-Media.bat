@echo off
setlocal
set "SOURCE=%~dp0catalog-media"
if not defined MELODY_MEDIA_DIR set "MELODY_MEDIA_DIR=%USERPROFILE%\MelodyKoel-media"
if not exist "%SOURCE%\6d656c6f-6479-4200-9000-*.mp3" (
  echo Bundled catalog audio not found in "%SOURCE%".
  exit /b 1
)
if not exist "%MELODY_MEDIA_DIR%" mkdir "%MELODY_MEDIA_DIR%"
if errorlevel 1 exit /b 1
copy /Y "%SOURCE%\6d656c6f-6479-4200-9000-*.mp3" "%MELODY_MEDIA_DIR%\" >nul
if errorlevel 1 exit /b 1
copy /Y "%SOURCE%\6d656c6f-6479-4300-9000-*.png" "%MELODY_MEDIA_DIR%\" >nul
if errorlevel 1 exit /b 1
echo Bundled music files installed in "%MELODY_MEDIA_DIR%".
exit /b 0
