@echo off

start cmd /k "cd /d C:\Users\c9812\Documents\Software_development\My_Projects\Productivity && python -m backend.app"

start cmd /k "cd /d C:\Users\c9812\Documents\Software_development\My_Projects\Productivity\frontend && npm run dev"

timeout /t 2 >nul
start http://localhost:5174
