@echo off
cd /d "%~dp0"
set PORT=5000
echo Starting WCIA static preview: homepage at / and built admin at /admin ...
node preview-static.cjs
pause
