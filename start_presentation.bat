@echo off
chcp 65001 > nul
cd /d "%~dp0"
echo ============================================================
echo   해들마당 3D 웹 발표자료 실행기 (인터넷·파이썬 불필요)
echo   ※ 발표가 끝날 때까지 이 검은 창을 닫지 마세요!
echo ============================================================

where python >nul 2>nul
if %errorlevel%==0 (
  echo [Python 내장 서버로 실행합니다: http://localhost:8765/index.html]
  start "" "http://localhost:8765/index.html"
  python -m http.server 8765
  goto :eof
)

echo [Windows 내장 PowerShell 서버로 실행합니다: http://localhost:8765/index.html]
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0_serve.ps1" -Port 8765 -Root "%~dp0"
pause
