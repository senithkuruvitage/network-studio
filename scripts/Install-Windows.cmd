@echo off
setlocal
set "DEST=%LOCALAPPDATA%\Programs\Network Studio"
if not exist "%DEST%" mkdir "%DEST%"
copy /Y "%~dp0NetworkStudio.exe" "%DEST%\NetworkStudio.exe" >nul || goto fail
copy /Y "%~dp0network-studio.ico" "%DEST%\network-studio.ico" >nul || goto fail
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $w=New-Object -ComObject WScript.Shell; $s=$w.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Network Studio.lnk')); $s.TargetPath=Join-Path $env:DEST 'NetworkStudio.exe'; $s.IconLocation=(Join-Path $env:DEST 'network-studio.ico'); $s.WorkingDirectory=$env:DEST; $s.Save()" || goto fail
echo Installed. Open Network Studio from your desktop.
pause
exit /b 0
:fail
echo Installation failed. Close any running copy or contact IT.
pause
exit /b 1
