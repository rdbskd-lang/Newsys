#!/bin/bash

# LocalRepl Development Setup Script
# This script sets up the development environment for LocalRepl

set -e

echo "🚀 Setting up LocalRepl Development Environment"
echo "=============================================="

# Check if running on Linux/WSL2 (required for Docker)
if [[ "$OSTYPE" != "linux-gnu"* ]]; then
    echo "⚠️  This script is designed for Linux/WSL2. You're running: $OSTYPE"
    echo "   Please ensure Docker Desktop is installed and running on your system."
fi

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker Desktop first."
    echo "   Download from: https://www.docker.com/products/docker-desktop"
    exit 1
fi

# Check if Docker is running
if ! docker info &> /dev/null; then
    echo "❌ Docker is not running. Please start Docker Desktop."
    exit 1
fi

echo "✅ Docker is installed and running"

# Install Node.js dependencies
echo "📦 Installing Node.js dependencies..."
npm run install:all

# Check if Docker Compose is available
if command -v docker-compose &> /dev/null; then
    DOCKER_COMPOSE="docker-compose"
elif docker compose version &> /dev/null; then
    DOCKER_COMPOSE="docker compose"
else
    echo "❌ Docker Compose is not available."
    exit 1
fi

# Setup database and services
echo "🗄️  Setting up database and services..."
$DOCKER_COMPOSE -f docker-compose.yml up -d postgres redis

# Wait for database to be ready
echo "⏳ Waiting for database to be ready..."
sleep 10

# Run database migrations
echo "🔧 Running database migrations..."
cd backend
npx prisma db push
npm run db:seed
cd ..

# Build sandbox images
echo "🐳 Building sandbox runtime images..."
$DOCKER_COMPOSE -f sandbox-images/docker-compose.yml build --no-cache

# Setup projects directory
echo "📁 Setting up projects directory..."
mkdir -p projects

# Copy environment file if it doesn't exist
if [ ! -f .env ]; then
    cp .env.example .env
    echo "✅ Created .env file from template"
    echo "⚠️  Please edit .env file and add your API keys if needed"
fi

# Install Electron dependencies
echo "🖥️  Installing Electron dependencies..."
cd app-electron
npm install
cd ..

# Install backend dependencies
echo "🔧 Installing backend dependencies..."
cd backend
npm install
cd ..

# Install agent worker dependencies
echo "🤖 Installing agent worker dependencies..."
cd agent-worker
npm install
cd ..

echo ""
echo "🎉 LocalRepl Development Environment Setup Complete!"
echo "=================================================="
echo ""
echo "To start the development environment:"
echo "  npm run dev"
echo ""
echo "Or start services individually:"
echo "  npm run dev:backend    - Backend API server"
echo "  npm run dev:electron   - Desktop application"
echo "  npm run dev:agent      - Agent worker"
echo ""
echo "To stop all services:"
echo "  npm run stop"
echo ""
echo "📚 Documentation:"
echo "  - API: http://localhost:3001/api"
echo "  - Health: http://localhost:3001/health"
echo "  - Database Studio: http://localhost:8080"
echo ""
echo "⚙️  Configuration:"
echo "  - Projects directory: ./projects"
echo "  - Logs directory: ./logs"
echo "  - Environment file: ./.env"
echo ""
echo "Happy coding! 🚀"