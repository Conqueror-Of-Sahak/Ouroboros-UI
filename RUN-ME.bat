@echo off
setlocal EnableExtensions DisableDelayedExpansion
title Ouroboros UI - R85 Recessed Inventory and Menu Parity
echo.
echo Ouroboros UI - R85 Recessed Inventory and Menu Parity
echo Recessed grid, 2K texture exports and current menu source - R85
echo Opening the build console. It will stay open so any error can be read.
cd /d "%~dp0"
if errorlevel 1 goto foldererror
if not exist "BUILD-AIO.bat" goto missingbuilder
if not exist "native\GridInventory\CMakeLists.txt" goto missingpart
if not exist "native\OuroborosHUD\CMakeLists.txt" goto missingpart
if not exist "native\OuroborosDialogue\CMakeLists.txt" goto missingpart
if not exist "build-tools\FixedPackage.json" goto missingpart
if not exist "SOURCE-MANIFEST.json" goto missingpart
if not exist "%SystemRoot%\System32\cmd.exe" goto missingshell
rem A literal command in the kit folder avoids CALL re-expanding folder names.
rem /d skips Command Processor AutoRun; /k retains the console after failure.
"%SystemRoot%\System32\cmd.exe" /d /e:on /v:off /k BUILD-AIO.bat --no-pause --open-dist
exit /b %errorlevel%

:foldererror
echo Cannot open the folder containing RUN-ME.bat.
echo Extract the complete source kit to a fresh folder on F: first.
pause
exit /b 1

:missingpart
echo Required source files are missing. Extract all six R85 full-source parts together, then run PREPARE-SOURCE.bat.
echo START-HERE.txt lists the build steps.
pause
exit /b 1

:missingbuilder
echo BUILD-AIO.bat is missing from this folder.
echo Extract the complete Ouroboros source kit to F:.
pause
exit /b 1

:missingshell
echo Windows Command Prompt could not be found at its Windows system path.
echo System folder: "%SystemRoot%"
pause
exit /b 1
