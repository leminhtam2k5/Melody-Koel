@echo off
cd /d "%~dp0"
node catalog-inspect.cjs > "%~dp0catalog-inspect.log" 2>&1
