@echo off
setlocal EnableExtensions DisableDelayedExpansion
title Ouroboros UI - Prepare Complete R85 Source
cd /d "%~dp0"
if errorlevel 1 goto foldererror
if not exist "SOURCE-INVENTORY.json" goto missingparts
if not exist "prepare-source-r85.ps1" goto missingparts
if not exist "%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" goto missingpowershell
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0prepare-source-r85.ps1"
set "ouroboros_result=%errorlevel%"
echo.
pause
exit /b %ouroboros_result%

:missingparts
echo Required package files are missing. Extract ALL source ZIP parts into the same fresh folder.
echo Then run PREPARE-SOURCE.bat from the extracted Ouroboros_UI_R85 folder.
pause
exit /b 1

:foldererror
echo Cannot open this source folder. Extract the ZIP parts before running this file.
pause
exit /b 1

:missingpowershell
echo Windows PowerShell could not be found. This helper requires Windows PowerShell 5.1 or newer.
echo The optional prepare_source_r85.py can also prepare the same source when Python 3 is available.
pause
exit /b 1
