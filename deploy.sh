#!/bin/bash

# Deployment script for MyBlog application

set -e

echo "=== MyBlog Deployment Script ==="
echo "Domain: benevolence.com.cn"
echo "Server IP: 62.234.12.156"
echo "=================================="

# Function to display help
show_help() {
    echo "Usage: $0 [command]"
    echo "Commands:"
    echo "  up          - Start all containers"
    echo "  down        - Stop all containers"
    echo "  build       - Build all containers"
    echo "  restart     - Restart all containers"
    echo "  logs        - Show logs for all containers"
    echo "  logs [app]  - Show logs for a specific container"
    echo "  migrate     - Run database migrations"
    echo "  collectstatic - Collect static files"
    echo "  create-superuser - Create Django superuser"
    echo "  help        - Show this help message"
}

# Check if Docker and Docker Compose are installed
check_dependencies() {
    echo "Checking dependencies..."
    if ! command -v docker &> /dev/null; then
        echo "Error: Docker is not installed"
        exit 1
    fi
    if ! command -v docker-compose &> /dev/null; then
        echo "Error: Docker Compose is not installed"
        exit 1
    fi
    echo "✓ Docker and Docker Compose are installed"
}

# Check if .env file exists
check_env() {
    echo "Checking environment file..."
    if [ ! -f ".env" ]; then
        echo "Warning: .env file not found"
        echo "Creating .env from .env.example..."
        cp .env.example .env
        echo "✓ Created .env file"
    fi
}

# Start containers
start_containers() {
    echo "Starting containers..."
    docker-compose up -d --build
    echo "✓ All containers started successfully"
    echo ""    
    echo "Application URLs:"
    echo "- Main Site: http://benevolence.com.cn"
    echo "- Admin Panel: http://benevolence.com.cn/admin"
    echo "- API: http://benevolence.com.cn/api"
    echo "- Grafana: http://benevolence.com.cn:3000"
    echo "- Prometheus: http://benevolence.com.cn:9090"
}

# Stop containers
stop_containers() {
    echo "Stopping containers..."
    docker-compose down
    echo "✓ All containers stopped successfully"
}

# Build containers
build_containers() {
    echo "Building containers..."
    docker-compose build
    echo "✓ All containers built successfully"
}

# Restart containers
restart_containers() {
    echo "Restarting containers..."
    docker-compose restart
    echo "✓ All containers restarted successfully"
}

# Show logs
show_logs() {
    if [ -n "$1" ]; then
        echo "Showing logs for $1..."
        docker-compose logs -f $1
    else
        echo "Showing logs for all containers..."
        docker-compose logs -f
    fi
}

# Run database migrations
run_migrations() {
    echo "Running database migrations..."
    docker-compose exec backend python manage.py migrate
    echo "✓ Database migrations completed"
}

# Collect static files
collect_static() {
    echo "Collecting static files..."
    docker-compose exec backend python manage.py collectstatic --noinput
    echo "✓ Static files collected"
}

# Create Django superuser
create_superuser() {
    echo "Creating Django superuser..."
    docker-compose exec -it backend python manage.py createsuperuser
    echo "✓ Superuser created"
}

# Main script logic
if [ $# -eq 0 ]; then
    show_help
    exit 0
fi

case "$1" in
    up)
        check_dependencies
        check_env
        start_containers
        ;;
    down)
        stop_containers
        ;;
    build)
        check_dependencies
        build_containers
        ;;
    restart)
        restart_containers
        ;;
    logs)
        shift
        show_logs "$@"
        ;;
    migrate)
        run_migrations
        ;;
    collectstatic)
        collect_static
        ;;
    create-superuser)
        create_superuser
        ;;
    help)
        show_help
        ;;
    *)
        echo "Error: Unknown command '$1'"
        show_help
        exit 1
        ;;
esac

echo ""
echo "=================================="
echo "Deployment script completed"
echo "=================================="
