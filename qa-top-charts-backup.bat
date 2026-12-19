@echo off
mkdir "D:\Downloads\Melody-Koel-pre-top-charts-2026-12-18" 2>nul
robocopy "C:\Users\ADMIN\Downloads\Melody-Koel\src" "D:\Downloads\Melody-Koel-pre-top-charts-2026-12-18\src" /E /R:0 /W:0 > "D:\Downloads\Melody-Koel-pre-top-charts-2026-12-18\backup.log"
copy /Y "C:\Users\ADMIN\Downloads\Melody-Koel\JAVA-DEFENSE.md" "D:\Downloads\Melody-Koel-pre-top-charts-2026-12-18\JAVA-DEFENSE.md" >> "D:\Downloads\Melody-Koel-pre-top-charts-2026-12-18\backup.log"
"C:\xampp\mysql\bin\mysql.exe" -u root melody_koel_db -e "SELECT id,title,play_count FROM songs WHERE is_active=1 AND review_status='APPROVED' ORDER BY play_count DESC,id DESC LIMIT 10; SELECT COUNT(*) AS played_tracks FROM songs WHERE is_active=1 AND review_status='APPROVED' AND play_count>0;" > "D:\Downloads\Melody-Koel-pre-top-charts-2026-12-18\chart-before.tsv" 2>&1
echo BACKUP COMPLETE>>"D:\Downloads\Melody-Koel-pre-top-charts-2026-12-18\backup.log"
