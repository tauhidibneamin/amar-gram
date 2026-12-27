@echo off
setlocal
cd /d "%~dp0"
echo =====================================
echo   ONE-TIME GITHUB UPDATE CONNECTION
echo =====================================
where git >nul 2>nul
if errorlevel 1 (
  echo Git is not installed. Install Git for Windows first:
  echo https://git-scm.com/download/win
  pause
  exit /b 1
)
set /p REPO_URL=Paste your EMPTY GitHub repository HTTPS URL: 
if "%REPO_URL%"=="" (echo No URL entered.& pause & exit /b 1)
if not exist .git git init
 git add .
 git commit -m "Initial Amar Gram project"
if errorlevel 1 (
  echo Commit failed. If Git asks for identity, run:
  echo git config --global user.name "Your Name"
  echo git config --global user.email "you@example.com"
  echo Then run this file again.
  pause
  exit /b 1
)
git branch -M main
git remote remove origin >nul 2>nul
git remote add origin "%REPO_URL%"
git push -u origin main
if errorlevel 1 (
  echo GitHub connection or push failed. Check the repository URL and sign-in.
  pause
  exit /b 1
)
echo Connected. Next time, run update.bat only.
pause
