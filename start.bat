@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Download it from https://nodejs.org then run this file again.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing packages, first run only...
  call npm install
  if errorlevel 1 ( pause & exit /b 1 )
)
call npm run setup
if errorlevel 1 ( pause & exit /b 1 )
if not exist .next\BUILD_ID (
  echo Building the store, first run only...
  call npm run build
  if errorlevel 1 ( pause & exit /b 1 )
)
echo.
echo Store: http://localhost:3000
echo Admin: http://localhost:3000/admin
echo Close this window to stop the store.
start "" cmd /c "timeout /t 4 >nul & start http://localhost:3000"
call npm start
pause
