#!/bin/bash

# ========================================
# 服务器端代码和配置更新脚本
# 适用于 Ubuntu 服务器
# ========================================

set -e

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# 服务器连接信息
SERVER_IP="62.234.12.156"
SERVER_USER="ubuntu"
DEPLOY_DIR="/www/wwwroot/myblog"

# 更新服务器代码
update_code() {
    log_info "更新服务器代码..."

    ssh -o StrictHostKeyChecking=no "$SERVER_USER@$SERVER_IP" << 'EOF'
    cd /www/wwwroot/myblog
    git pull origin master

    if [ $? -eq 0 ]; then
        echo "代码更新成功"
    else
        echo "代码更新失败"
        exit 1
    fi
EOF

    log_success "服务器代码更新完成"
}

# 更新Nginx配置
update_nginx_config() {
    log_info "更新Nginx配置..."

    ssh -o StrictHostKeyChecking=no "$SERVER_USER@$SERVER_IP" << 'EOF'
    cd /www/wwwroot/myblog

    # 检查Nginx配置文件是否存在
    if [ -f "nginx/myblog.conf" ]; then
        # 备份旧配置
        sudo cp /etc/nginx/sites-available/myblog /etc/nginx/sites-available/myblog.bak 2>/dev/null || true
        # 复制新配置
        sudo cp nginx/myblog.conf /etc/nginx/sites-available/myblog
        # 创建软链接
        sudo ln -sf /etc/nginx/sites-available/myblog /etc/nginx/sites-enabled/
        # 删除默认配置
        sudo rm -f /etc/nginx/sites-enabled/default
        # 检查配置语法
        sudo nginx -t
        # 重启Nginx服务
        sudo systemctl reload nginx
        echo "Nginx配置更新成功"
    else
        echo "Nginx配置文件不存在"
        exit 1
    fi
EOF

    log_success "Nginx配置更新完成"
}

# 检查服务状态
check_services() {
    log_info "检查服务状态..."

    ssh -o StrictHostKeyChecking=no "$SERVER_USER@$SERVER_IP" << 'EOF'
    # 检查gunicorn服务
    if systemctl status myblog >/dev/null 2>&1; then
        echo "myblog服务运行正常"
    else
        echo "myblog服务未运行，正在启动..."
        sudo systemctl start myblog
    fi

    # 检查Nginx服务
    if systemctl status nginx >/dev/null 2>&1; then
        echo "Nginx服务运行正常"
    else
        echo "Nginx服务未运行，正在启动..."
        sudo systemctl start nginx
    fi

    # 检查Redis服务
    if systemctl status redis-server >/dev/null 2>&1; then
        echo "Redis服务运行正常"
    else
        echo "Redis服务未运行，正在启动..."
        sudo systemctl start redis-server
    fi
EOF

    log_success "服务状态检查完成"
}

# 主函数
main() {
    echo ""
    echo "========================================"
    echo "   服务器端代码和配置更新"
    echo "========================================"
    echo ""

    log_info "连接服务器: $SERVER_USER@$SERVER_IP"

    update_code
    update_nginx_config
    check_services

    log_success "服务器端更新完成！"
}

main "$@"
