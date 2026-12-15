@echo off
setlocal
cd /d "%~dp0"
title Cognitive Learn AI - Local Dev Recovery

echo.
echo ==============================================
echo   COGNITIVE LEARN AI - LOCAL DEV RECOVERY
echo ==============================================
echo.
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\cla_fix_local_dev.ps1"
set "RESULT=%ERRORLEVEL%"
echo.
if not "%RESULT%"=="0" (
  echo Recovery stopped with an error. Read the message above.
  pause
)
exit /b %RESULT%
