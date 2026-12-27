@echo off
setlocal
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0build-tools\Remove-RetiredAssets-R53.ps1" -Project "%~dp0."
set "r53_result=%errorlevel%"
pause
exit /b %r53_result%
