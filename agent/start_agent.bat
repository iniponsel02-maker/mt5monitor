@echo off
title MT5 Live Monitor Agent
cd /d "%~dp0"

echo [INFO] Waiting 15 seconds for MetaTrader 5 terminals to initialize...
timeout /t 15 /nobreak >nul

:loop
echo [INFO] Starting MT5 Collector (%date% %time%)...
python collector.py
echo [WARN] Collector exited with code %errorlevel%. Restarting in 5 seconds...
timeout /t 5 /nobreak >nul
goto loop
