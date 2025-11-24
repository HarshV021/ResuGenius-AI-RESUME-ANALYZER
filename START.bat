@echo off
title ResuGenius - All Services Launcher
color 0A

echo ============================================
echo   RESUGENIUS - AI Resume Analyzer
echo   Starting All Services...
echo ============================================
echo.

REM Check if .env files exist
echo [1/4] Checking configuration...

IF NOT EXIST "server\.env" (
    echo.
    echo ERROR: server\.env not found!
    echo Please copy server\env.example to server\.env and configure it
    pause
    exit /b 1
)

IF NOT EXIST "client\.env" (
    echo.
    echo ERROR: client\.env not found!
    echo Please copy client\env.example to client\.env
    pause
    exit /b 1
)

IF NOT EXIST "py_service\.env" (
    echo.
    echo ERROR: py_service\.env not found!
    echo Please copy py_service\env.example to py_service\.env and add your API key
    pause
    exit /b 1
)

echo    Configuration files found!
echo.

REM Check if MongoDB is running
echo [2/4] Checking MongoDB...
timeout /t 1 /nobreak > nul

echo    Make sure MongoDB is running on localhost:27017
echo    Press Ctrl+C now if MongoDB is not running
timeout /t 3 > nul

echo.
echo [3/4] Installing dependencies (if needed)...
echo.

REM Install server dependencies
cd server
IF NOT EXIST "node_modules" (
    echo    Installing server dependencies...
    call npm install
    IF ERRORLEVEL 1 (
        echo ERROR: Failed to install server dependencies
        pause
        exit /b 1
    )
) ELSE (
    echo    Server dependencies already installed
)
cd ..

REM Install client dependencies
cd client
IF NOT EXIST "node_modules" (
    echo    Installing client dependencies...
    call npm install
    IF ERRORLEVEL 1 (
        echo ERROR: Failed to install client dependencies
        pause
        exit /b 1
    )
) ELSE (
    echo    Client dependencies already installed
)
cd ..

REM Install Python dependencies
cd py_service
echo    Checking Python dependencies...
python -c "import flask" 2>nul
IF ERRORLEVEL 1 (
    echo    Installing Python dependencies...
    pip install -r requirement.txt
    IF ERRORLEVEL 1 (
        echo ERROR: Failed to install Python dependencies
        pause
        exit /b 1
    )
) ELSE (
    echo    Python dependencies already installed
)
cd ..

echo.
echo [4/4] Starting all services...
echo.
echo    1. Python AI Service (http://localhost:8001)
echo    2. Node.js Backend    (http://localhost:5000)
echo    3. React Frontend     (http://localhost:3000)
echo.
echo    This will open 3 terminal windows...
echo    Press any key to continue or Ctrl+C to cancel
pause > nul

REM Start Python service
echo Starting Python AI Service...
start "ResuGenius - Python AI Service" cmd /k "cd py_service && python flask_app.py"
timeout /t 3 > nul

REM Start Node.js backend
echo Starting Node.js Backend...
start "ResuGenius - Node.js Backend" cmd /k "cd server && npm start"
timeout /t 3 > nul

REM Start React frontend
echo Starting React Frontend...
start "ResuGenius - React Frontend" cmd /k "cd client && npm start"
timeout /t 2 > nul

echo.
echo ============================================
echo   ALL SERVICES STARTED!
echo ============================================
echo.
echo   Wait 15-20 seconds for all services to initialize
echo.
echo   Then open: http://localhost:3000
echo.
echo   Press any key to close this window (services will keep running)
echo ============================================
pause > nul

