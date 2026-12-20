@echo off
cd /d %~dp0
:again
node worker.js
timeout /t 5 >nul
goto again
