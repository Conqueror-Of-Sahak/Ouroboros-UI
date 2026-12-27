@echo off
setlocal
cd /d "%~dp0"
if errorlevel 1 exit /b 1
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0Build-AIO.ps1" -InventoryR56
set "r56_result=%errorlevel%"
if not "%r56_result%"=="0" echo R56 build failed. See BUILD-AIO.log in this folder.
pause
exit /b %r56_result%
