@echo off
title StudyWithWho - Website Hub
cd /d "%~dp0website-hub"
py -3 launcher.py --root ..
if errorlevel 1 python launcher.py --root ..
pause
