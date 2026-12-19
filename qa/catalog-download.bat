@echo off
cd /d "%~dp0"
node catalog-download.cjs > "%~dp0catalog-download.log" 2>&1
