@echo off
setlocal
cd /d "%~dp0"
echo =====================================
echo       AMAR GRAM - UPDATE
echo =====================================
where git >nul 2>nul
if errorlevel 1 (
  echo Git is not installed. Install Git for Windows once, then try again.
  echo https://git-scm.com/download/win
  pause
  exit /b 1
)
git rev-parse --is-inside-work-tree >nul 2>nul
if errorlevel 1 (
  echo This folder is not connected to the online project repository yet.
  echo One-time GitHub connection is still required.
  echo Ask the project maintainer to connect this folder to the repository.
  pause
  exit /b 1
)
echo Getting the latest project files...
git pull --ff-only
if errorlevel 1 (
  echo Update could not be completed. Your local files were not reset.
  pause
  exit /b 1
)
echo Installing any new dependencies...
npm install
if errorlevel 1 (
  echo Dependency installation failed.
  pause
  exit /b 1
)
echo Update complete. Run start.bat to open the website.
pause
