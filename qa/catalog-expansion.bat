@echo off
cd /d "%~dp0"
node catalog-expansion.cjs > "%~dp0catalog-expansion.log" 2>&1
