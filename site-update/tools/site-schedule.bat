@echo off
rem One-time: makes a Windows scheduled task that runs the weekly website update every Thursday at 09:30 (this PC's
rem clock). The PC must be on and signed in at that time; if it was off, the task runs as soon as it can.
setlocal
set "BAT=%~dp0site-weekly.bat"
schtasks /create /f /tn "Boat and Berth website weekly" /sc weekly /d THU /st 09:30 /tr "\"%BAT%\" auto"
if errorlevel 1 (echo Could not make the task. Tell Claude. & pause & exit /b 1)
powershell -NoProfile -Command "$s = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 1); Set-ScheduledTask -TaskName 'Boat and Berth website weekly' -Settings $s | Out-Null"
echo Done: the website updates itself every Thursday at 09:30.
pause
