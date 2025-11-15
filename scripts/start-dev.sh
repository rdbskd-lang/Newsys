#!/bin/bash

# LocalRepl Development Start Script
set -e

echo "🚀 Starting LocalRepl Development Environment"
echo "============================================"

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Running setup script first..."
    ./scripts/setup-dev.sh
fi

# Function to check if a port is available
check_port() {
    local port=$1
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null ; then
        echo "❌ Port $port is already in use"
        return 1
    fi
    return 0
}

# Check required ports
echo "🔍 Checking port availability..."
check_port 3000 || exit 1
check_port 3001 || exit 1
check_port 5432 || exit 1
check_port 6379 || exit 1
echo "✅ All ports are available"

# Start database and supporting services
echo "🗄️  Starting database and services..."
docker-compose -f docker-compose.yml up -d postgres redis

# Wait for database to be ready
echo "⏳ Waiting for database to be ready..."
sleep 15

# Start backend in background
echo "🔧 Starting backend server..."
npm run dev:backend &
BACKEND_PID=$!

# Wait for backend to be ready
echo "⏳ Waiting for backend to be ready..."
sleep 10

# Start Electron app
echo "🖥️  Starting Electron application..."
npm run dev:electron &
ELECTRON_PID=$!

# Start agent worker
echo "🤖 Starting agent worker..."
npm run dev:agent &
AGENT_PID=$!

echo ""
echo "🎉 LocalRepl Development Environment Started!"
echo "=============================================="
echo ""
echo "Services running:"
echo "  🖥️  Electron App: http://localhost:3000"
echo "  🔧 Backend API:   http://localhost:3001"
echo "  🗄️  PostgreSQL:   localhost:5432"
echo "  🔄 Redis:        localhost:6379"
echo ""
echo "Process IDs:"
echo "  Backend: $BACKEND_PID"
echo "  Electron: $ELECTRON_PID"
echo "  Agent: $AGENT_PID"
echo ""
echo "To stop all services, run: npm run stop"
echo "To view logs, run: npm run logs"
echo ""

# Save PIDs to file for stopping
echo "$BACKEND_PID $ELECTRON_PID $AGENT_PID" > .dev-pids

# Wait for user interrupt
echo "Press Ctrl+C to stop all services..."
trap 'echo ""; echo "🛑 Stopping LocalRepl Development Environment..."; npm run stop; exit 0' INT

# Keep script running
while true; do
    sleep 1
done