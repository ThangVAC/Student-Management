#!/usr/bin/env bash
set -euo pipefail

echo "Starting AI Face Recognition Service..."
echo

if command -v python3 >/dev/null 2>&1; then
  PY=python3
elif command -v python >/dev/null 2>&1; then
  PY=python
else
  echo "Python not found. Please install Python 3 and try again."
  exit 1
fi

$PY --version || true
echo
echo "Installing dependencies if needed..."
$PY -m pip install -r requirements.txt
echo
echo "Starting AI Service on http://localhost:8080..."
echo "Press Ctrl+C to stop the service"
echo

exec $PY main.py
