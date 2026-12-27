@echo off
setlocal
echo BUILD-R60-UPDATE is a compatibility alias for the R61 Modern ARPG update build.
cd /d "%~dp0"
if errorlevel 1 exit /b 1
> "BUILD-AIO.log" echo The R61 update build has not started for this attempt.
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0Build-AIO.ps1" -InventoryR60
set "OuroborosR61Result=%errorlevel%"
if not "%OuroborosR61Result%"=="0" goto finished
"%SystemRoot%\System32\findstr.exe" /b /c:"SUCCESS: " "BUILD-AIO.log" >nul 2>&1
if errorlevel 1 set "OuroborosR61Result=1"
if not exist "dist\Ouroboros_R61_Modern_ARPG_Game_Update.zip" set "OuroborosR61Result=1"
:finished
if not "%OuroborosR61Result%"=="0" echo R61 build failed. See BUILD-AIO.log in this folder.
pause
exit /b %OuroborosR61Result%
