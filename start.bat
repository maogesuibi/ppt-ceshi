@echo off
echo Starting I-LOVE-PPT...
echo.

echo Starting Backend...
start cmd /k "cd backend && uvicorn main:app --reload --port 8000"

timeout /t 2 >nul

echo Starting Frontend...
start cmd /k "cd frontend2 && npm run dev"

echo.
echo Application started!
echo Backend: http://localhost:8000
echo Frontend: http://localhost:5173
echo.
pause
