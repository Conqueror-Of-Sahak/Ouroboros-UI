@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "OuroborosBuildPause=1"
set "OuroborosOpenDist=0"
set "OuroborosBuildResult=1"
set "OuroborosStartupLog="
if /i "%~1"=="--no-pause" set "OuroborosBuildPause=0"
if /i "%~2"=="--open-dist" set "OuroborosOpenDist=1"
echo.
echo Checking the Ouroboros UI R82 Approved Frame and Menu Layouts build kit...
for %%I in ("%~dp0.") do (
  if /i "%%~dI"=="C:" goto wrongdrive
  if /i "%%~dI"=="%SystemDrive%" goto wrongdrive
)
cd /d "%~dp0"
if errorlevel 1 goto foldererror
set "OuroborosStartupLog=%~dp0BUILD-STARTUP.log"
> "%OuroborosStartupLog%" echo Ouroboros UI - R82 Approved Frame and Menu Layouts startup
if errorlevel 1 goto logerror
>> "%OuroborosStartupLog%" echo Build folder: "%~dp0"
if not exist "Build-AIO.ps1" goto missingbuilder
if not exist "build-tools\Build-Storage.ps1" goto missingstorage
if not exist "build-tools\FixedPackage.json" goto missingpackage
rem Build-Storage.ps1 validates and creates TEMP, TMP, TMPDIR and cache folders.
rem Keep storage handling in PowerShell so unset variables are safe.
>> "%OuroborosStartupLog%" echo Storage will be validated by the PowerShell build.
set "OuroborosPowerShell=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
rem A 32-bit caller can reach native 64-bit PowerShell through Sysnative.
if exist "%SystemRoot%\Sysnative\WindowsPowerShell\v1.0\powershell.exe" set "OuroborosPowerShell=%SystemRoot%\Sysnative\WindowsPowerShell\v1.0\powershell.exe"
if not exist "%OuroborosPowerShell%" goto missingpowershell
>> "%OuroborosStartupLog%" echo PowerShell: "%OuroborosPowerShell%"
rem Clear an old success transcript before attempting to start PowerShell.
> "BUILD-AIO.log" echo The native build has not started for this attempt.
if errorlevel 1 goto logerror
echo Starting PowerShell and the native build. Progress will appear below.
echo Startup errors are saved in BUILD-STARTUP.log.
"%OuroborosPowerShell%" -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0Build-AIO.ps1" 2>> "%OuroborosStartupLog%"
set "OuroborosBuildResult=%errorlevel%"
>> "%OuroborosStartupLog%" echo PowerShell exit code: %OuroborosBuildResult%
if not "%OuroborosBuildResult%"=="0" goto buildfailed
rem PowerShell -File may return 0 after Ctrl+C. Require this attempt's SUCCESS.
"%SystemRoot%\System32\findstr.exe" /b /c:"SUCCESS: " "BUILD-AIO.log" >nul 2>&1
if not "%errorlevel%"=="0" goto incompletebuild
if not exist "dist\Ouroboros_UI_R82_Approved_Frame_FOMOD.zip" goto missingzip
echo.
echo Ouroboros UI candidate FOMOD ZIP created in the dist folder. Install that ZIP with MO2.
>> "%OuroborosStartupLog%" echo SUCCESS: Ouroboros UI candidate build and archive verified.
if "%OuroborosOpenDist%"=="0" goto finish
start "" "%SystemRoot%\explorer.exe" /select,"%~dp0dist\Ouroboros_UI_R82_Approved_Frame_FOMOD.zip"
if errorlevel 1 echo Open the dist folder manually to find the completed ZIP.
goto finish

:wrongdrive
echo Extract the complete source kit to a fresh folder on F:, not the Windows drive.
echo No build was started. Run RUN-ME.bat inside the freshly extracted folder.
goto finish

:foldererror
echo Cannot open the build-kit folder. Extract the complete source kit to F: first.
goto finish

:logerror
echo Cannot write the build logs in this folder. Check that the folder is writable.
echo Build folder: "%~dp0"
set "OuroborosBuildResult=1"
goto finish

:missingbuilder
>> "%OuroborosStartupLog%" echo ERROR: Build-AIO.ps1 is missing. Extract the complete Ouroboros source kit here.
goto buildfailed

:missingstorage
>> "%OuroborosStartupLog%" echo ERROR: build-tools\Build-Storage.ps1 is missing. Extract the complete Ouroboros source kit here.
goto buildfailed

:missingpackage
>> "%OuroborosStartupLog%" echo ERROR: build-tools\FixedPackage.json is missing. Extract the complete Ouroboros source kit here.
goto buildfailed

:missingpowershell
>> "%OuroborosStartupLog%" echo ERROR: Windows PowerShell was not found at "%OuroborosPowerShell%".
goto buildfailed

:incompletebuild
set "OuroborosBuildResult=1"
>> "%OuroborosStartupLog%" echo ERROR: This attempt did not complete successfully. An older ZIP is not a new build.
goto buildfailed

:missingzip
set "OuroborosBuildResult=1"
>> "%OuroborosStartupLog%" echo ERROR: The builder reported success but the Ouroboros UI candidate ZIP is missing from dist.
goto buildfailed

:buildfailed
echo.
type "%OuroborosStartupLog%"
echo.
echo Build did not finish. The startup details above are in BUILD-STARTUP.log.
echo BUILD-AIO.log contains the native build details if PowerShell started.
echo Send BUILD-STARTUP.log if you need help with this error.

:finish
if "%OuroborosBuildPause%"=="1" pause
exit /b %OuroborosBuildResult%
