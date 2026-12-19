@echo off
mkdir "D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18" 2>nul
robocopy "C:\Users\ADMIN\Downloads\Melody-Koel\src" "D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\src" /E /R:0 /W:0 > "D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\backup.log"
robocopy "C:\Users\ADMIN\Downloads\Melody-Koel\database" "D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\database" /E /R:0 /W:0 >> "D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\backup.log"
copy /Y "C:\Users\ADMIN\Downloads\Melody-Koel\JAVA-DEFENSE.md" "D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\JAVA-DEFENSE.md" >> "D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\backup.log"
copy /Y "C:\Users\ADMIN\Downloads\Melody-Koel\README.md" "D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\README.md" >> "D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\backup.log"
"C:\xampp\mysql\bin\mysqldump.exe" -u root --single-transaction melody_koel_db > "D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\database-before.sql" 2>"D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\db-backup-error.log"
if errorlevel 1 exit /b 1
"C:\xampp\mysql\bin\mysql.exe" -u root melody_koel_db -N -B -e "SELECT id,play_count FROM songs ORDER BY id; SELECT user_id,song_id FROM favorites ORDER BY user_id,song_id; SELECT COUNT(*) FROM users;" > "D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\real-engagement-before.tsv" 2>&1
echo BACKUP COMPLETE>>"D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\backup.log"
