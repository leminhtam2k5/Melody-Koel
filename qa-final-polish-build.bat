@echo off
setlocal
cd /d "C:\Users\ADMIN\Downloads\Melody-Koel"
"C:\xampp\mysql\bin\mysqldump.exe" -u root --single-transaction melody_koel_db > "D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\database-before.sql" 2>"D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\db-backup-error.log"
if errorlevel 1 exit /b 1
"C:\xampp\mysql\bin\mysql.exe" -u root melody_koel_db -e "SELECT s.artist,s.album,COALESCE(u.username,'UNOWNED') AS owner,COALESCE(u.email,'') AS login,COUNT(*) AS tracks,SUM(s.is_active=1 AND s.review_status='APPROVED') AS published FROM songs s LEFT JOIN users u ON u.id=s.uploader_id GROUP BY s.artist,s.album,u.id,u.username,u.email ORDER BY s.artist,s.album,u.username; SELECT COUNT(*) AS follows FROM artist_follows; SHOW CREATE TABLE users;" > "D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\owners-before.tsv" 2>&1
set "JAVA_HOME=C:\Users\ADMIN\Downloads\jdk17\jdk-17.0.21.1+2"
set "PATH=%JAVA_HOME%\bin;%PATH%"
call "C:\Program Files\Apache NetBeans\java\maven\bin\mvn.cmd" -o package > "D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\build.log" 2>&1
echo MavenExit=%ERRORLEVEL%>>"D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\build.log"
