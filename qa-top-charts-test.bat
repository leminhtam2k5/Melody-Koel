@echo off
node "D:\Downloads\Melody-Koel-pre-top-charts-2026-12-18\test-charts.cjs" > "D:\Downloads\Melody-Koel-pre-top-charts-2026-12-18\qa.log" 2>&1
echo QAExit=%ERRORLEVEL%>>"D:\Downloads\Melody-Koel-pre-top-charts-2026-12-18\qa.log"
