#!/bin/bash

# 回滚脚本
# 用途: 停止当前服务、恢复上一版本、验证服务状态

set -e

echo "=========================================="
echo "  静心启慧 - 服务回滚脚本"
echo "=========================================="
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 检查参数
if [ $# -eq 0 ]; then
    echo -e "${YELLOW}未指定备份标签，将回滚到最近的备份${NC}"
    echo ""
    
    # 查找最近的备份标签
    BACKUP_TAG=$(docker images | grep "backup-" | head -n 1 | awk '{print $2}')
    
    if [ -z "$BACKUP_TAG" ]; then
        echo -e "${RED}错误: 未找到备份镜像${NC}"
        echo ""
        echo "可用的备份标签:"
        docker images | grep "backup-" || echo "  (无备份镜像)"
        echo ""
        echo "用法: $0 <备份标签>"
        echo "示例: $0 backup-20260106-120000"
        exit 1
    fi
    
    echo "找到最近的备份: $BACKUP_TAG"
else
    BACKUP_TAG=$1
fi

echo ""
echo "回滚目标: $BACKUP_TAG"
echo ""

# 检查备份镜像是否存在
echo "检查备份镜像..."
BACKEND_BACKUP=$(docker images | grep "backend" | grep "$BACKUP_TAG" | wc -l)
WEB_BACKUP=$(docker images | grep "web-client" | grep "$BACKUP_TAG" | wc -l)
ADMIN_BACKUP=$(docker images | grep "admin-client" | grep "$BACKUP_TAG" | wc -l)

if [ "$BACKEND_BACKUP" -eq 0 ] && [ "$WEB_BACKUP" -eq 0 ] && [ "$ADMIN_BACKUP" -eq 0 ]; then
    echo -e "${RED}错误: 未找到标签为 $BACKUP_TAG 的备份镜像${NC}"
    echo ""
    echo "可用的备份标签:"
    docker images | grep "backup-" | awk '{print $2}' | sort -u
    exit 1
fi

echo -e "${GREEN}✓ 找到备份镜像${NC}"
if [ "$BACKEND_BACKUP" -gt 0 ]; then
    echo "  - backend:$BACKUP_TAG"
fi
if [ "$WEB_BACKUP" -gt 0 ]; then
    echo "  - web-client:$BACKUP_TAG"
fi
if [ "$ADMIN_BACKUP" -gt 0 ]; then
    echo "  - admin-client:$BACKUP_TAG"
fi
echo ""

# 警告确认
echo -e "${YELLOW}警告: 此操作将回滚到之前的版本！${NC}"
echo ""
echo "这将执行以下操作:"
echo "  1. 停止当前运行的服务"
echo "  2. 恢复备份镜像为latest标签"
echo "  3. 重启服务"
echo ""
read -p "确认继续回滚? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
    echo "回滚已取消"
    exit 0
fi

echo ""
echo "=========================================="
echo "  开始回滚"
echo "=========================================="
echo ""

# 步骤1: 停止当前服务
echo -e "${BLUE}步骤 1/3: 停止当前服务${NC}"
docker-compose -f docker-compose.prod.yml down

if [ $? -ne 0 ]; then
    echo -e "${RED}错误: 停止服务失败${NC}"
    exit 1
fi

echo -e "${GREEN}✓ 服务已停止${NC}"
echo ""

# 步骤2: 恢复备份镜像
echo -e "${BLUE}步骤 2/3: 恢复备份镜像${NC}"

# 创建当前镜像的备份（以防回滚失败）
ROLLBACK_BACKUP_TAG="rollback-backup-$(date +%Y%m%d-%H%M%S)"
echo "创建当前镜像备份: $ROLLBACK_BACKUP_TAG"

if docker images | grep -q "backend.*latest"; then
    docker tag backend:latest backend:$ROLLBACK_BACKUP_TAG 2>/dev/null || true
fi
if docker images | grep -q "web-client.*latest"; then
    docker tag web-client:latest web-client:$ROLLBACK_BACKUP_TAG 2>/dev/null || true
fi
if docker images | grep -q "admin-client.*latest"; then
    docker tag admin-client:latest admin-client:$ROLLBACK_BACKUP_TAG 2>/dev/null || true
fi

echo ""

# 恢复备份镜像为latest
echo "恢复备份镜像为latest标签..."

if [ "$BACKEND_BACKUP" -gt 0 ]; then
    docker tag backend:$BACKUP_TAG backend:latest
    echo "  ✓ backend:$BACKUP_TAG -> backend:latest"
fi

if [ "$WEB_BACKUP" -gt 0 ]; then
    docker tag web-client:$BACKUP_TAG web-client:latest
    echo "  ✓ web-client:$BACKUP_TAG -> web-client:latest"
fi

if [ "$ADMIN_BACKUP" -gt 0 ]; then
    docker tag admin-client:$BACKUP_TAG admin-client:latest
    echo "  ✓ admin-client:$BACKUP_TAG -> admin-client:latest"
fi

echo -e "${GREEN}✓ 备份镜像已恢复${NC}"
echo ""

# 步骤3: 重启服务
echo -e "${BLUE}步骤 3/3: 重启服务${NC}"
docker-compose -f docker-compose.prod.yml up -d

if [ $? -ne 0 ]; then
    echo -e "${RED}错误: 服务启动失败${NC}"
    echo ""
    echo "尝试恢复到回滚前的状态..."
    
    # 恢复到回滚前的镜像
    if docker images | grep -q "backend.*$ROLLBACK_BACKUP_TAG"; then
        docker tag backend:$ROLLBACK_BACKUP_TAG backend:latest
    fi
    if docker images | grep -q "web-client.*$ROLLBACK_BACKUP_TAG"; then
        docker tag web-client:$ROLLBACK_BACKUP_TAG web-client:latest
    fi
    if docker images | grep -q "admin-client.*$ROLLBACK_BACKUP_TAG"; then
        docker tag admin-client:$ROLLBACK_BACKUP_TAG admin-client:latest
    fi
    
    docker-compose -f docker-compose.prod.yml up -d
    exit 1
fi

echo -e "${GREEN}✓ 服务已启动${NC}"
echo ""

# 等待服务启动
echo "等待服务启动..."
sleep 15

# 验证服务状态
echo ""
echo "=========================================="
echo "  验证服务状态"
echo "=========================================="

# 检查容器状态
echo "检查容器状态..."
docker-compose -f docker-compose.prod.yml ps

# 检查后端健康状态
echo ""
echo "检查后端健康状态..."
HEALTH_CHECK_URL="http://localhost:8000/api/v1/health/"

for i in {1..5}; do
    if curl -f -s $HEALTH_CHECK_URL > /dev/null; then
        echo -e "${GREEN}✓ 后端健康检查通过${NC}"
        break
    else
        if [ $i -eq 5 ]; then
            echo -e "${YELLOW}警告: 后端健康检查失败${NC}"
            echo "请检查日志: docker-compose -f docker-compose.prod.yml logs backend"
        else
            echo "等待后端启动... ($i/5)"
            sleep 5
        fi
    fi
done

echo ""
echo "=========================================="
echo "  回滚完成"
echo "=========================================="
echo ""
echo -e "${GREEN}服务回滚成功！${NC}"
echo ""
echo "回滚信息:"
echo "  回滚到版本: $BACKUP_TAG"
echo "  回滚前备份: $ROLLBACK_BACKUP_TAG"
echo ""
echo "服务访问地址:"
echo "  网站: https://benevolence.com.cn"
echo "  API: https://benevolence.com.cn/api/v1/"
echo ""
echo "常用命令:"
echo "  查看日志: docker-compose -f docker-compose.prod.yml logs -f"
echo "  重启服务: docker-compose -f docker-compose.prod.yml restart"
echo ""
echo "如果回滚后仍有问题，可以恢复到回滚前的状态:"
echo "  ./scripts/rollback.sh $ROLLBACK_BACKUP_TAG"
echo ""
