#!/bin/bash

# 生产环境部署脚本
# 用途: 检查环境变量、构建镜像、执行迁移、启动生产环境

set -e

echo "=========================================="
echo "  静心启慧 - 生产环境部署脚本"
echo "=========================================="
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 检查是否在项目根目录
if [ ! -f "docker-compose.prod.yml" ]; then
    echo -e "${RED}错误: 请在项目根目录运行此脚本${NC}"
    exit 1
fi

# 检查Docker环境
echo "检查Docker环境..."
if ! command -v docker &> /dev/null; then
    echo -e "${RED}错误: Docker未安装${NC}"
    exit 1
fi

if ! docker info &> /dev/null; then
    echo -e "${RED}错误: Docker未运行${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Docker环境正常${NC}"
echo ""

# 检查必需的环境变量文件
echo "检查环境变量配置..."
REQUIRED_ENV_FILES=(
    ".env.production"
    "backend/.env.production"
    "web-client/.env.production"
    "admin-client/.env.production"
)

for env_file in "${REQUIRED_ENV_FILES[@]}"; do
    if [ ! -f "$env_file" ]; then
        echo -e "${RED}错误: $env_file 文件不存在${NC}"
        echo "请从对应的.example文件创建并配置生产环境变量"
        exit 1
    fi
done

echo -e "${GREEN}✓ 环境变量文件完整${NC}"

# 检查关键环境变量
echo "检查关键环境变量..."
source .env.production

REQUIRED_VARS=(
    "DJANGO_SECRET_KEY"
    "DB_PASSWORD"
    "JWT_SECRET_KEY"
)

for var in "${REQUIRED_VARS[@]}"; do
    if [ -z "${!var}" ]; then
        echo -e "${RED}错误: 环境变量 $var 未设置${NC}"
        exit 1
    fi
done

echo -e "${GREEN}✓ 关键环境变量已设置${NC}"
echo ""

# 确认部署
echo -e "${YELLOW}警告: 即将部署到生产环境${NC}"
echo "这将执行以下操作:"
echo "  1. 停止现有服务"
echo "  2. 构建新的Docker镜像"
echo "  3. 执行数据库迁移"
echo "  4. 启动生产服务"
echo ""
read -p "确认继续部署? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
    echo "部署已取消"
    exit 0
fi

echo ""
echo "=========================================="
echo "  开始部署"
echo "=========================================="
echo ""

# 创建备份标签
BACKUP_TAG="backup-$(date +%Y%m%d-%H%M%S)"
echo -e "${BLUE}创建备份标签: $BACKUP_TAG${NC}"

# 标记当前运行的镜像（如果存在）
if docker images | grep -q "backend"; then
    docker tag backend:latest backend:$BACKUP_TAG 2>/dev/null || true
fi
if docker images | grep -q "web-client"; then
    docker tag web-client:latest web-client:$BACKUP_TAG 2>/dev/null || true
fi
if docker images | grep -q "admin-client"; then
    docker tag admin-client:latest admin-client:$BACKUP_TAG 2>/dev/null || true
fi

echo ""

# 停止现有服务
echo -e "${BLUE}步骤 1/4: 停止现有服务${NC}"
docker-compose -f docker-compose.prod.yml down
echo -e "${GREEN}✓ 服务已停止${NC}"
echo ""

# 构建生产镜像
echo -e "${BLUE}步骤 2/4: 构建生产镜像${NC}"
echo "这可能需要几分钟时间..."
docker-compose -f docker-compose.prod.yml build --no-cache

if [ $? -ne 0 ]; then
    echo -e "${RED}错误: 镜像构建失败${NC}"
    echo "正在回滚..."
    docker-compose -f docker-compose.prod.yml up -d
    exit 1
fi

echo -e "${GREEN}✓ 镜像构建完成${NC}"
echo ""

# 启动数据库和Redis（用于迁移）
echo -e "${BLUE}步骤 3/4: 执行数据库迁移${NC}"
docker-compose -f docker-compose.prod.yml up -d db redis

# 等待数据库就绪
echo "等待数据库就绪..."
sleep 10

# 执行数据库迁移
echo "执行Django迁移..."
docker-compose -f docker-compose.prod.yml run --rm backend python manage.py migrate

if [ $? -ne 0 ]; then
    echo -e "${RED}错误: 数据库迁移失败${NC}"
    echo "正在回滚..."
    docker-compose -f docker-compose.prod.yml down
    exit 1
fi

# 收集静态文件
echo "收集静态文件..."
docker-compose -f docker-compose.prod.yml run --rm backend python manage.py collectstatic --noinput

echo -e "${GREEN}✓ 数据库迁移完成${NC}"
echo ""

# 启动所有服务
echo -e "${BLUE}步骤 4/4: 启动生产服务${NC}"
docker-compose -f docker-compose.prod.yml up -d

if [ $? -ne 0 ]; then
    echo -e "${RED}错误: 服务启动失败${NC}"
    exit 1
fi

echo -e "${GREEN}✓ 服务启动完成${NC}"
echo ""

# 等待服务启动
echo "等待服务启动..."
sleep 15

# 验证部署
echo ""
echo "=========================================="
echo "  验证部署"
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
            echo -e "${RED}警告: 后端健康检查失败${NC}"
            echo "请检查日志: docker-compose -f docker-compose.prod.yml logs backend"
        else
            echo "等待后端启动... ($i/5)"
            sleep 5
        fi
    fi
done

echo ""
echo "=========================================="
echo "  部署完成"
echo "=========================================="
echo ""
echo -e "${GREEN}生产环境部署成功！${NC}"
echo ""
echo "服务访问地址:"
echo "  网站: https://benevolence.com.cn"
echo "  API: https://benevolence.com.cn/api/v1/"
echo ""
echo "监控服务:"
echo "  Prometheus: http://localhost:9090"
echo "  Grafana: http://localhost:3000"
echo ""
echo "常用命令:"
echo "  查看日志: docker-compose -f docker-compose.prod.yml logs -f"
echo "  重启服务: docker-compose -f docker-compose.prod.yml restart"
echo "  停止服务: docker-compose -f docker-compose.prod.yml down"
echo ""
echo "备份标签: $BACKUP_TAG"
echo "如需回滚，请运行: ./scripts/rollback.sh $BACKUP_TAG"
echo ""
