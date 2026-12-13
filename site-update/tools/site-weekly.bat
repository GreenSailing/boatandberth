@echo off
rem Weekly website update: Market Index, Weekly Pulse, country and model pages, home page, from the collector's latest
rem listings (collector\out, refreshed every 6 hours), then publishes. Runs by itself every Thursday (scheduled task made
rem by tools\site-schedule.bat); can also be double-clicked. Log: site-weekly.log in the app folder.
setlocal
cd /d "%~dp0.."
set "AUTO=%~1"
set "SRC=collector\out"
if not exist "%SRC%\gr.json" set "SRC=data\listings"
echo ==== %date% %time% (listings from %SRC%) > site-weekly.log
node tools\market_export.js %SRC% site\market.json >> site-weekly.log 2>&1 || goto fail
node tools\newsletter.js site >> site-weekly.log 2>&1 || goto fail
node tools\site_market.js site data >> site-weekly.log 2>&1 || goto fail
node tools\site_tools.js site data >> site-weekly.log 2>&1 || goto fail
node tools\site_shell.js site >> site-weekly.log 2>&1 || goto fail
node tools\site_langs.js >> site-weekly.log 2>&1 || goto fail
echo Pages made. >> site-weekly.log
call tools\site-publish.bat %AUTO%
exit /b %errorlevel%
:fail
echo STOP: a step failed, nothing was published. >> site-weekly.log
if /i not "%AUTO%"=="auto" (echo STOP: a step failed, nothing was published. Send Claude site-weekly.log. & pause)
exit /b 1
