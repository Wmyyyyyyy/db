#!/bin/bash

# ========================================
# 密钥生成脚本
# ========================================
# 用途：为生产环境生成所有必需的密钥和密码
# 使用方法：./scripts/generate-keys.sh
# ========================================

set -e

echo "========================================="
echo "密钥生成工具"
echo "========================================="
echo ""
echo "此脚本将生成以下密钥："
echo "1. Django SECRET_KEY"
echo "2. JWT SECRET_KEY"
echo "3. 数据库密码"
echo "4. Grafana管理员密码"
echo ""
echo "请将生成的密钥保存到安全的位置"
echo "========================================="
echo ""

# 检查Python是否安装
if ! command -v python3 &> /dev/null; then
    echo "错误: 未找到Python3，请先安装Python3"
    exit 1
fi

# 检查OpenSSL是否安装
if ! command -v openssl &> /dev/null; then
    echo "错误: 未找到OpenSSL，请先安装OpenSSL"
    exit 1
fi

echo "1. Django SECRET_KEY:"
echo "-------------------"
python3 -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
echo ""

echo "2. JWT SECRET_KEY:"
echo "-------------------"
openssl rand -base64 32
echo ""

echo "3. 数据库密码 (24位):"
echo "-------------------"
openssl rand -base64 24
echo ""

echo "4. Grafana管理员密码 (16位):"
echo "-------------------"
openssl rand -base64 16
echo ""

echo "========================================="
echo "密钥生成完成！"
echo "========================================="
echo ""
echo "请按照以下步骤配置生产环境："
echo "1. 复制 .env.production.example 为 .env.production"
echo "2. 将上述生成的密钥填入 .env.production"
echo "3. 确保 .env.production 文件权限为 600"
echo "4. 不要将 .env.production 提交到版本控制"
echo ""
echo "设置文件权限："
echo "chmod 600 .env.production"
echo ""
