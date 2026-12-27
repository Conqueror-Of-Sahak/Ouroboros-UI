@echo off
setlocal
cd /d "%~dp0"
if errorlevel 1 exit /b 1
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0Build-AIO.ps1" -InventoryUpdateOnly
set "r52_result=%errorlevel%"
if not "%r52_result%"=="0" echo R52 build failed. See BUILD-AIO.log in this folder.
pause
exit /b %r52_result%
