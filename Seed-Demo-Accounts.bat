@echo off
cd /d "%~dp0"
"C:\xampp\mysql\bin\mysql.exe" -u root < "database\melody_koel_db.sql" > "demo-accounts-check.txt" 2>&1
if errorlevel 1 exit /b 1
"C:\xampp\mysql\bin\mysql.exe" -u root -N -B melody_koel_db -e "SELECT email,role,is_enabled,CASE WHEN email='user@melody.local' AND password_hash='f3113986df794ae8d62d45c460223f7eb9f051507214e7e8d9ab4ce980931514' AND password_salt='e919f671dd62998d8120026cc44072fb' THEN 'SEED_OK' WHEN email='artist@melody.local' AND password_hash='2c3e874c89d260717bcfb0960cff4b8dc8924d225fd52b9500adc4f076023394' AND password_salt='d27f55e1ab88ede55de823f7f582c290' THEN 'SEED_OK' WHEN email='admin@melody.local' AND password_hash='73252f6abf610e0d7b94e8db392231b8673360393a6c264fecfda163c247ad9a' THEN 'SEED_OK' ELSE 'EXISTING_ACCOUNT' END FROM users WHERE email IN ('user@melody.local','artist@melody.local','admin@melody.local') ORDER BY role;" >> "demo-accounts-check.txt" 2>&1
