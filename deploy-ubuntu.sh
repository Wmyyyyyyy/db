#!/bin/bash

# ========================================
# 静心启慧博客系统 - 传统部署脚本
# 适用于 Ubuntu 服务器
# 架构: Nginx + Gunicorn(ASGI) + Django + PostgreSQL + Redis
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

# ========================================
# 配置信息（请根据实际情况修改）
# ========================================
DOMAIN="${DOMAIN:-example.com}"
SERVER_IP="${SERVER_IP:-127.0.0.1}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@example.com}"

DEPLOY_DIR="/www/wwwroot/myblog"
LOG_DIR="/www/wwwroot/myblog/logs"
MEDIA_DIR="/www/wwwroot/myblog/media"

POSTGRES_USER="${POSTGRES_USER:-myblog_user}"
POSTGRES_PASSWORD="${POSTGRES_PASSWORD:-}"
POSTGRES_DB="${POSTGRES_DB:-myblog_db}"

SECRET_KEY="${SECRET_KEY:-}"
JWT_SECRET="${JWT_SECRET:-}"
EMAIL_HOST_PASSWORD="${EMAIL_HOST_PASSWORD:-}"
ADMIN_USERNAME="${ADMIN_USERNAME:-admin}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-}"

generate_secret() {
    if command -v openssl >/dev/null 2>&1; then
        openssl rand -base64 48 | tr -d '\n' | cut -c1-64
    else
        python3 - << 'PY'
import secrets
print(secrets.token_urlsafe(48))
PY
    fi
}

collect_sensitive_inputs() {
    log_info "检查敏感配置..."

    if [ "$DOMAIN" = "example.com" ]; then
        log_warning "DOMAIN 仍为默认值，请先通过环境变量覆盖 DOMAIN"
    fi

    if [ -z "$POSTGRES_PASSWORD" ]; then
        read -s -p "请输入 PostgreSQL 密码: " POSTGRES_PASSWORD
        echo
    fi
    if [ -z "$POSTGRES_PASSWORD" ]; then
        log_error "POSTGRES_PASSWORD 不能为空"
        exit 1
    fi

    if [ -z "$SECRET_KEY" ]; then
        SECRET_KEY="$(generate_secret)"
        log_info "已自动生成 SECRET_KEY"
    fi

    if [ -z "$JWT_SECRET" ]; then
        JWT_SECRET="$(generate_secret)"
        log_info "已自动生成 JWT_SECRET"
    fi

    if [ -z "$EMAIL_HOST_PASSWORD" ]; then
        read -s -p "请输入 SMTP 授权码 (可留空): " EMAIL_HOST_PASSWORD
        echo
    fi

    if [ -z "$ADMIN_PASSWORD" ]; then
        read -s -p "请输入初始管理员密码: " ADMIN_PASSWORD
        echo
    fi
    if [ -z "$ADMIN_PASSWORD" ]; then
        log_error "ADMIN_PASSWORD 不能为空"
        exit 1
    fi
}

# ========================================
# 步骤1: 检查系统
# ========================================
check_system() {
    log_info "检查系统环境..."
    
    if [ "$EUID" -ne 0 ]; then
        log_error "请使用root用户或sudo运行此脚本"
        exit 1
    fi
    
    log_success "系统检查通过"
}

# ========================================
# 步骤2: 安装系统依赖
# ========================================
install_dependencies() {
    log_info "更新系统包管理器..."
    apt-get update
    
    log_info "安装系统依赖..."
    apt-get install -y \
        curl wget git vim htop \
        software-properties-common \
        postgresql postgresql-contrib \
        redis-server \
        nginx \
        certbot python3-certbot-nginx \
        ufw \
        supervisor
    
    log_info "安装 Python 3.11..."
    add-apt-repository -y ppa:deadsnakes/ppa
    apt-get update
    apt-get install -y python3.11 python3.11-pip python3.11-venv python3.11-dev python3.11-distutils
    
    log_success "系统依赖安装完成"
}

# ========================================
# 步骤3: 配置防火墙
# ========================================
configure_firewall() {
    log_info "配置防火墙..."
    
    ufw --force reset
    ufw default deny incoming
    ufw default allow outgoing
    ufw allow 22/tcp
    ufw allow 80/tcp
    ufw allow 443/tcp
    ufw --force enable
    
    log_success "防火墙配置完成"
    ufw status
}

# ========================================
# 步骤4: 配置PostgreSQL
# ========================================
configure_postgresql() {
    log_info "配置PostgreSQL数据库..."
    
    sudo -u postgres psql << EOF
CREATE USER ${POSTGRES_USER} WITH PASSWORD '${POSTGRES_PASSWORD}';
CREATE DATABASE ${POSTGRES_DB} OWNER ${POSTGRES_USER};
GRANT ALL PRIVILEGES ON DATABASE ${POSTGRES_DB} TO ${POSTGRES_USER};
EOF
    
    log_success "PostgreSQL配置完成"
}

# ========================================
# 步骤5: 配置Redis
# ========================================
configure_redis() {
    log_info "配置Redis..."
    
    systemctl enable redis-server
    systemctl start redis-server
    
    log_success "Redis配置完成"
}

# ========================================
# 步骤6: 克隆代码
# ========================================
clone_code() {
    log_info "克隆代码..."
    
    mkdir -p /www/wwwroot
    
    if [ -d "$DEPLOY_DIR" ]; then
        log_warning "部署目录已存在"
        read -p "是否删除并重新克隆? (y/n): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            rm -rf "$DEPLOY_DIR"
        else
            log_info "使用现有目录"
            return
        fi
    fi
    
    log_info "请输入Gitee仓库地址:"
    read -r GITEE_REPO
    
    git clone "$GITEE_REPO" "$DEPLOY_DIR"
    
    log_success "代码克隆完成"
}

# ========================================
# 步骤7: 配置Python环境
# ========================================
configure_python() {
    log_info "配置Python环境 (Python 3.11)..."
    
    cd "$DEPLOY_DIR/backend"
    
    python3.11 -m venv .venv
    source .venv/bin/activate
    
    pip install --upgrade pip
    pip install -r requirements/production.txt
    pip install gunicorn uvicorn
    
    deactivate
    
    log_success "Python环境配置完成"
}

# ========================================
# 步骤8: 配置环境变量
# ========================================
configure_env() {
    log_info "配置环境变量..."
    
    cd "$DEPLOY_DIR"
    
    cat > backend/.env << EOF
DEBUG=False
SECRET_KEY=${SECRET_KEY}
ALLOWED_HOSTS=${DOMAIN},www.${DOMAIN},${SERVER_IP},localhost,127.0.0.1

POSTGRES_DB=${POSTGRES_DB}
POSTGRES_USER=${POSTGRES_USER}
POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
POSTGRES_HOST=localhost
POSTGRES_PORT=5432

REDIS_URL=redis://localhost:6379/0

JWT_SECRET=${JWT_SECRET}
JWT_SECRET_KEY=${JWT_SECRET}
SITE_DOMAIN=${DOMAIN}

EMAIL_HOST=smtp.qq.com
EMAIL_PORT=465
EMAIL_USE_SSL=True
EMAIL_HOST_USER=${ADMIN_EMAIL}
EMAIL_HOST_PASSWORD=${EMAIL_HOST_PASSWORD}
DEFAULT_FROM_EMAIL=${ADMIN_EMAIL}
EOF
    
    mkdir -p "$LOG_DIR"
    mkdir -p "$MEDIA_DIR"
    
    log_success "环境变量配置完成"
}

# ========================================
# 步骤9: 初始化数据库
# ========================================
initialize_database() {
    log_info "初始化数据库..."
    
    cd "$DEPLOY_DIR/backend"
    source .venv/bin/activate
    export DJANGO_SETTINGS_MODULE=config.settings.production
    
    python manage.py migrate --noinput
    python manage.py migrate django_celery_beat --noinput
    python manage.py collectstatic --noinput
    
    log_info "创建超级管理员..."
    python manage.py create_superuser --username "${ADMIN_USERNAME}" --email "${ADMIN_EMAIL}" --password "${ADMIN_PASSWORD}"
    
    deactivate
    
    log_success "数据库初始化完成"
}

# ========================================
# 步骤10: 构建前端
# ========================================
# ========================================
# 解决 Rollup 平台兼容性问题的专用函数
# ========================================
fix_rollup_compatibility() {
    log_info "解决 Rollup 平台兼容性问题..."
    
    # 1. 清理所有可能的缓存
    log_info "清理 npm 缓存..."
    npm cache clean --force
    
    # 2. 检查是否存在 rollup 相关的错误模块
    if npm ls @rollup/rollup-linux-x64-gnu >/dev/null 2>&1; then
        log_info "发现 @rollup/rollup-linux-x64-gnu，重新安装..."
        npm uninstall @rollup/rollup-linux-x64-gnu 2>/dev/null || true
    fi
    
    # 3. 重新安装正确的平台模块
    log_info "重新安装 Linux 平台的 Rollup 模块..."
    npm install --platform=linux --arch=x64 --force
    
    log_success "Rollup 平台兼容性修复完成"
}

build_frontend() {
    log_info "构建前端..."
    
    if command -v npm &> /dev/null; then
        log_info "npm已安装"
    else
        log_info "安装Node.js 20..."
        curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
        apt-get install -y nodejs
    fi
    
    # 检查并升级 npm 到最新版本（解决可选依赖问题）
    log_info "检查 npm 版本..."
    CURRENT_NPM_VERSION=$(npm --version)
    log_info "当前 npm 版本: $CURRENT_NPM_VERSION"
    
    # 升级 npm 到最新版本
    log_info "升级 npm 到最新版本..."
    npm install -g npm@latest
    
    NEW_NPM_VERSION=$(npm --version)
    log_info "升级后 npm 版本: $NEW_NPM_VERSION"
    
    cd "$DEPLOY_DIR/web-client"
    log_info "清理 web-client 依赖缓存..."
    rm -rf node_modules package-lock.json dist
    
    # 使用 --platform 和 --arch 参数确保安装正确的原生模块
    log_info "安装 web-client 依赖 (指定 Linux 平台)..."
    npm install --platform=linux --arch=x64 --verbose
    
    log_info "构建 web-client..."
    npm run build
    
    log_success "web-client 构建完成"
    
    cd "$DEPLOY_DIR/admin-client"
    log_info "清理 admin-client 依赖缓存..."
    rm -rf node_modules package-lock.json dist
    
    # 使用 --platform 和 --arch 参数确保安装正确的原生模块
    log_info "安装 admin-client 依赖 (指定 Linux 平台)..."
    npm install --platform=linux --arch=x64 --verbose
    
    log_info "构建 admin-client..."
    VITE_WS_HOST=${DOMAIN} npm run build
    
    log_success "admin-client 构建完成"
}

# ========================================
# 步骤11: 配置ASGI服务（Gunicorn + UvicornWorker）
# ========================================
configure_gunicorn() {
    log_info "配置ASGI服务..."
    
    cat > /etc/systemd/system/myblog.service << EOF
[Unit]
Description=MyBlog ASGI Service
After=network.target postgresql.service redis.service

[Service]
User=www-data
Group=www-data
WorkingDirectory=${DEPLOY_DIR}/backend
EnvironmentFile=${DEPLOY_DIR}/backend/.env
Environment="PATH=${DEPLOY_DIR}/backend/.venv/bin"
Environment="DJANGO_SETTINGS_MODULE=config.settings.production"
ExecStart=${DEPLOY_DIR}/backend/.venv/bin/gunicorn \\
    --workers 3 \\
    --worker-class uvicorn.workers.UvicornWorker \\
    --bind unix:${DEPLOY_DIR}/gunicorn.sock \\
    --timeout 120 \\
    --access-logfile ${LOG_DIR}/access.log \\
    --error-logfile ${LOG_DIR}/error.log \\
    --log-level info \\
    config.asgi:application

[Install]
WantedBy=multi-user.target
EOF
    
    chown -R www-data:www-data "$DEPLOY_DIR"
    
    systemctl daemon-reload
    systemctl enable myblog
    systemctl start myblog
    
    log_success "ASGI服务配置完成"
}

# ========================================
# 步骤12: 配置Celery服务
# ========================================
configure_celery() {
    log_info "配置Celery服务..."
    
    cat > /etc/systemd/system/myblog-celery.service << EOF
[Unit]
Description=MyBlog Celery Worker
After=network.target redis.service

[Service]
User=www-data
Group=www-data
WorkingDirectory=${DEPLOY_DIR}/backend
EnvironmentFile=${DEPLOY_DIR}/backend/.env
Environment="PATH=${DEPLOY_DIR}/backend/.venv/bin"
Environment="DJANGO_SETTINGS_MODULE=config.settings.production"
ExecStart=${DEPLOY_DIR}/backend/.venv/bin/celery -A config worker -l info

[Install]
WantedBy=multi-user.target
EOF
    
    cat > /etc/systemd/system/myblog-celery-beat.service << EOF
[Unit]
Description=MyBlog Celery Beat
After=network.target redis.service

[Service]
User=www-data
Group=www-data
WorkingDirectory=${DEPLOY_DIR}/backend
EnvironmentFile=${DEPLOY_DIR}/backend/.env
Environment="PATH=${DEPLOY_DIR}/backend/.venv/bin"
Environment="DJANGO_SETTINGS_MODULE=config.settings.production"
ExecStart=${DEPLOY_DIR}/backend/.venv/bin/celery -A config beat -l info

[Install]
WantedBy=multi-user.target
EOF
    
    systemctl daemon-reload
    systemctl enable myblog-celery myblog-celery-beat
    systemctl start myblog-celery myblog-celery-beat
    
    log_success "Celery服务配置完成"
}

# ========================================
# 步骤13: 配置Nginx
# ========================================
configure_nginx() {
    log_info "配置Nginx..."
    
    cp "$DEPLOY_DIR/nginx/myblog.conf" /etc/nginx/sites-available/myblog
    
    ln -sf /etc/nginx/sites-available/myblog /etc/nginx/sites-enabled/
    rm -f /etc/nginx/sites-enabled/default
    
    nginx -t
    systemctl restart nginx
    
    log_success "Nginx配置完成"
}

# ========================================
# 步骤14: 获取SSL证书
# ========================================
obtain_ssl() {
    log_info "获取SSL证书..."
    
    if [ -d "/etc/letsencrypt/live/${DOMAIN}" ]; then
        log_warning "SSL证书已存在"
        return
    fi
    
    log_info "使用 standalone 模式获取证书..."
    systemctl stop nginx 2>/dev/null || true
    
    certbot certonly --standalone \
        --email "${ADMIN_EMAIL}" \
        --agree-tos \
        --no-eff-email \
        -d "${DOMAIN}" \
        -d "www.${DOMAIN}"
    
    if [ $? -eq 0 ]; then
        log_success "SSL证书获取成功"
    else
        log_error "SSL证书获取失败，请检查域名解析"
        exit 1
    fi
    
    (crontab -l 2>/dev/null; echo "0 3 * * * certbot renew --quiet --post-hook 'systemctl reload nginx'") | crontab -
    
    log_success "SSL证书配置完成"
}

# ========================================
# 步骤15: 验证 WebSocket 连通
# ========================================
verify_websocket() {
    log_info "验证 /ws/ 连通..."

    local status_line
    status_line=$(curl --resolve "${DOMAIN}:443:127.0.0.1" -k -i -s \
        -H "Connection: Upgrade" \
        -H "Upgrade: websocket" \
        -H "Sec-WebSocket-Version: 13" \
        -H "Sec-WebSocket-Key: x3JJHMbDL1EzLkh9GBhXDw==" \
        "https://${DOMAIN}/ws/notifications/?token=invalid" | head -n 1 || true)

    if [ -z "$status_line" ]; then
        status_line=$(curl --unix-socket "${DEPLOY_DIR}/gunicorn.sock" -i -s \
            -H "Connection: Upgrade" \
            -H "Upgrade: websocket" \
            -H "Sec-WebSocket-Version: 13" \
            -H "Sec-WebSocket-Key: x3JJHMbDL1EzLkh9GBhXDw==" \
            "http://localhost/ws/notifications/?token=invalid" | head -n 1 || true)
    fi

    if echo "$status_line" | grep -Eq "101|401|403"; then
        log_success "/ws/ 已连通 (${status_line})"
    else
        log_warning "/ws/ 连通验证失败 (${status_line:-无响应})"
    fi
}

# ========================================
# 步骤16: 配置备份
# ========================================
configure_backup() {
    log_info "配置自动备份..."
    
    mkdir -p /opt/backups/myblog
    
    cat > /opt/backups/myblog/backup.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/opt/backups/myblog"
DATE=$(date +%Y%m%d_%H%M%S)

pg_dump -U myblog_user myblog_db > ${BACKUP_DIR}/db_${DATE}.sql
tar -czf ${BACKUP_DIR}/media_${DATE}.tar.gz -C /www/wwwroot/myblog media/

find ${BACKUP_DIR} -name "*.sql" -mtime +30 -delete
find ${BACKUP_DIR} -name "*.tar.gz" -mtime +30 -delete
EOF
    
    chmod +x /opt/backups/myblog/backup.sh
    
    (crontab -l 2>/dev/null; echo "0 2 * * * /opt/backups/myblog/backup.sh >> /var/log/myblog_backup.log 2>&1") | crontab -
    
    log_success "备份配置完成"
}

# ========================================
# 显示部署信息
# ========================================
show_info() {
    echo ""
    echo "========================================"
    echo "   部署完成 - 静心启慧博客系统"
    echo "========================================"
    echo ""
    echo "网站地址: https://${DOMAIN}"
    echo "管理后台: https://${DOMAIN}/admin-panel/"
    echo "Django后台: https://${DOMAIN}/django-admin/"
    echo ""
    echo "管理员账户: ${ADMIN_USERNAME} (密码为部署时输入值)"
    echo "数据库账户: ${POSTGRES_USER}"
    echo ""
    echo "常用命令:"
    echo "  重启后端: systemctl restart myblog"
    echo "  重启Nginx: systemctl restart nginx"
    echo "  查看日志: tail -f /www/wwwroot/myblog/logs/error.log"
    echo "  手动备份: /opt/backups/myblog/backup.sh"
    echo "  检查部署: bash /www/wwwroot/myblog/check-deploy.sh"
    echo ""
}

# ========================================
# 主函数
# ========================================
main() {
    echo ""
    echo "========================================"
    echo "   静心启慧博客系统 - 传统部署脚本"
    echo "========================================"
    echo ""
    read -p "确认开始部署? (y/n): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 0
    fi
    
    check_system
    collect_sensitive_inputs
    install_dependencies
    configure_firewall
    configure_postgresql
    configure_redis
    clone_code
    configure_python
    configure_env
    initialize_database
    build_frontend
    configure_gunicorn
    configure_celery
    obtain_ssl
    configure_nginx
    verify_websocket
    configure_backup
    show_info
    
    log_success "部署完成！"
}

main "$@"
