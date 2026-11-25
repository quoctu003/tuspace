@echo off
chcp 65001 >nul
echo ========================================================
echo   TU SPACE 3D - DONG BO DU AN LEN GITHUB (quoctu003/Tu)
echo ========================================================
cd /d "%~dp0"
git status
git branch -M main
git remote remove origin 2>nul
git remote add origin https://github.com/quoctu003/Tu.git
echo.
echo Dang day toan bo ma nguon len https://github.com/quoctu003/Tu.git ...
git push -u origin main --force
echo.
echo Hoan tat! Hay mo https://github.com/quoctu003/Tu de kiem tra.
pause
