#!/bin/bash
# FreelanceMatch AI Agent Workflow - Quick Setup Script

echo "================================"
echo "FreelanceMatch Setup"
echo "================================"
echo ""

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "❌ .env.local not found!"
    echo "Please create .env.local with the following variables:"
    echo ""
    echo "# Clerk Authentication"
    echo "VITE_CLERK_PUBLISHABLE_KEY=pk_test_..."
    echo ""
    echo "# Supabase"
    echo "VITE_SUPABASE_URL=https://your-project.supabase.co"
    echo "VITE_SUPABASE_ANON_KEY=eyJhbGciOi..."
    echo "SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi..."
    echo ""
    echo "# Optional: Webhook & API"
    echo "WEBHOOK_SECRET=your-secret-key"
    echo "IMPORT_API_KEY=your-api-key"
    echo ""
    echo "# Gemini API (for news)"
    echo "GEMINI_API_KEY=AIzaSy..."
    echo ""
    exit 1
fi

echo "✅ .env.local found"
echo ""

# Check if node_modules exists
if [ ! -d node_modules ]; then
    echo "📦 Installing dependencies..."
    npm install
    echo ""
fi

echo "================================"
echo "Starting FreelanceMatch Services"
echo "================================"
echo ""

# Check if user wants to start frontend, backend, or both
if [ $# -eq 0 ]; then
    echo "Usage: ./setup.sh [frontend|backend|both]"
    echo ""
    echo "Options:"
    echo "  frontend  - Start Vite dev server (port 3000)"
    echo "  backend   - Start Express webhook server (port 3001)"
    echo "  both      - Start both services"
    echo ""
    exit 1
fi

case $1 in
    frontend)
        echo "Starting Frontend (Vite)..."
        echo "App will be available at http://localhost:3000"
        npm run dev
        ;;
    backend)
        echo "Starting Backend (Express)..."
        echo "Webhook server will be available at http://localhost:3001"
        echo ""
        echo "Available endpoints:"
        echo "  POST /api/webhook         - Generic webhook endpoint"
        echo "  POST /api/import/json     - JSON import"
        echo "  POST /api/import/csv      - CSV import"
        echo "  POST /api/batch           - Batch import"
        echo ""
        npm run server
        ;;
    both)
        echo "Starting both Frontend and Backend..."
        echo ""
        echo "Frontend: http://localhost:3000"
        echo "Backend:  http://localhost:3001"
        echo ""
        
        # Start backend in background
        npm run server &
        BACKEND_PID=$!
        sleep 2
        
        # Start frontend in foreground
        npm run dev
        
        # Cleanup
        kill $BACKEND_PID 2>/dev/null
        ;;
    *)
        echo "Unknown option: $1"
        echo "Use: ./setup.sh [frontend|backend|both]"
        exit 1
        ;;
esac
