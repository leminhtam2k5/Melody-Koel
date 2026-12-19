@echo off
mkdir "D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18" 2>nul
robocopy "C:\Users\ADMIN\Downloads\Melody-Koel\src" "D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\src" /E /R:0 /W:0 >"D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\backup.log"
robocopy "C:\Users\ADMIN\Downloads\Melody-Koel\database" "D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\database" /E /R:0 /W:0 >>"D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\backup.log"
copy /Y "C:\Users\ADMIN\Downloads\Melody-Koel\pom.xml" "D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\pom.xml" >>"D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\backup.log"
echo BACKUP COMPLETE>>"D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\backup.log"
