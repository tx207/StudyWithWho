@echo off
cd /d "%~dp0"
py -3 launcher.py --root ..
if errorlevel 1 python launcher.py --root ..
pause
