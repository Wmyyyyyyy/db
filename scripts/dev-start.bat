@echo off
REM 开发环境启动脚本 (Windows)
REM 用途: 检查Docker环境并启动开发环境

setlocal enabledelayedexpansion

echo ==========================================
echo   静心启慧 - 开发环境启动脚本
echo ==========================================
echo.

REM 检查Docker是否安装
echo 检查Docker环境...
docker --version >nul 2>&1
if errorlevel 1 (
    echo [错误] Docker未安装
    echo 请访问 https://docs.docker.com/desktop/windows/install/ 安装Docker Desktop
    exit /b 1
)

REM 检查Docker是否运行
docker info >nul 2>&1
if errorlevel 1 (
    echo [错误] Docker未运行
    echo 请启动Docker Desktop
    exit /b 1
)

echo [成功] Docker已安装并运行
echo.

REM 检查docker-compose是否安装
docker-compose --version >nul 2>&1
if errorlevel 1 (
    echo [错误] docker-compose未安装
    echo Docker Desktop应该已包含docker-compose，请检查安装
    exit /b 1
)

echo [成功] docker-compose已安装
echo.

REM 检查环境变量文件
echo 检查环境变量配置...
if not exist ".env.development" (
    echo [警告] .env.development文件不存在
    if exist ".env.development.example" (
        echo 正在从.env.development.example创建.env.development...
        copy .env.development.example .env.development >nul
        echo [成功] 已创建.env.development
    ) else (
        echo [错误] .env.development.example文件也不存在
        exit /b 1
    )
)

REM 检查后端环境变量
if not exist "backend\.env.development" (
    echo [警告] backend\.env.development文件不存在
    if exist "backend\.env.development.example" (
        echo 正在从backend\.env.development.example创建backend\.env.development...
        copy backend\.env.development.example backend\.env.development >nul
        echo [成功] 已创建backend\.env.development
    )
)

REM 检查前端环境变量
if not exist "web-client\.env.development" (
    echo [警告] web-client\.env.development文件不存在
    if exist "web-client\.env.development.example" (
        echo 正在从web-client\.env.development.example创建web-client\.env.development...
        copy web-client\.env.development.example web-client\.env.development >nul
        echo [成功] 已创建web-client\.env.development
    )
)

REM 检查管理后台环境变量
if not exist "admin-client\.env.development" (
    echo [警告] admin-client\.env.development文件不存在
    if exist "admin-client\.env.development.example" (
        echo 正在从admin-client\.env.development.example创建admin-client\.env.development...
        copy admin-client\.env.development.example admin-client\.env.development >nul
        echo [成功] 已创建admin-client\.env.development
    )
)

echo [成功] 环境变量配置完成
echo.

REM 停止现有容器（如果有）
echo 停止现有容器...
docker-compose -f docker-compose.dev.yml down >nul 2>&1
echo.

REM 启动开发环境
echo 启动开发环境...
echo 这可能需要几分钟时间，请耐心等待...
echo.

docker-compose -f docker-compose.dev.yml up -d

REM 等待服务启动
echo.
echo 等待服务启动...
timeout /t 10 /nobreak >nul

REM 显示服务状态
echo.
echo ==========================================
echo   服务状态
echo ==========================================
docker-compose -f docker-compose.dev.yml ps

REM 显示服务访问地址
echo.
echo ==========================================
echo   服务访问地址
echo ==========================================
echo 后端API:      http://localhost:8000
echo Web客户端:    http://localhost:5173
echo 管理后台:     http://localhost:5174
echo PostgreSQL:   localhost:5432
echo Redis:        localhost:6379
echo.

REM 显示常用命令
echo ==========================================
echo   常用命令
echo ==========================================
echo 查看所有日志:     docker-compose -f docker-compose.dev.yml logs -f
echo 查看后端日志:     docker-compose -f docker-compose.dev.yml logs -f backend
echo 查看前端日志:     docker-compose -f docker-compose.dev.yml logs -f web-client
echo 停止所有服务:     docker-compose -f docker-compose.dev.yml down
echo 重启服务:         docker-compose -f docker-compose.dev.yml restart
echo.

echo [成功] 开发环境启动完成！
echo.

endlocal
