@echo off
echo ============================================
echo   LIV Edu - AI Learning System Backend
echo ============================================
echo.
echo [1/3] Checking Ollama service...
curl -s http://localhost:11434/api/tags >nul 2>&1
if %errorlevel% neq 0 (
    echo WARNING: Ollama is not detected at http://localhost:11434
    echo Please make sure to run in another terminal: ollama serve
    echo And ensure you have pulled: ollama pull llama3.2:1b
    echo.
)

echo [2/3] Activating virtual environment...
cd backend
if exist venv\Scripts\activate.bat (
    call venv\Scripts\activate.bat
) else if exist ..\venv\Scripts\activate.bat (
    call ..\venv\Scripts\activate.bat
) else (
    echo NOTE: Virtual environment not found in backend\venv. Running with system Python...
)

echo [3/3] Starting FastAPI backend on port 8000...
echo API documentation will be available at: http://localhost:8000/docs
echo.
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
pause
