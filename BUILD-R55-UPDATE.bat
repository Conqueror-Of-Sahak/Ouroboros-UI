@echo off
setlocal
cd /d "%~dp0"
if errorlevel 1 exit /b 1
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0Build-AIO.ps1" -InventoryR55
set "r55_result=%errorlevel%"
if not "%r55_result%"=="0" echo R55 build failed. See BUILD-AIO.log in this folder.
pause
exit /b %r55_result%
