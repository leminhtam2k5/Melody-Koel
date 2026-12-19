@echo off
"C:\xampp\mysql\bin\mysql.exe" -u root < "C:\Users\ADMIN\Downloads\Melody-Koel\database\seed_demo_engagement.sql" > "D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\seed.log" 2>&1
if errorlevel 1 exit /b 1
"C:\xampp\mysql\bin\mysql.exe" -u root melody_koel_db -N -B -e "SELECT id,play_count FROM songs ORDER BY id; SELECT user_id,song_id FROM favorites ORDER BY user_id,song_id; SELECT COUNT(*) FROM users;" > "D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\real-engagement-after.tsv" 2>&1
fc /b "D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\real-engagement-before.tsv" "D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\real-engagement-after.tsv" >> "D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\seed.log"
