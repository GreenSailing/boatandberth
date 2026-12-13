@echo off
rem Copies the website pages made in site\ to the website repository (..\boatandberth.github.io), commits and pushes.
rem Called by site-weekly.bat and site-install.bat. Copies only the generated parts; never deletes anything there.
rem Give "auto" as the first word (the Thursday scheduled task) and it never waits for a key.
setlocal enabledelayedexpansion
cd /d "%~dp0.."
set "AUTO=%~1"
set "WEB=%~dp0..\..\boatandberth.github.io"
if not exist "%WEB%\CNAME" (echo STOP: website folder not found at %WEB%. & goto fail)
for %%f in (index.html sitemap.xml market.json 08cba236614d581b6c68e28b4b1a0073.txt) do copy /y "site\%%f" "%WEB%\%%f" >nul
robocopy "site\img" "%WEB%\img" hero-find-en.webp qr-app.svg learn-costs.webp learn-vhf.webp learn-cards.webp /NFL /NDL /NJH /NJS /NP >nul
for %%d in (get app market models tools newsletter css guides de el es fr it nl) do robocopy "site\%%d" "%WEB%\%%d" /E /NFL /NDL /NJH /NJS /NP >nul
echo Website files copied.
rem git: on the PATH, or the one that comes with GitHub Desktop, or Git for Windows
set "GIT="
where git >nul 2>&1 && set "GIT=git"
if not defined GIT for /d %%d in ("%LOCALAPPDATA%\GitHubDesktop\app-*") do if exist "%%d\resources\app\git\cmd\git.exe" set "GIT=%%d\resources\app\git\cmd\git.exe"
if not defined GIT if exist "%ProgramFiles%\Git\cmd\git.exe" set "GIT=%ProgramFiles%\Git\cmd\git.exe"
if not defined GIT (echo STOP: git was not found. & goto fail)
pushd "%WEB%"
echo ==== %date% %time% site-publish > git.log
"!GIT!" add -A >> git.log 2>&1
"!GIT!" commit -m "Website: market pages update (%date%)" >> git.log 2>&1
"!GIT!" push >> git.log 2>&1
if errorlevel 1 (popd & echo Push FAILED, see git.log in the website folder. & goto fail)
echo PUSH OK >> git.log
popd
echo Done: committed and pushed.
rem IndexNow: give GitHub Pages a minute to publish, then tell Bing which pages changed
timeout /t 90 /nobreak >nul
powershell -NoProfile -ExecutionPolicy Bypass -File "tools\indexnow.ps1" >> site-weekly.log 2>&1
if /i not "%AUTO%"=="auto" pause
exit /b 0
:fail
if /i not "%AUTO%"=="auto" pause
exit /b 1
