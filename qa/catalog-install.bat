@echo off
cd /d "%~dp0"
node catalog-install.cjs > "%~dp0catalog-install.log" 2>&1
