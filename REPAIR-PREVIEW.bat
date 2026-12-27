@echo off
setlocal EnableExtensions DisableDelayedExpansion
title Ouroboros R81 Preview Validation
cd /d "%~dp0"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "build-tools\Validate-R81-Assets.ps1"
if errorlevel 1 (
  echo.
  echo Validation stopped. Read the missing or changed file message above.
  pause
  exit /b 1
)
echo.
echo Current assets verified. Open PC-Preview\START.html.
pause
exit /b 0
