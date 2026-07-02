@echo off
setlocal

set "PROJECT_DIR=%~dp0"
set "BACKEND_DIR=%PROJECT_DIR%backend"
set "FRONTEND_DIR=%PROJECT_DIR%frontend"

echo Starting Retail POS infrastructure...
cd /d "%PROJECT_DIR%"
docker compose up -d

if errorlevel 1 (
  echo Failed to start Docker services. Make sure Docker Desktop is running.
  pause
  exit /b 1
)

echo Starting Retail POS backend...
start "Retail POS Backend" cmd /k "cd /d "%BACKEND_DIR%" && npm run dev"

timeout /t 3 /nobreak >nul

echo Starting Retail POS frontend...
start "Retail POS Frontend" cmd /k "cd /d "%FRONTEND_DIR%" && npm run dev -- --host 127.0.0.1 --port 5177"

timeout /t 5 /nobreak >nul

echo Opening Retail POS in browser...
start "" "http://127.0.0.1:5177/login"

echo.
echo Retail POS is starting.
echo Login page: http://127.0.0.1:5177/login
echo Backend health: http://localhost:5001/health
echo Database port: localhost:5433
echo Redis port: localhost:6380
echo.
echo Demo accounts:
echo Super Admin  - superadmin@retailpos.local / Admin@123
echo Admin        - admin@retailpos.local / Admin@123
echo Manager      - manager@retailpos.local / Admin@123
echo Cashier      - cashier@retailpos.local / Admin@123
echo.
pause
