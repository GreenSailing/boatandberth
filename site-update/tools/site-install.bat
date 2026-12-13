@echo off
rem One-time: unpacks the new website (site-update.zip in the app folder), publishes it, and sets up the Thursday update.
setlocal
cd /d "%~dp0.."
if not exist "site-update.zip" (echo STOP: site-update.zip not found in %cd%. & pause & exit /b 1)
powershell -NoProfile -Command "Expand-Archive -Path 'site-update.zip' -DestinationPath '.' -Force" || (echo STOP: unpacking failed. Tell Claude. & pause & exit /b 1)
echo Unpacked.
call tools\site-publish.bat auto
if errorlevel 1 (echo Publishing failed: see git.log in the website folder. Tell Claude. & pause & exit /b 1)
call tools\site-schedule.bat
