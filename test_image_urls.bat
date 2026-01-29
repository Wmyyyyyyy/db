@echo off
REM 图片URL测试脚本（Windows版本）
REM 用于验证后端返回的图片URL格式是否正确

echo =========================================
echo 图片URL格式测试
echo =========================================
echo.

REM 后端地址
set BACKEND_URL=http://localhost:8000

REM 测试专栏列表
echo 1. 测试专栏列表API...
echo GET %BACKEND_URL%/api/v1/columns/?page=1^&page_size=5
echo.

curl -s "%BACKEND_URL%/api/v1/columns/?page=1&page_size=5"

echo.
echo 预期格式：
echo   ✅ /media/defaults/columns/column_default_X.jpg
echo   ✅ http://localhost:8000/media/defaults/columns/column_default_X.jpg
echo   ❌ /api/media/defaults/columns/column_default_X.jpg
echo.
echo =========================================
echo.

REM 测试用户列表
echo 2. 测试用户列表API...
echo GET %BACKEND_URL%/api/v1/users/?page=1^&page_size=8
echo.

curl -s "%BACKEND_URL%/api/v1/users/?page=1&page_size=8"

echo.
echo 预期格式：
echo   ✅ /media/defaults/avatars/avatar_default_X.png
echo   ✅ /media/avatars/xxx.jpg
echo   ✅ http://localhost:8000/media/...
echo   ❌ /api/media/...
echo.
echo =========================================
echo.

REM 测试媒体文件访问
echo 3. 测试媒体文件直接访问...
echo.

REM 测试默认专栏图片
echo 测试: %BACKEND_URL%/media/defaults/columns/column_default_1.jpg
curl -s -o nul -w "HTTP状态码: %%{http_code}" "%BACKEND_URL%/media/defaults/columns/column_default_1.jpg"
echo.
echo.

REM 测试默认头像
echo 测试: %BACKEND_URL%/media/defaults/avatars/avatar_default_1.png
curl -s -o nul -w "HTTP状态码: %%{http_code}" "%BACKEND_URL%/media/defaults/avatars/avatar_default_1.png"
echo.
echo.

echo =========================================
echo 测试完成
echo =========================================
echo.
echo 如果看到HTTP 200，说明媒体文件可以正常访问
echo 如果看到HTTP 404或500，说明存在配置问题
echo.
pause
