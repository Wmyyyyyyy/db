#!/bin/bash

# Redis 连接测试脚本
# 用于快速测试 Redis 连接和配置

echo "=================================="
echo "Redis 连接测试"
echo "=================================="
echo ""

# 检查 Redis 是否运行
echo "1. 检查 Redis 服务状态..."
if command -v redis-cli &> /dev/null; then
    if redis-cli ping &> /dev/null; then
        echo "   ✓ Redis 服务正常运行"
    else
        echo "   ✗ Redis 服务未运行或无法连接"
        echo ""
        echo "请启动 Redis 服务:"
        echo "  - Docker: docker-compose up -d redis"
        echo "  - 本地: redis-server"
        exit 1
    fi
else
    echo "   ⚠ redis-cli 未安装，跳过直接连接测试"
fi

echo ""

# 运行 Python 测试脚本
echo "2. 运行 Python 测试脚本..."
echo ""

# 设置环境变量使用 Redis 配置
export DJANGO_SETTINGS_MODULE=config.settings.development_redis

# 运行简单测试
python test_redis_simple.py

# 检查测试结果
if [ $? -eq 0 ]; then
    echo ""
    echo "=================================="
    echo "✓ Redis 测试通过"
    echo "=================================="
    echo ""
    echo "运行完整测试:"
    echo "  python test_redis_connection.py"
    echo ""
else
    echo ""
    echo "=================================="
    echo "✗ Redis 测试失败"
    echo "=================================="
    echo ""
    echo "请检查:"
    echo "  1. Redis 服务是否运行"
    echo "  2. Redis URL 配置是否正确"
    echo "  3. 查看 REDIS_TESTING.md 获取帮助"
    echo ""
    exit 1
fi
