@echo off
rem 사진 픽셀화: photos\cropped -> public\assets\bg (app.monopro.org/pixel, 16색) -> 용량 줄이기
chcp 65001 >nul
cd /d "%~dp0"
call npm run pixelate
python scripts\shrink_bg.py
echo.
pause
