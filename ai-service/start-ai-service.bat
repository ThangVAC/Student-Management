@echo off
echo Starting AI Face Recognition Service...
echo.
echo Checking Python installation...
python --version
echo.

echo Installing dependencies if needed...
pip install -r requirements.txt
echo.

echo Starting AI Service on http://localhost:8080...
echo Press Ctrl+C to stop the service
echo.

python main.py

pause
