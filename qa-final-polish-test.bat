@echo off
where node > "D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\node-path.log" 2>&1
node "D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\final-polish-qa.cjs" > "D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\qa.log" 2>&1
echo QAExit=%ERRORLEVEL%>>"D:\Downloads\Melody-Koel-pre-final-polish-2026-12-18\qa.log"
