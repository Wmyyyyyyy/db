@echo off
chcp 65001 > nul
REM Redis和WebSocket集成测试运行脚本 (Windows)

echo =========================================
echo Redis和WebSocket集成测试套件
echo =========================================
echo.

REM 检查Redis是否运行
echo 检查Redis服务...
redis-cli ping >nul 2>&1
if errorlevel 1 (
    echo 错误: Redis服务未运行
    echo 请先启动Redis服务: docker-compose up -d redis
    exit /b 1
)
echo √ Redis服务正常
echo.

REM 设置测试环境
set DJANGO_SETTINGS_MODULE=config.settings.test
set PYTHONPATH=%PYTHONPATH%;%CD%\..\..\..

echo =========================================
echo 1. 单元测试
echo =========================================
echo.

REM 缓存管理器测试
echo 运行缓存管理器测试...
cd ..\..\
pytest apps/realtime/test_cache_manager.py -v --tb=short
if errorlevel 1 (
    echo × 缓存管理器测试失败
    cd apps\realtime
    exit /b 1
)
echo √ 缓存管理器测试通过
cd apps\realtime
echo.

REM 定时任务测试
echo 运行定时任务测试...
cd ..\..\
pytest apps/realtime/test_tasks.py -v --tb=short
if errorlevel 1 (
    echo × 定时任务测试失败
    cd apps\realtime
    exit /b 1
)
echo √ 定时任务测试通过
cd apps\realtime
echo.

echo =========================================
echo 2. WebSocket测试
echo =========================================
echo.

REM Consumer测试
echo 运行WebSocket Consumer测试...
cd ..\..\
pytest apps/realtime/test_consumers.py -v --tb=short
if errorlevel 1 (
    echo × WebSocket Consumer测试失败
    cd apps\realtime
    exit /b 1
)
echo √ WebSocket Consumer测试通过
cd apps\realtime
echo.

echo =========================================
echo 3. 集成测试
echo =========================================
echo.

REM 集成测试
echo 运行集成测试...
cd ..\..\
pytest apps/realtime/test_integration.py -v --tb=short
if errorlevel 1 (
    echo × 集成测试失败
    cd apps\realtime
    exit /b 1
)
echo √ 集成测试通过
cd apps\realtime
echo.

echo =========================================
echo 4. 性能测试
echo =========================================
echo.

REM 性能测试
echo 运行性能测试...
cd ..\..\
pytest apps/realtime/test_performance.py -v --tb=short
if errorlevel 1 (
    echo × 性能测试失败
    cd apps\realtime
    exit /b 1
)
echo √ 性能测试通过
cd apps\realtime
echo.

echo =========================================
echo 测试完成
echo =========================================
echo.

REM 生成覆盖率报告
echo 生成测试覆盖率报告...
cd ..\..\
pytest apps/realtime --cov=apps/realtime --cov-report=html --cov-report=term-missing
cd apps\realtime

echo.
echo √ 所有测试通过！
echo.
echo 覆盖率报告已生成: htmlcov\index.html
echo.

exit /b 0
