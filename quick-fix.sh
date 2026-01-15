#!/bin/bash

echo "=========================================="
echo "  部署问题快速修复脚本"
echo "=========================================="
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 1. 停止所有容器
echo -e "${YELLOW}步骤 1/10: 停止所有容器...${NC}"
docker-compose down
echo -e "${GREEN}✓ 完成${NC}"
echo ""

# 2. 清理数据库卷
echo -e "${YELLOW}步骤 2/10: 清理数据库卷...${NC}"
docker volume rm blog_postgres_data 2>/dev/null && echo -e "${GREEN}✓ 数据库卷已删除${NC}" || echo -e "${YELLOW}! 数据库卷不存在或已删除${NC}"
echo ""

# 3. 清理旧镜像
echo -e "${YELLOW}步骤 3/10: 清理旧镜像...${NC}"
docker rmi blog_web-client 2>/dev/null && echo -e "${GREEN}✓ web-client镜像已删除${NC}" || echo -e "${YELLOW}! web-client镜像不存在${NC}"
docker rmi blog_admin-client 2>/dev/null && echo -e "${GREEN}✓ admin-client镜像已删除${NC}" || echo -e "${YELLOW}! admin-client镜像不存在${NC}"
docker rmi blog_backend 2>/dev/null && echo -e "${GREEN}✓ backend镜像已删除${NC}" || echo -e "${YELLOW}! backend镜像不存在${NC}"
echo ""

# 4. 重新构建镜像
echo -e "${YELLOW}步骤 4/10: 重新构建镜像（不使用缓存）...${NC}"
echo "这可能需要几分钟时间..."
docker-compose build --no-cache
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ 镜像构建成功${NC}"
else
    echo -e "${RED}✗ 镜像构建失败${NC}"
    exit 1
fi
echo ""

# 5. 启动数据库和Redis
echo -e "${YELLOW}步骤 5/10: 启动数据库和Redis...${NC}"
docker-compose up -d postgres redis
echo "等待数据库初始化（30秒）..."
sleep 30
echo -e "${GREEN}✓ 数据库和Redis已启动${NC}"
echo ""

# 6. 检查数据库状态
echo -e "${YELLOW}步骤 6/10: 检查数据库状态...${NC}"
docker-compose logs postgres | tail -20
echo ""

# 7. 启动后端
echo -e "${YELLOW}步骤 7/10: 启动后端服务...${NC}"
docker-compose up -d backend
echo "等待后端启动（30秒）..."
sleep 30
echo -e "${GREEN}✓ 后端已启动${NC}"
echo ""

# 8. 运行数据库迁移
echo -e "${YELLOW}步骤 8/10: 运行数据库迁移...${NC}"
docker exec -it backend python manage.py migrate
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ 数据库迁移成功${NC}"
else
    echo -e "${RED}✗ 数据库迁移失败${NC}"
    echo "查看后端日志："
    docker-compose logs backend | tail -50
    exit 1
fi
echo ""

# 9. 启动前端和Nginx
echo -e "${YELLOW}步骤 9/10: 启动前端和Nginx...${NC}"
docker-compose up -d web-client admin-client nginx
echo "等待服务启动（20秒）..."
sleep 20
echo -e "${GREEN}✓ 前端和Nginx已启动${NC}"
echo ""

# 10. 验证部署
echo -e "${YELLOW}步骤 10/10: 验证部署...${NC}"
echo ""

echo "容器状态："
docker-compose ps
echo ""

echo "检查web-client文件："
docker exec web-client ls -la /usr/share/nginx/html | head -10
echo ""

echo "检查admin-client文件："
docker exec admin-client ls -la /usr/share/nginx/html | head -10
echo ""

echo "检查后端健康状态："
docker exec backend python manage.py check
echo ""

# 11. 收集静态文件
echo -e "${YELLOW}额外步骤: 收集静态文件...${NC}"
docker exec backend python manage.py collectstatic --noinput
echo -e "${GREEN}✓ 静态文件已收集${NC}"
echo ""

echo "=========================================="
echo -e "${GREEN}  部署修复完成！${NC}"
echo "=========================================="
echo ""
echo "下一步操作："
echo "1. 创建超级用户："
echo "   docker exec -it backend python manage.py createsuperuser"
echo ""
echo "2. 访问网站："
echo "   http://benevolence.com.cn"
echo ""
echo "3. 访问管理后台："
echo "   http://benevolence.com.cn/admin"
echo ""
echo "4. 查看实时日志："
echo "   docker-compose logs -f"
echo ""
echo "5. 如果遇到问题，查看特定服务日志："
echo "   docker-compose logs backend"
echo "   docker-compose logs nginx"
echo "   docker-compose logs postgres"
echo ""
