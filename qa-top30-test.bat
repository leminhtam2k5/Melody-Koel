@echo off
node "D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\test-top30.cjs" > "D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\qa.log" 2>&1
echo QAExit=%ERRORLEVEL%>>"D:\Downloads\Melody-Koel-pre-top30-demo-2026-12-18\qa.log"
