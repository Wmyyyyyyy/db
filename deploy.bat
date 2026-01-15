@echo off

REM Deployment script for MyBlog application (Windows version)

echo === MyBlog Deployment Script (Windows) ===
echo Domain: benevolence.com.cn
echo Server IP: 62.234.12.156
echo ==================================

REM Function to display help
:show_help
    echo Usage: %0 [command]
    echo Commands:
    echo   up          - Start all containers
    echo   down        - Stop all containers
    echo   build       - Build all containers
    echo   restart     - Restart all containers
    echo   logs        - Show logs for all containers
    echo   logs [app]  - Show logs for a specific container
    echo   migrate     - Run database migrations
    echo   collectstatic - Collect static files
    echo   create-superuser - Create Django superuser
    echo   help        - Show this help message
    goto :eof

REM Check if Docker is installed
:check_dependencies
    echo Checking dependencies...
    docker --version >nul 2>&1
    if %errorlevel% neq 0 (
        echo Error: Docker is not installed or not running
        echo Please install Docker and make sure it's running
        exit /b 1
    )
    echo ✓ Docker is installed and running
    goto :eof

REM Check if .env file exists
:check_env
    echo Checking environment file...
    if not exist ".env" (
        echo Warning: .env file not found
        echo Creating .env from .env.example...
        copy .env.example .env
        echo ✓ Created .env file
    )
    goto :eof

REM Start containers
:start_containers
    echo Starting containers...
    docker-compose up -d
    if %errorlevel% neq 0 (
        echo Error: Failed to start containers
        exit /b 1
    )
    echo ✓ All containers started successfully
    echo.
    echo Application URLs:
    echo - Main Site: http://benevolence.com.cn
    echo - Admin Panel: http://benevolence.com.cn/admin
    echo - API: http://benevolence.com.cn/api
    echo - Grafana: http://benevolence.com.cn:3000
    echo - Prometheus: http://benevolence.com.cn:9090
    goto :eof

REM Stop containers
:stop_containers
    echo Stopping containers...
    docker-compose down
    if %errorlevel% neq 0 (
        echo Error: Failed to stop containers
        exit /b 1
    )
    echo ✓ All containers stopped successfully
    goto :eof

REM Build containers
:build_containers
    echo Building containers...
    docker-compose build
    if %errorlevel% neq 0 (
        echo Error: Failed to build containers
        exit /b 1
    )
    echo ✓ All containers built successfully
    goto :eof

REM Restart containers
:restart_containers
    echo Restarting containers...
    docker-compose restart
    if %errorlevel% neq 0 (
        echo Error: Failed to restart containers
        exit /b 1
    )
    echo ✓ All containers restarted successfully
    goto :eof

REM Show logs
:show_logs
    if "%~2" neq "" (
        echo Showing logs for %~2...
        docker-compose logs -f %~2
    ) else (
        echo Showing logs for all containers...
        docker-compose logs -f
    )
    goto :eof

REM Run database migrations
:run_migrations
    echo Running database migrations...
    docker-compose exec backend python manage.py migrate
    if %errorlevel% neq 0 (
        echo Error: Failed to run migrations
        exit /b 1
    )
    echo ✓ Database migrations completed
    goto :eof

REM Collect static files
:collect_static
    echo Collecting static files...
    docker-compose exec backend python manage.py collectstatic --noinput
    if %errorlevel% neq 0 (
        echo Error: Failed to collect static files
        exit /b 1
    )
    echo ✓ Static files collected
    goto :eof

REM Create Django superuser
:create_superuser
    echo Creating Django superuser...
    docker-compose exec -it backend python manage.py createsuperuser
    if %errorlevel% neq 0 (
        echo Error: Failed to create superuser
        exit /b 1
    )
    echo ✓ Superuser created
    goto :eof

REM Main script logic
if "%~1" equ "" (
    call :show_help
    exit /b 0
)

set "command=%~1"

if /i "%command%" equ "up" (
    call :check_dependencies
    call :check_env
    call :start_containers
) else if /i "%command%" equ "down" (
    call :stop_containers
) else if /i "%command%" equ "build" (
    call :check_dependencies
    call :build_containers
) else if /i "%command%" equ "restart" (
    call :restart_containers
) else if /i "%command%" equ "logs" (
    call :show_logs %*  
) else if /i "%command%" equ "migrate" (
    call :run_migrations
) else if /i "%command%" equ "collectstatic" (
    call :collect_static
) else if /i "%command%" equ "create-superuser" (
    call :create_superuser
) else if /i "%command%" equ "help" (
    call :show_help
) else (
    echo Error: Unknown command '%command%'
    call :show_help
    exit /b 1
)

echo.
echo ==================================
echo Deployment script completed
echo ==================================
