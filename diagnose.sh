#!/bin/bash

echo "=========================================="
echo "  部署问题诊断脚本"
echo "=========================================="
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# 1. 检查Docker和Docker Compose
echo -e "${BLUE}=== 1. Docker环境检查 ===${NC}"
echo "Docker版本："
docker --version
echo ""
echo "Docker Compose版本："
docker-compose --version
echo ""

# 2. 检查容器状态
echo -e "${BLUE}=== 2. 容器状态 ===${NC}"
docker-compose ps
echo ""

# 3. 检查环境变量
echo -e "${BLUE}=== 3. 环境变量检查 ===${NC}"
echo "数据库配置："
grep "POSTGRES" .env
echo ""
echo "Redis配置："
grep "REDIS" .env
echo ""
echo "Django配置："
grep "SECRET_KEY\|DEBUG\|ALLOWED_HOSTS" .env
echo ""

# 4. 检查网络
echo -e "${BLUE}=== 4. Docker网络 ===${NC}"
docker network ls | grep blog
echo ""

# 5. 检查卷
echo -e "${BLUE}=== 5. Docker卷 ===${NC}"
docker volume ls | grep blog
echo ""

# 6. 检查数据库连接
echo -e "${BLUE}=== 6. 数据库连接测试 ===${NC}"
if docker ps | grep -q postgres; then
    echo "PostgreSQL容器正在运行"
    echo "尝试连接数据库..."
    docker exec postgres psql -U myblog_user -d myblog_db -c "SELECT 1;" 2>&1
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✓ 数据库连接成功${NC}"
    else
        echo -e "${RED}✗ 数据库连接失败${NC}"
    fi
else
    echo -e "${YELLOW}! PostgreSQL容器未运行${NC}"
fi
echo ""

# 7. 检查Redis连接
echo -e "${BLUE}=== 7. Redis连接测试 ===${NC}"
if docker ps | grep -q redis; then
    echo "Redis容器正在运行"
    docker exec redis redis-cli ping
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✓ Redis连接成功${NC}"
    else
        echo -e "${RED}✗ Redis连接失败${NC}"
    fi
else
    echo -e "${YELLOW}! Redis容器未运行${NC}"
fi
echo ""

# 8. 检查后端
echo -e "${BLUE}=== 8. 后端服务检查 ===${NC}"
if docker ps | grep -q backend; then
    echo "后端容器正在运行"
    echo "Django检查："
    docker exec backend python manage.py check 2>&1
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✓ Django检查通过${NC}"
    else
        echo -e "${RED}✗ Django检查失败${NC}"
    fi
else
    echo -e "${YELLOW}! 后端容器未运行${NC}"
fi
echo ""

# 9. 检查前端文件
echo -e "${BLUE}=== 9. 前端文件检查 ===${NC}"
if docker ps | grep -q web-client; then
    echo "web-client容器正在运行"
    echo "文件列表："
    docker exec web-client ls -la /usr/share/nginx/html | head -10
    file_count=$(docker exec web-client ls /usr/share/nginx/html | wc -l)
    if [ "$file_count" -gt 2 ]; then
        echo -e "${GREEN}✓ web-client有 $file_count 个文件${NC}"
    else
        echo -e "${RED}✗ web-client目录为空或文件太少${NC}"
    fi
else
    echo -e "${YELLOW}! web-client容器未运行${NC}"
fi
echo ""

if docker ps | grep -q admin-client; then
    echo "admin-client容器正在运行"
    echo "文件列表："
    docker exec admin-client ls -la /usr/share/nginx/html | head -10
    file_count=$(docker exec admin-client ls /usr/share/nginx/html | wc -l)
    if [ "$file_count" -gt 2 ]; then
        echo -e "${GREEN}✓ admin-client有 $file_count 个文件${NC}"
    else
        echo -e "${RED}✗ admin-client目录为空或文件太少${NC}"
    fi
else
    echo -e "${YELLOW}! admin-client容器未运行${NC}"
fi
echo ""

# 10. 检查Nginx
echo -e "${BLUE}=== 10. Nginx检查 ===${NC}"
if docker ps | grep -q nginx; then
    echo "Nginx容器正在运行"
    echo "配置测试："
    docker exec nginx nginx -t 2>&1
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✓ Nginx配置正确${NC}"
    else
        echo -e "${RED}✗ Nginx配置错误${NC}"
    fi
else
    echo -e "${YELLOW}! Nginx容器未运行${NC}"
fi
echo ""

# 11. 检查端口占用
echo -e "${BLUE}=== 11. 端口占用检查 ===${NC}"
echo "检查80端口："
netstat -tuln | grep :80 || echo "80端口未被占用"
echo ""
echo "检查443端口："
netstat -tuln | grep :443 || echo "443端口未被占用"
echo ""

# 12. 最近的日志
echo -e "${BLUE}=== 12. 最近的容器日志 ===${NC}"
echo ""
echo -e "${YELLOW}PostgreSQL日志（最后20行）：${NC}"
docker-compose logs --tail=20 postgres
echo ""
echo -e "${YELLOW}Backend日志（最后20行）：${NC}"
docker-compose logs --tail=20 backend
echo ""
echo -e "${YELLOW}Nginx日志（最后20行）：${NC}"
docker-compose logs --tail=20 nginx
echo ""

# 13. 磁盘空间
echo -e "${BLUE}=== 13. 磁盘空间 ===${NC}"
df -h | grep -E "Filesystem|/$"
echo ""

# 14. Docker资源使用
echo -e "${BLUE}=== 14. Docker资源使用 ===${NC}"
docker stats --no-stream
echo ""

echo "=========================================="
echo -e "${GREEN}  诊断完成${NC}"
echo "=========================================="
echo ""
echo "如果发现问题，可以："
echo "1. 查看完整日志: docker-compose logs [服务名]"
echo "2. 进入容器调试: docker exec -it [容器名] bash"
echo "3. 重启服务: docker-compose restart [服务名]"
echo "4. 完全重建: ./quick-fix.sh"
