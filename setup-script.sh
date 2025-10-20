#!/bin/bash

echo "========================================="
echo "Student Feedback System - Setup Script"
echo "========================================="
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    echo "Visit: https://docs.docker.com/get-docker/"
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    echo "Visit: https://docs.docker.com/compose/install/"
    exit 1
fi

echo "✅ Docker and Docker Compose are installed"
echo ""

# Create directory structure
echo "📁 Creating project directory structure..."
mkdir -p feedback-system/{backend/{config,middleware,routes,utils,logs},frontend/{css,js},database}

echo "✅ Directory structure created"
echo ""

# Check if .env file exists
if [ ! -f feedback-system/.env ]; then
    echo "⚠️  .env file not found. Copying from .env.example..."
    cp feedback-system/.env.example feedback-system/.env
    echo "✅ .env file created. Please edit it with your configuration."
else
    echo "✅ .env file already exists"
fi

echo ""
echo "📦 Building Docker containers..."
cd feedback-system
docker-compose build

echo ""
echo "🚀 Starting containers..."
docker-compose up -d

echo ""
echo "⏳ Waiting for database to initialize (30 seconds)..."
sleep 30

echo ""
echo "🔍 Checking container status..."
docker-compose ps

echo ""
echo "========================================="
echo "✅ Setup Complete!"
echo "========================================="
echo ""
echo "Application URLs:"
echo "  Frontend: http://localhost"
echo "  Backend API: http://localhost:5000"
echo "  MySQL: localhost:3306"
echo ""
echo "Default Login Credentials:"
echo "  Admin: admin@college.com / admin123"
echo "  Faculty: john.smith@college.com / faculty123"
echo "  Student: alice@student.com / student123"
echo ""
echo "Useful Commands:"
echo "  View logs: docker-compose logs -f"
echo "  Stop: docker-compose down"
echo "  Restart: docker-compose restart"
echo "  Rebuild: docker-compose up -d --build"
echo ""
echo "⚠️  IMPORTANT: Change default passwords after first login!"
echo "========================================="
