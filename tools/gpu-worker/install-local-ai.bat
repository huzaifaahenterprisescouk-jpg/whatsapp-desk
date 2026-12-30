@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install-local-ai.ps1" %*
pause
