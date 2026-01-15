#!/bin/bash

echo "=== 修复数据库配置问题 ==="

# 1. 停止所有容器
echo "1. 停止所有容器..."
docker-compose down

# 2. 检查.env文件
echo "2. 检查.env文件..."
if [ ! -f ".env" ]; then
    echo "错误：.env文件不存在"
    echo "正在从.env.example创建..."
    cp .env.example .env
    echo "请编辑.env文件，设置正确的配置"
    exit 1
fi

# 3. 显示当前数据库配置
echo "3. 当前数据库配置："
grep "POSTGRES_" .env

# 4. 确认配置是否正确
echo ""
echo "请确认以下配置："
echo "- POSTGRES_HOST 应该是 'postgres'（docker-compose服务名）"
echo "- POSTGRES_DB 应该是你想要的数据库名（如 myblog_db）"
echo ""
read -p "配置是否正确？(y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "请编辑.env文件后重新运行此脚本"
    exit 1
fi

# 5. 删除旧的volumes（可选）
echo ""
read -p "是否删除旧的数据库volume？这会删除所有数据！(y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "删除postgres volume..."
    docker volume rm blog_postgres_data 2>/dev/null || true
fi

# 6. 启动postgres
echo "5. 启动PostgreSQL..."
docker-compose up -d postgres

# 7. 等待postgres就绪
echo "6. 等待PostgreSQL就绪..."
sleep 10

# 8. 检查postgres状态
echo "7. 检查PostgreSQL状态..."
docker-compose exec postgres pg_isready -U myblog_user

# 9. 检查数据库是否存在
echo "8. 检查数据库..."
DB_EXISTS=$(docker-compose exec -T postgres psql -U myblog_user -lqt | cut -d \| -f 1 | grep -w myblog_db | wc -l)

if [ "$DB_EXISTS" -eq "0" ]; then
    echo "数据库不存在，正在创建..."
    docker-compose exec -T postgres psql -U myblog_user -c "CREATE DATABASE myblog_db;"
    echo "✓ 数据库创建成功"
else
    echo "✓ 数据库已存在"
fi

# 10. 启动redis
echo "9. 启动Redis..."
docker-compose up -d redis
sleep 5

# 11. 重新构建backend
echo "10. 重新构建backend..."
docker-compose build backend

# 12. 启动backend
echo "11. 启动backend..."
docker-compose up -d backend

# 13. 等待backend启动
echo "12. 等待backend启动..."
sleep 15

# 14. 检查backend日志
echo "13. 检查backend日志..."
docker logs backend --tail 50

# 15. 检查所有容器状态
echo ""
echo "14. 检查所有容器状态..."
docker-compose ps

echo ""
echo "=== 修复完成 ==="
echo ""
echo "如果backend仍然有问题，请运行："
echo "  docker logs -f backend"
echo ""
echo "手动测试数据库连接："
echo "  docker-compose exec backend python manage.py check --database default"
