#!/bin/bash

echo "Starting I-LOVE-PPT..."
echo ""

# Start backend
echo "Starting Backend..."
osascript -e 'tell application "Terminal" to do script "cd '$(pwd)'/backend && uvicorn main:app --reload --port 8000"'

sleep 2

# Start frontend
echo "Starting Frontend..."
osascript -e 'tell application "Terminal" to do script "cd '$(pwd)'/frontend2 && npm run dev"'

echo ""
echo "Application started!"
echo "Backend: http://localhost:8000"
echo "Frontend: http://localhost:5173"
