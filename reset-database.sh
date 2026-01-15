#!/bin/bash

echo "=========================================="
echo "  数据库密码重置脚本"
echo "=========================================="
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# 警告
echo -e "${RED}警告: 此操作将删除所有数据库数据！${NC}"
echo -e "${YELLOW}请确认你要继续（输入 yes 继续）：${NC}"
read -r confirmation

if [ "$confirmation" != "yes" ]; then
    echo "操作已取消"
    exit 0
fi

echo ""
echo -e "${YELLOW}1. 停止所有容器...${NC}"
docker-compose down
echo -e "${GREEN}✓ 完成${NC}"
echo ""

echo -e "${YELLOW}2. 删除数据库卷...${NC}"
docker volume rm blog_postgres_data 2>/dev/null || true
echo -e "${GREEN}✓ 完成${NC}"
echo ""

echo -e "${YELLOW}3. 检查.env文件中的数据库配置...${NC}"
echo "当前配置："
grep "POSTGRES" .env
echo ""

echo -e "${YELLOW}4. 只启动PostgreSQL容器...${NC}"
docker-compose up -d postgres
echo "等待数据库初始化（30秒）..."
sleep 30
echo -e "${GREEN}✓ 完成${NC}"
echo ""

echo -e "${YELLOW}5. 检查数据库日志...${NC}"
docker-compose logs postgres | tail -30
echo ""

echo -e "${YELLOW}6. 测试数据库连接...${NC}"
echo "尝试连接到数据库..."
docker exec -it postgres psql -U myblog_user -d myblog_db -c "SELECT version();"
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ 数据库连接成功！${NC}"
else
    echo -e "${RED}✗ 数据库连接失败${NC}"
    echo ""
    echo "请检查："
    echo "1. .env文件中的POSTGRES_USER和POSTGRES_PASSWORD"
    echo "2. 数据库容器日志: docker-compose logs postgres"
    exit 1
fi
echo ""

echo -e "${GREEN}数据库重置完成！${NC}"
echo ""
echo "下一步："
echo "1. 启动其他服务: docker-compose up -d"
echo "2. 运行迁移: docker exec -it backend python manage.py migrate"
echo "3. 创建超级用户: docker exec -it backend python manage.py createsuperuser"
