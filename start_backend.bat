@echo off
echo ============================================
echo   AI FITNESS COACH - Starting Backend
echo ============================================
echo.
echo [1/3] Activating virtual environment...
call venv\Scripts\activate.bat

echo [2/3] Checking Ollama...
curl -s http://localhost:11434/api/tags >nul 2>&1
if %errorlevel% neq 0 (
    echo WARNING: Ollama not detected at localhost:11434
    echo Please run: ollama serve
    echo Then in another terminal: ollama pull llama3.1:8b
    echo.
)

echo [3/3] Starting Flask backend on port 5000...
echo.
python app.py
pause
