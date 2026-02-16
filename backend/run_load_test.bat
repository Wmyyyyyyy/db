@echo off
chcp 65001 >nul
echo ========================================
echo 压力测试快速启动脚本
echo ========================================
echo.

echo [1] 创建压力测试账号
echo [2] 生成测试数据
echo [3] 启动 Locust 测试
echo [4] 启动 k6 测试
echo [5] 清理测试数据
echo [0] 退出
echo.

set /p choice=请选择操作:

if "%choice%"=="1" goto create_account
if "%choice%"=="2" goto generate_data
if "%choice%"=="3" goto locust_test
if "%choice%"=="4" goto k6_test
if "%choice%"=="5" goto cleanup
if "%choice%"=="0" goto end

:create_account
echo.
echo 正在创建压力测试账号...
python create_load_test_account.py
pause
goto menu

:generate_data
echo.
echo 正在生成测试数据...
python generate_load_test_data.py
pause
goto menu

:locust_test
echo.
echo 正在启动 Locust 测试...
echo 请在浏览器中打开: http://localhost:8089
echo.
locust -f locustfile.py --host=http://localhost:8000 --users=100 --spawn-rate=10
pause
goto menu

:k6_test
echo.
echo 正在启动 k6 测试...
k6 run --vus 100 --duration 10m k6_test.js
pause
goto menu

:cleanup
echo.
echo 正在清理测试数据...
python manage.py shell
echo User.objects.filter(username__startswith='testuser').delete()
echo Blog.objects.filter(title__icontains='测试').delete()
echo Dynamic.objects.filter(content__icontains='测试').delete()
echo exit()
pause
goto menu

:menu
cls
goto start

:start
call %0
goto end

:end
echo.
echo 感谢使用！
pause
