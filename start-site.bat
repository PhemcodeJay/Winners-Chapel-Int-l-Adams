@echo off
cd /d "%~dp0"
set SESSION_SECRET=dev-secret-local-change-me
set PORT=5000
set NODE_ENV=development
echo Starting WCIA site: homepage at / and admin at /admin ...
node node_modules\tsx\dist\cli.cjs server/index.ts
pause
