@echo off
mkdir "D:\Downloads\Melody-Koel-pre-artist-route-2026-12-18" 2>nul
robocopy "C:\Users\ADMIN\Downloads\Melody-Koel\src" "D:\Downloads\Melody-Koel-pre-artist-route-2026-12-18\src" /E /R:0 /W:0 > "D:\Downloads\Melody-Koel-pre-artist-route-2026-12-18\backup.log"
copy /Y "C:\Users\ADMIN\Downloads\Melody-Koel\README.md" "D:\Downloads\Melody-Koel-pre-artist-route-2026-12-18\README.md" >> "D:\Downloads\Melody-Koel-pre-artist-route-2026-12-18\backup.log"
copy /Y "C:\Users\ADMIN\Downloads\Melody-Koel\JAVA-DEFENSE.md" "D:\Downloads\Melody-Koel-pre-artist-route-2026-12-18\JAVA-DEFENSE.md" >> "D:\Downloads\Melody-Koel-pre-artist-route-2026-12-18\backup.log"
"C:\xampp\mysql\bin\mysql.exe" -u root -e "SHOW DATABASES LIKE 'melody_koel_db'; USE melody_koel_db; SHOW TABLES; SELECT COUNT(*) AS artist_accounts FROM users WHERE role='ARTIST'; SELECT u.username,COUNT(*) AS published_tracks FROM users u JOIN songs s ON s.uploader_id=u.id WHERE u.role='ARTIST' AND s.is_active=1 AND s.review_status='APPROVED' GROUP BY u.id,u.username;" > "D:\Downloads\Melody-Koel-pre-artist-route-2026-12-18\db-location.log" 2>&1
echo BACKUP COMPLETE>>"D:\Downloads\Melody-Koel-pre-artist-route-2026-12-18\backup.log"
