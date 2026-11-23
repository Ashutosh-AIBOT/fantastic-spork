@echo off
REM Cosmic on Windows, one command.
REM   install-and-run.cmd            run the packaged app: dist\win-unpacked\Cosmic.exe (or install the setup .exe once)
REM   install-and-run.cmd source     install the code (npm ci) and run it in dev mode (needs Node.js 22 or newer)
cd /d "%~dp0"
if /I "%~1"=="source" goto source
if exist "dist\win-unpacked\Cosmic.exe" ( start "" "dist\win-unpacked\Cosmic.exe" & exit /b 0 )
for %%F in (dist\Cosmic-*-setup.exe) do ( start "" "%%F" & exit /b 0 )
echo No Windows package in dist\. Build it first: npm ci ^&^& npm run package:win
exit /b 1
:source
where node >nul 2>nul || ( echo Node.js 22 or newer is required: https://nodejs.org & exit /b 1 )
call npm ci || exit /b 1
call npm run dev
