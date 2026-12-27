@echo off
setlocal
cd /d "%~dp0"
if errorlevel 1 exit /b 1
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0Build-AIO.ps1" -InventoryR57
set "r57_result=%errorlevel%"
if not "%r57_result%"=="0" echo R57 build failed. See BUILD-AIO.log in this folder.
pause
exit /b %r57_result%
