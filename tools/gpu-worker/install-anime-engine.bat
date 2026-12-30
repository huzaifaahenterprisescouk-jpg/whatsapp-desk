@echo off
title Install the anime engine
echo This downloads about 28 GB (ComfyUI + anime model + free video model). Keep this window open.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install-anime-engine.ps1"
echo.
pause
