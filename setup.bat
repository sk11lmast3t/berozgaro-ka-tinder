@echo off
REM FreelanceMatch AI Agent Workflow - Quick Setup Script (Windows)

echo.
echo ================================
echo FreelanceMatch Setup
echo ================================
echo.

REM Check if .env.local exists
if not exist .env.local (
    echo ❌ .env.local not found!
    echo Please create .env.local with the following variables:
    echo.
    echo # Clerk Authentication
    echo VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
    echo.
    echo # Supabase
    echo VITE_SUPABASE_URL=https://your-project.supabase.co
    echo VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
    echo SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
    echo.
    echo # Optional: Webhook ^& API
    echo WEBHOOK_SECRET=your-secret-key
    echo IMPORT_API_KEY=your-api-key
    echo.
    echo # Gemini API ^(for news^)
    echo GEMINI_API_KEY=AIzaSy...
    echo.
    exit /b 1
)

echo ✅ .env.local found
echo.

REM Check if node_modules exists
if not exist node_modules (
    echo 📦 Installing dependencies...
    call npm install
    echo.
)

echo ================================
echo Starting FreelanceMatch Services
echo ================================
echo.

REM Check command line argument
if "%1"=="" (
    echo Usage: setup.bat [frontend^|backend^|both]
    echo.
    echo Options:
    echo   frontend  - Start Vite dev server ^(port 3000^)
    echo   backend   - Start Express webhook server ^(port 3001^)
    echo   both      - Start both services
    echo.
    exit /b 1
)

if /I "%1"=="frontend" (
    echo Starting Frontend ^(Vite^)...
    echo App will be available at http://localhost:3000
    call npm run dev
) else if /I "%1"=="backend" (
    echo Starting Backend ^(Express^)...
    echo Webhook server will be available at http://localhost:3001
    echo.
    echo Available endpoints:
    echo   POST /api/webhook         - Generic webhook endpoint
    echo   POST /api/import/json     - JSON import
    echo   POST /api/import/csv      - CSV import
    echo   POST /api/batch           - Batch import
    echo.
    call npm run server
) else if /I "%1"=="both" (
    echo Starting both Frontend and Backend...
    echo.
    echo Frontend: http://localhost:3000
    echo Backend:  http://localhost:3001
    echo.
    echo Starting backend in background...
    start "FreelanceMatch Backend" cmd /k npm run server
    timeout /t 2 /nobreak
    echo Starting frontend...
    call npm run dev
) else (
    echo Unknown option: %1
    echo Use: setup.bat [frontend^|backend^|both]
    exit /b 1
)
