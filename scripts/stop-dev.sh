#!/bin/bash

# LocalRepl Development Stop Script
set -e

echo "🛑 Stopping LocalRepl Development Environment"
echo "============================================="

# Kill processes using PIDs from file
if [ -f .dev-pids ]; then
    echo "📋 Stopping development processes..."
    
    # Read PIDs
    read -r BACKEND_PID ELECTRON_PID AGENT_PID < .dev-pids
    
    # Kill processes gracefully
    if [ ! -z "$BACKEND_PID" ] && kill -0 $BACKEND_PID 2>/dev/null; then
        echo "🔧 Stopping backend server (PID: $BACKEND_PID)..."
        kill -TERM $BACKEND_PID 2>/dev/null || true
        sleep 2
        kill -KILL $BACKEND_PID 2>/dev/null || true
    fi
    
    if [ ! -z "$ELECTRON_PID" ] && kill -0 $ELECTRON_PID 2>/dev/null; then
        echo "🖥️  Stopping Electron app (PID: $ELECTRON_PID)..."
        kill -TERM $ELECTRON_PID 2>/dev/null || true
        sleep 2
        kill -KILL $ELECTRON_PID 2>/dev/null || true
    fi
    
    if [ ! -z "$AGENT_PID" ] && kill -0 $AGENT_PID 2>/dev/null; then
        echo "🤖 Stopping agent worker (PID: $AGENT_PID)..."
        kill -TERM $AGENT_PID 2>/dev/null || true
        sleep 2
        kill -KILL $AGENT_PID 2>/dev/null || true
    fi
    
    # Remove PID file
    rm -f .dev-pids
    
    echo "✅ Development processes stopped"
fi

# Stop Docker services
echo "🐳 Stopping Docker services..."
docker-compose -f docker-compose.yml stop postgres redis 2>/dev/null || true

# Optionally stop sandbox containers
if [ "$1" = "--cleanup-sandboxes" ] || [ "$1" = "-c" ]; then
    echo "🧹 Cleaning up sandbox containers..."
    docker ps -a --filter "name=localrepl" --format "{{.Names}}" | while read container; do
        echo "Removing container: $container"
        docker rm -f "$container" 2>/dev/null || true
    done
    
    echo "🧹 Cleaning up unused images..."
    docker image prune -f 2>/dev/null || true
fi

# Check for any remaining processes on our ports
echo "🔍 Checking for remaining processes..."

# Function to kill process on port
kill_port_process() {
    local port=$1
    local pid=$(lsof -ti:$port 2>/dev/null || echo "")
    if [ ! -z "$pid" ]; then
        echo "🔧 Killing process on port $port (PID: $pid)..."
        kill -TERM $pid 2>/dev/null || true
        sleep 1
        kill -KILL $pid 2>/dev/null || true
    fi
}

# Kill processes on our ports
kill_port_process 3000  # Electron
kill_port_process 3001  # Backend
kill_port_process 5432  # PostgreSQL
kill_port_process 6379  # Redis

echo "✅ LocalRepl Development Environment Stopped"
echo ""
echo "To start again: npm run dev"
echo "To start with sandbox cleanup: npm run stop -- -c"