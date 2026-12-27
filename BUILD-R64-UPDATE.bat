@echo off
setlocal
cd /d "%~dp0"
if errorlevel 1 exit /b 1
> "BUILD-AIO.log" echo The R64 update build has not started for this attempt.
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0Build-AIO.ps1" -InventoryR64
set "OuroborosR64Result=%errorlevel%"
if not "%OuroborosR64Result%"=="0" goto finished
"%SystemRoot%\System32\findstr.exe" /b /c:"SUCCESS: " "BUILD-AIO.log" >nul 2>&1
if errorlevel 1 set "OuroborosR64Result=1"
if not exist "dist\Ouroboros_R64_Unified_Inventory_Header_Game_Update.zip" set "OuroborosR64Result=1"
:finished
if not "%OuroborosR64Result%"=="0" echo R64 build failed. See BUILD-AIO.log in this folder.
pause
exit /b %OuroborosR64Result%
