@echo off
chcp 65001 >nul
title Крестики-нолики
python --version >nul 2>&1
if %errorlevel% == 0 (
    start http://localhost:8000
    python -m http.server 8000
    exit
)
node --version >nul 2>&1
if %errorlevel% == 0 (
    start http://localhost:8000
    npx -y http-server -p 8000
    exit
)
echo Установите Python или Node.js
pause

