#!/bin/bash

# ========================================
# 静心启慧博客系统 - 更新脚本
# ========================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

DEPLOY_DIR="/opt/myblog"

cd "$DEPLOY_DIR"

log_info "开始更新..."

# 1. 拉取最新代码
log_info "拉取最新代码..."
git pull origin master

# 2. 检查是否有变更
if git diff --quiet HEAD@{1} HEAD 2>/dev/null; then
    log_success "代码已是最新，无需更新"
    exit 0
fi

# 3. 检查是否需要重新构建
NEED_REBUILD=false

if git diff --name-only HEAD@{1} HEAD | grep -q "Dockerfile\|package.json\|requirements"; then
    NEED_REBUILD=true
    log_info "检测到依赖变更，需要重新构建..."
fi

if git diff --name-only HEAD@{1} HEAD | grep -q "web-client\|admin-client\|backend"; then
    NEED_REBUILD=true
    log_info "检测到代码变更，需要重新构建..."
fi

# 4. 重新构建
if [ "$NEED_REBUILD" = true ]; then
    log_info "重新构建容器..."
    docker compose build --no-cache
fi

# 5. 重启服务
log_info "重启服务..."
docker compose down
docker compose up -d

# 6. 等待服务启动
log_info "等待服务启动..."
sleep 10

# 7. 数据库迁移
log_info "检查数据库迁移..."
docker compose exec -T backend python manage.py migrate --noinput

# 8. 收集静态文件
log_info "收集静态文件..."
docker compose exec -T backend python manage.py collectstatic --noinput

# 9. 健康检查
log_info "健康检查..."
docker compose ps

log_success "更新完成！"
log_info "访问地址: https://benevolence.com.cn"
