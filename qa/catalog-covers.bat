@echo off
cd /d "%~dp0"
node catalog-covers.cjs > "%~dp0catalog-covers.log" 2>&1
