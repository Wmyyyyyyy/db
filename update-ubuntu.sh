#!/bin/bash

# ========================================
# 静心启慧博客系统 - 更新脚本
# 用于生产环境的代码更新
# ========================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

DEPLOY_DIR="/www/wwwroot/myblog"

cd "$DEPLOY_DIR"

log_info "开始更新..."

# 1. 拉取最新代码
log_info "拉取最新代码..."
git pull origin master

# 2. 更新后端
log_info "更新后端..."
cd backend
source .venv/bin/activate
pip install -r requirements/production.txt
python manage.py migrate --noinput
python manage.py collectstatic --noinput
deactivate
cd ..

# 3. 更新前端
log_info "更新前端..."
cd web-client
rm -rf dist node_modules package-lock.json
npm install
npm run build
cd ..

log_info "更新admin-client..."

cd admin-client
rm -rf dist node_modules package-lock.json
npm install
npm run build
cd ..

# 4. 重启服务
log_info "重启服务..."
sudo systemctl restart myblog
sudo systemctl restart myblog-celery
sudo systemctl restart myblog-celery-beat
sudo systemctl reload nginx

#!/bin/bash

# 重启静心启慧博客系统服务

echo "正在重启后端服务..."
sudo systemctl restart myblog

echo "正在重启Celery服务..."
sudo systemctl restart myblog-celery
sudo systemctl restart myblog-celery-beat

echo "正在重启Nginx..."
sudo systemctl restart nginx

echo ""
echo "服务状态检查:"
echo "============================================"
sudo systemctl status myblog --no-pager -l
echo ""
sudo systemctl status myblog-celery --no-pager -l
echo ""
sudo systemctl status nginx --no-pager -l

echo ""
echo "所有服务已重启完成！"


log_success "更新完成！"
echo ""
echo "查看状态: sudo systemctl status myblog"
echo "查看日志: tail -f ${DEPLOY_DIR}/logs/error.log"
