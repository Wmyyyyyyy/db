@echo off
REM ========================================
REM 密钥生成脚本 (Windows)
REM ========================================
REM 用途：为生产环境生成所有必需的密钥和密码
REM 使用方法：scripts\generate-keys.bat
REM ========================================

echo =========================================
echo 密钥生成工具
echo =========================================
echo.
echo 此脚本将生成以下密钥：
echo 1. Django SECRET_KEY
echo 2. JWT SECRET_KEY
echo 3. 数据库密码
echo 4. Grafana管理员密码
echo.
echo 请将生成的密钥保存到安全的位置
echo =========================================
echo.

REM 检查Python是否安装
python --version >nul 2>&1
if errorlevel 1 (
    echo 错误: 未找到Python，请先安装Python
    exit /b 1
)

REM 检查OpenSSL是否安装
openssl version >nul 2>&1
if errorlevel 1 (
    echo 警告: 未找到OpenSSL，将只生成Django SECRET_KEY
    echo 建议安装OpenSSL以生成其他密钥
    echo.
    goto :django_only
)

echo 1. Django SECRET_KEY:
echo -------------------
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
echo.

echo 2. JWT SECRET_KEY:
echo -------------------
openssl rand -base64 32
echo.

echo 3. 数据库密码 (24位):
echo -------------------
openssl rand -base64 24
echo.

echo 4. Grafana管理员密码 (16位):
echo -------------------
openssl rand -base64 16
echo.

goto :end

:django_only
echo 1. Django SECRET_KEY:
echo -------------------
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
echo.
echo 注意: 其他密钥需要安装OpenSSL后生成
echo.

:end
echo =========================================
echo 密钥生成完成！
echo =========================================
echo.
echo 请按照以下步骤配置生产环境：
echo 1. 复制 .env.production.example 为 .env.production
echo 2. 将上述生成的密钥填入 .env.production
echo 3. 不要将 .env.production 提交到版本控制
echo.
pause
