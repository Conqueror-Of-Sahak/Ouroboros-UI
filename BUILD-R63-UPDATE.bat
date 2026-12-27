@echo off
rem Compatibility entry point; current complete source builds R64.
call "%~dp0BUILD-R64-UPDATE.bat"
exit /b %errorlevel%
