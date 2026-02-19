#!/bin/bash

# ========================================
# 静心启慧博客系统 - 传统部署脚本
# 适用于 Ubuntu 服务器
# 架构: Nginx + Gunicorn + Django + PostgreSQL + Redis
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
DOMAIN="benevolence.com.cn"
SERVER_IP="62.234.12.156"
ADMIN_EMAIL="1701684737@qq.com"

DEPLOY_DIR="/www/wwwroot/myblog"
LOG_DIR="/www/wwwroot/myblog/logs"
MEDIA_DIR="/www/wwwroot/myblog/media"

POSTGRES_USER="myblog_user"
POSTGRES_PASSWORD="MyBlog@2024#Secure"
POSTGRES_DB="myblog_db"

SECRET_KEY="Benevolence2024SecretKey#Random\$tring@Least50Chars!Secure"
JWT_SECRET="JwtBenevolence2024#Secret\$Key@SecureToken!"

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
        python3 python3-pip python3-venv \
        postgresql postgresql-contrib \
        redis-server \
        nginx \
        certbot python3-certbot-nginx \
        ufw \
        supervisor
    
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
    log_info "配置Python环境..."
    
    cd "$DEPLOY_DIR/backend"
    
    python3 -m venv .venv
    source .venv/bin/activate
    
    pip install --upgrade pip
    pip install -r requirements/production.txt
    pip install gunicorn
    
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

DATABASE_URL=postgres://${POSTGRES_USER}:${POSTGRES_PASSWORD}@localhost:5432/${POSTGRES_DB}
REDIS_URL=redis://localhost:6379/0

JWT_SECRET=${JWT_SECRET}
SITE_DOMAIN=${DOMAIN}

EMAIL_HOST=smtp.qq.com
EMAIL_PORT=465
EMAIL_USE_SSL=True
EMAIL_HOST_USER=${ADMIN_EMAIL}
EMAIL_HOST_PASSWORD=fdzcigdcyrzucgja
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
    
    python manage.py migrate --noinput
    python manage.py collectstatic --noinput
    
    log_info "创建超级管理员..."
    python manage.py create_superuser --username admin --email '${ADMIN_EMAIL}' --password 'Admin@2024#Secure'
    
    deactivate
    
    log_success "数据库初始化完成"
}

# ========================================
# 步骤10: 构建前端
# ========================================
build_frontend() {
    log_info "构建前端..."
    
    if command -v npm &> /dev/null; then
        log_info "npm已安装"
    else
        log_info "安装Node.js 20..."
        curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
        apt-get install -y nodejs
    fi
    
    cd "$DEPLOY_DIR/web-client"
    rm -rf node_modules package-lock.json
    npm install
    npm run build
    
    log_success "web-client 构建完成"
    
    cd "$DEPLOY_DIR/admin-client"
    rm -rf node_modules package-lock.json
    npm install
    npm run build
    
    log_success "admin-client 构建完成"
}

# ========================================
# 步骤11: 配置Gunicorn服务
# ========================================
configure_gunicorn() {
    log_info "配置Gunicorn服务..."
    
    cat > /etc/systemd/system/myblog.service << EOF
[Unit]
Description=MyBlog Gunicorn Service
After=network.target postgresql.service redis.service

[Service]
User=www-data
Group=www-data
WorkingDirectory=${DEPLOY_DIR}/backend
Environment="PATH=${DEPLOY_DIR}/backend/.venv/bin"
Environment="DJANGO_SETTINGS_MODULE=config.settings.production"
ExecStart=${DEPLOY_DIR}/backend/.venv/bin/gunicorn \\
    --workers 4 \\
    --threads 2 \\
    --bind unix:${DEPLOY_DIR}/gunicorn.sock \\
    --timeout 120 \\
    --access-logfile ${LOG_DIR}/access.log \\
    --error-logfile ${LOG_DIR}/error.log \\
    --log-level info \\
    config.wsgi:application

[Install]
WantedBy=multi-user.target
EOF
    
    chown -R www-data:www-data "$DEPLOY_DIR"
    
    systemctl daemon-reload
    systemctl enable myblog
    systemctl start myblog
    
    log_success "Gunicorn服务配置完成"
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
    
    cat > /etc/nginx/sites-available/myblog << 'NGINX_EOF'
server {
    listen 80;
    server_name benevolence.com.cn www.benevolence.com.cn;
    
    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }
    
    location / {
        return 301 https://$host$request_uri;
    }
}

server {
    listen 443 ssl http2;
    server_name benevolence.com.cn www.benevolence.com.cn;
    
    ssl_certificate /etc/letsencrypt/live/benevolence.com.cn/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/benevolence.com.cn/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 1d;
    
    client_max_body_size 20M;
    
    # Gzip 压缩
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied any;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/json application/xml;
    
    # 前端静态文件
    location / {
        root /www/wwwroot/myblog/web-client/dist;
        try_files $uri $uri/ /index.html;
        expires 1d;
        add_header Cache-Control "public, immutable";
    }
    
    # 管理后台
    location /admin-panel/ {
        alias /www/wwwroot/myblog/admin-client/dist/;
        try_files $uri $uri/ /admin-panel/index.html;
        expires 1d;
        add_header Cache-Control "public, immutable";
    }
    
    # API
    location /api/ {
        proxy_pass http://unix:/www/wwwroot/myblog/gunicorn.sock;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
        proxy_connect_timeout 60s;
    }
    
    # WebSocket
    location /ws/ {
        proxy_pass http://unix:/www/wwwroot/myblog/gunicorn.sock;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 86400;
    }
    
    # Django管理后台
    location /django-admin/ {
        proxy_pass http://unix:/www/wwwroot/myblog/gunicorn.sock;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # 媒体文件
    location /media/ {
        alias /www/wwwroot/myblog/media/;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
    
    # 静态文件
    location /static/ {
        alias /www/wwwroot/myblog/backend/staticfiles/;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
    
    # 安全头
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
}
NGINX_EOF
    
    ln -sf /etc/nginx/sites-available/myblog /etc/nginx/sites-enabled/
    rm -f /etc/nginx/sites-enabled/default
    
    nginx -t
    
    log_success "Nginx配置完成"
}

# ========================================
# 步骤14: 获取SSL证书
# ========================================
obtain_ssl() {
    log_info "获取SSL证书..."
    
    mkdir -p /var/www/certbot
    
    if [ -d "/etc/letsencrypt/live/benevolence.com.cn" ]; then
        log_warning "SSL证书已存在"
    else
        log_info "启动Nginx获取证书..."
        systemctl start nginx
        sleep 3
        
        certbot certonly --webroot -w /var/www/certbot \
            --email "1701684737@qq.com" \
            --agree-tos \
            --no-eff-email \
            -d "benevolence.com.cn" \
            -d "www.benevolence.com.cn"
        
        if [ $? -eq 0 ]; then
            log_success "SSL证书获取成功"
        else
            log_error "SSL证书获取失败，请检查域名解析"
            exit 1
        fi
        
        (crontab -l 2>/dev/null; echo "0 3 * * * certbot renew --quiet --post-hook 'systemctl reload nginx'") | crontab -
    fi
    
    systemctl reload nginx
    
    log_success "SSL证书配置完成"
}

# ========================================
# 步骤15: 配置备份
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
    echo "网站地址: https://benevolence.com.cn"
    echo "管理后台: https://benevolence.com.cn/admin-panel/"
    echo "Django后台: https://benevolence.com.cn/django-admin/"
    echo ""
    echo "管理员账户: admin / Admin@2024#Secure"
    echo "数据库账户: myblog_user / MyBlog@2024#Secure"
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
    configure_nginx
    obtain_ssl
    configure_backup
    show_info
    
    log_success "部署完成！"
}

main "$@"
