@echo off
rem Starts ComfyUI by hand (the desktop app does this for you automatically).
set D=%USERPROFILE%\AnimeEngine\ComfyUI_windows_portable
cd /d "%D%" && "%D%\python_embeded\python.exe" -s ComfyUI\main.py --windows-standalone-build --disable-auto-launch
pause
