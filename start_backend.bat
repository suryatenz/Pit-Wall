@echo off
echo Starting F1 Oracle Backend...
cd /d "%~dp0backend"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
