#!/bin/bash

# ========================================
# 静心启慧博客系统 - 一键部署脚本
# 服务器: 62.234.12.156
# 域名: benevolence.com.cn, www.benevolence.com.cn
# ========================================

set -e

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 日志函数
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# ========================================
# 配置信息
# ========================================
DOMAIN="benevolence.com.cn"
DOMAIN_WWW="www.benevolence.com.cn"
SERVER_IP="62.234.12.156"
ADMIN_EMAIL="1701684737@qq.com"

# 数据库密码
POSTGRES_USER="myblog_user"
POSTGRES_PASSWORD="MyBlog@2024#Secure"
POSTGRES_DB="myblog_db"

# Django密钥
SECRET_KEY="Benevolence2024SecretKey#Random\$tring@Least50Chars!Secure"
JWT_SECRET="JwtBenevolence2024#Secret\$Key@SecureToken!"

# Grafana密码
GRAFANA_ADMIN_PASSWORD="Grafana@2024#Admin"

# 部署目录
DEPLOY_DIR="/opt/myblog"

# ========================================
# 步骤1: 检查系统环境
# ========================================
check_system() {
    log_info "检查系统环境..."
    
    if [ "$EUID" -ne 0 ]; then
        log_error "请使用root用户或sudo运行此脚本"
        exit 1
    fi
    
    if [ ! -f /etc/os-release ]; then
        log_error "无法检测操作系统版本"
        exit 1
    fi
    
    . /etc/os-release
    
    if [[ "$ID" != "ubuntu" && "$ID" != "debian" ]]; then
        log_warning "此脚本主要针对Ubuntu/Debian系统优化，其他系统可能需要调整"
    fi
    
    log_success "系统检测完成: $PRETTY_NAME"
}

# ========================================
# 步骤2: 安装系统依赖
# ========================================
install_dependencies() {
    log_info "更新系统包管理器..."
    apt-get update
    
    log_info "安装基础依赖..."
    apt-get install -y \
        apt-transport-https \
        ca-certificates \
        curl \
        gnupg \
        lsb-release \
        software-properties-common \
        git \
        certbot \
        python3-certbot-nginx \
        ufw \
        htop \
        vim
    
    log_success "基础依赖安装完成"
}

# ========================================
# 步骤3: 安装Docker
# ========================================
install_docker() {
    log_info "检查Docker安装状态..."
    
    if command -v docker &> /dev/null; then
        log_success "Docker已安装: $(docker --version)"
        return
    fi
    
    log_info "安装Docker..."
    
    # 添加Docker官方GPG密钥
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg
    
    # 添加Docker仓库
    echo \
        "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu \
        $(lsb_release -cs) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null
    
    # 安装Docker
    apt-get update
    apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
    
    # 启动Docker
    systemctl start docker
    systemctl enable docker
    
    # 添加当前用户到docker组（如果非root用户运行）
    if [ "$SUDO_USER" ]; then
        usermod -aG docker $SUDO_USER
    fi
    
    log_success "Docker安装完成: $(docker --version)"
    log_success "Docker Compose安装完成: $(docker compose version)"
}

# ========================================
# 步骤4: 配置防火墙
# ========================================
configure_firewall() {
    log_info "配置防火墙..."
    
    # 重置防火墙规则
    ufw --force reset
    
    # 设置默认策略
    ufw default deny incoming
    ufw default allow outgoing
    
    # 允许SSH
    ufw allow 22/tcp
    
    # 允许HTTP和HTTPS
    ufw allow 80/tcp
    ufw allow 443/tcp
    
    # 允许监控端口（可选，仅限内网访问）
    # ufw allow from 10.0.0.0/8 to any port 9090  # Prometheus
    # ufw allow from 10.0.0.0/8 to any port 3000  # Grafana
    
    # 启用防火墙
    ufw --force enable
    
    log_success "防火墙配置完成"
    ufw status
}

# ========================================
# 步骤5: 克隆代码
# ========================================
clone_code() {
    log_info "克隆代码仓库..."
    
    if [ -d "$DEPLOY_DIR" ]; then
        log_warning "部署目录已存在: $DEPLOY_DIR"
        read -p "是否删除并重新克隆? (y/n): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            rm -rf "$DEPLOY_DIR"
        else
            log_info "使用现有目录，跳过克隆"
            return
        fi
    fi
    
    # 从Gitee克隆代码
    # 请替换为你的Gitee仓库地址
    GITEE_REPO="https://gitee.com/your-username/myblog.git"
    
    log_info "请输入你的Gitee仓库地址 (例如: https://gitee.com/username/myblog.git):"
    read -r GITEE_REPO
    
    git clone "$GITEE_REPO" "$DEPLOY_DIR"
    
    log_success "代码克隆完成: $DEPLOY_DIR"
}

# ========================================
# 步骤6: 配置环境变量
# ========================================
configure_env() {
    log_info "配置环境变量..."
    
    cd "$DEPLOY_DIR"
    
    # 创建.env文件
    cat > .env << EOF
# ========================================
# 生产环境配置 - benevolence.com.cn
# ========================================

# ========== Database Configuration ==========
POSTGRES_HOST=postgres
POSTGRES_PORT=5432
POSTGRES_USER=${POSTGRES_USER}
POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
POSTGRES_DB=${POSTGRES_DB}

# ========== Redis Configuration ==========
REDIS_URL=redis://redis:6379/0

# ========== Django Configuration ==========
SECRET_KEY=${SECRET_KEY}
DJANGO_SETTINGS_MODULE=config.settings.production
DEBUG=False
ALLOWED_HOSTS=${DOMAIN},${DOMAIN_WWW},${SERVER_IP},localhost,127.0.0.1

# ========== Security Settings ==========
SECURE_SSL_REDIRECT=True
SESSION_COOKIE_SECURE=True
CSRF_COOKIE_SECURE=True
SECURE_HSTS_SECONDS=31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS=True
SECURE_HSTS_PRELOAD=True

# ========== JWT Configuration ==========
JWT_SECRET=${JWT_SECRET}
JWT_EXPIRATION=3600

# ========== Site Configuration ==========
SITE_DOMAIN=${DOMAIN}
SITE_NAME=静心启慧

# ========== API Configuration ==========
VITE_API_BASE_URL=https://${DOMAIN}/api
VITE_SITE_DOMAIN=https://${DOMAIN}

# ========== CORS Configuration ==========
CORS_ALLOWED_ORIGINS=https://${DOMAIN},https://${DOMAIN_WWW}

# ========== Email Configuration ==========
EMAIL_HOST=smtp.qq.com
EMAIL_PORT=465
EMAIL_USE_SSL=True
EMAIL_HOST_USER=${ADMIN_EMAIL}
EMAIL_HOST_PASSWORD=fdzcigdcyrzucgja
DEFAULT_FROM_EMAIL=${ADMIN_EMAIL}

# ========== WeChat Mini Program (Optional) ==========
WECHAT_MINIPROGRAM_APPID=
WECHAT_MINIPROGRAM_SECRET=

# ========== Monitoring Configuration ==========
GRAFANA_ADMIN_PASSWORD=${GRAFANA_ADMIN_PASSWORD}

# ========== Celery Configuration ==========
CELERY_BROKER_URL=redis://redis:6379/0
CELERY_RESULT_BACKEND=redis://redis:6379/0

# ========== Admin Configuration ==========
MODERATION_ADMIN_EMAILS=${ADMIN_EMAIL}
EOF
    
    chmod 600 .env
    
    log_success "环境变量配置完成"
}

# ========================================
# 步骤7: 获取SSL证书
# ========================================
obtain_ssl_certificates() {
    log_info "获取SSL证书..."
    
    # 检查证书是否已存在
    if [ -d "/etc/letsencrypt/live/${DOMAIN}" ]; then
        log_warning "SSL证书已存在"
        read -p "是否重新获取? (y/n): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            log_info "跳过SSL证书获取"
            return
        fi
    fi
    
    # 停止可能占用80端口的进程
    docker compose down 2>/dev/null || true
    nginx -s stop 2>/dev/null || true
    
    log_info "使用Certbot获取SSL证书..."
    log_info "请确保域名已正确解析到服务器IP: ${SERVER_IP}"
    
    # 获取证书
    certbot certonly --standalone \
        --email "${ADMIN_EMAIL}" \
        --agree-tos \
        --no-eff-email \
        -d "${DOMAIN}" \
        -d "${DOMAIN_WWW}"
    
    # 设置自动续期
    log_info "配置SSL证书自动续期..."
    (crontab -l 2>/dev/null; echo "0 3 * * * certbot renew --quiet --post-hook 'docker compose -f ${DEPLOY_DIR}/docker-compose.yml restart nginx'") | crontab -
    
    log_success "SSL证书获取完成"
}

# ========================================
# 步骤8: 配置SSL证书目录
# ========================================
configure_ssl_directory() {
    log_info "配置SSL证书目录..."
    
    cd "$DEPLOY_DIR"
    
    # 创建SSL证书挂载目录
    mkdir -p docker/nginx/ssl
    
    # 创建证书软链接脚本
    cat > docker/nginx/ssl/link-certs.sh << 'EOF'
#!/bin/bash
# 将Let's Encrypt证书链接到Docker挂载目录
DOMAIN="benevolence.com.cn"
SSL_DIR="/etc/letsencrypt/live/${DOMAIN}"

if [ -d "$SSL_DIR" ]; then
    ln -sf "${SSL_DIR}/fullchain.pem" /opt/myblog/docker/nginx/ssl/fullchain.pem
    ln -sf "${SSL_DIR}/privkey.pem" /opt/myblog/docker/nginx/ssl/privkey.pem
    echo "SSL证书链接创建成功"
else
    echo "SSL证书目录不存在: $SSL_DIR"
    exit 1
fi
EOF
    
    chmod +x docker/nginx/ssl/link-certs.sh
    
    # 执行链接脚本
    if [ -d "/etc/letsencrypt/live/${DOMAIN}" ]; then
        ln -sf "/etc/letsencrypt/live/${DOMAIN}/fullchain.pem" docker/nginx/ssl/fullchain.pem
        ln -sf "/etc/letsencrypt/live/${DOMAIN}/privkey.pem" docker/nginx/ssl/privkey.pem
    fi
    
    log_success "SSL证书目录配置完成"
}

# ========================================
# 步骤9: 更新Nginx配置
# ========================================
update_nginx_config() {
    log_info "更新Nginx配置..."
    
    cd "$DEPLOY_DIR"
    
    # 修改nginx配置中的证书路径
    sed -i "s|/etc/letsencrypt/live/benevolence.com.cn/fullchain.pem|/etc/nginx/ssl/fullchain.pem|g" docker/nginx/nginx.prod.conf
    sed -i "s|/etc/letsencrypt/live/benevolence.com.cn/privkey.pem|/etc/nginx/ssl/privkey.pem|g" docker/nginx/nginx.prod.conf
    
    # 更新docker-compose.yml中的SSL卷挂载
    if grep -q "/etc/letsencrypt" docker-compose.yml; then
        sed -i "s|./docker/nginx/ssl:/etc/nginx/ssl|./docker/nginx/ssl:/etc/nginx/ssl\n      - /etc/letsencrypt:/etc/letsencrypt:ro|g" docker-compose.yml
    fi
    
    log_success "Nginx配置更新完成"
}

# ========================================
# 步骤10: 构建并启动容器
# ========================================
start_containers() {
    log_info "构建并启动Docker容器..."
    
    cd "$DEPLOY_DIR"
    
    # 拉取基础镜像
    docker compose pull
    
    # 构建镜像
    docker compose build --no-cache
    
    # 启动容器
    docker compose up -d
    
    log_info "等待服务启动..."
    sleep 30
    
    # 检查容器状态
    docker compose ps
    
    log_success "容器启动完成"
}

# ========================================
# 步骤11: 初始化数据库
# ========================================
initialize_database() {
    log_info "初始化数据库..."
    
    cd "$DEPLOY_DIR"
    
    # 等待数据库启动
    sleep 10
    
    # 运行数据库迁移
    docker compose exec backend python manage.py migrate --noinput
    
    # 收集静态文件
    docker compose exec backend python manage.py collectstatic --noinput
    
    # 创建超级管理员
    log_info "创建超级管理员账户..."
    log_info "请输入管理员用户名 (默认: admin):"
    read -r ADMIN_USERNAME
    ADMIN_USERNAME=${ADMIN_USERNAME:-admin}
    
    log_info "请输入管理员邮箱 (默认: ${ADMIN_EMAIL}):"
    read -r ADMIN_EMAIL_INPUT
    ADMIN_EMAIL_INPUT=${ADMIN_EMAIL_INPUT:-$ADMIN_EMAIL}
    
    log_info "请输入管理员密码 (默认: Admin@2024#Secure):"
    read -rs ADMIN_PASSWORD
    ADMIN_PASSWORD=${ADMIN_PASSWORD:-"Admin@2024#Secure"}
    
    docker compose exec backend python manage.py shell << EOF
from django.contrib.auth import get_user_model
User = get_user_model()
if not User.objects.filter(username='${ADMIN_USERNAME}').exists():
    User.objects.create_superuser('${ADMIN_USERNAME}', '${ADMIN_EMAIL_INPUT}', '${ADMIN_PASSWORD}')
    print('超级管理员创建成功')
else:
    print('超级管理员已存在')
EOF
    
    log_success "数据库初始化完成"
}

# ========================================
# 步骤12: 配置自动备份
# ========================================
configure_backup() {
    log_info "配置自动备份..."
    
    # 创建备份目录
    mkdir -p /opt/backups/myblog
    
    # 创建备份脚本
    cat > /opt/backups/myblog/backup.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/opt/backups/myblog"
DATE=$(date +%Y%m%d_%H%M%S)
DEPLOY_DIR="/opt/myblog"

# 备份数据库
docker compose -f ${DEPLOY_DIR}/docker-compose.yml exec -T postgres pg_dumpall -U myblog_user > ${BACKUP_DIR}/db_backup_${DATE}.sql

# 备份媒体文件
tar -czf ${BACKUP_DIR}/media_backup_${DATE}.tar.gz -C ${DEPLOY_DIR} media/

# 删除30天前的备份
find ${BACKUP_DIR} -name "*.sql" -mtime +30 -delete
find ${BACKUP_DIR} -name "*.tar.gz" -mtime +30 -delete

echo "备份完成: ${DATE}"
EOF
    
    chmod +x /opt/backups/myblog/backup.sh
    
    # 添加定时任务（每天凌晨2点备份）
    (crontab -l 2>/dev/null; echo "0 2 * * * /opt/backups/myblog/backup.sh >> /var/log/myblog_backup.log 2>&1") | crontab -
    
    log_success "自动备份配置完成"
}

# ========================================
# 步骤13: 健康检查
# ========================================
health_check() {
    log_info "执行健康检查..."
    
    cd "$DEPLOY_DIR"
    
    # 检查容器状态
    log_info "容器状态:"
    docker compose ps
    
    # 检查API健康
    log_info "API健康检查:"
    curl -f http://localhost/api/v1/health/ || log_warning "API健康检查失败"
    
    # 检查前端
    log_info "前端访问检查:"
    curl -f http://localhost/ || log_warning "前端访问检查失败"
    
    # 检查SSL证书
    log_info "SSL证书检查:"
    if [ -f "/etc/letsencrypt/live/${DOMAIN}/fullchain.pem" ]; then
        openssl x509 -in /etc/letsencrypt/live/${DOMAIN}/fullchain.pem -noout -dates
    else
        log_warning "SSL证书文件不存在"
    fi
    
    log_success "健康检查完成"
}

# ========================================
# 步骤14: 显示部署信息
# ========================================
show_deployment_info() {
    echo ""
    echo "========================================"
    echo "   部署完成 - 静心启慧博客系统"
    echo "========================================"
    echo ""
    echo "网站访问地址:"
    echo "  - https://${DOMAIN}"
    echo "  - https://${DOMAIN_WWW}"
    echo ""
    echo "管理后台:"
    echo "  - https://${DOMAIN}/admin-panel/"
    echo ""
    echo "监控面板:"
    echo "  - Grafana: http://${SERVER_IP}:3000"
    echo "  - Prometheus: http://${SERVER_IP}:9090"
    echo ""
    echo "========================================"
    echo "   账户信息汇总"
    echo "========================================"
    echo ""
    echo "【数据库账户】"
    echo "  用户名: ${POSTGRES_USER}"
    echo "  密码: ${POSTGRES_PASSWORD}"
    echo "  数据库: ${POSTGRES_DB}"
    echo ""
    echo "【Django后台管理员】"
    echo "  用户名: admin"
    echo "  密码: Admin@2024#Secure"
    echo "  (请在首次登录后立即修改密码)"
    echo ""
    echo "【Grafana监控面板】"
    echo "  用户名: admin"
    echo "  密码: ${GRAFANA_ADMIN_PASSWORD}"
    echo ""
    echo "【Django密钥】"
    echo "  SECRET_KEY: ${SECRET_KEY}"
    echo "  JWT_SECRET: ${JWT_SECRET}"
    echo ""
    echo "【邮箱配置】"
    echo "  SMTP服务器: smtp.qq.com"
    echo "  邮箱: ${ADMIN_EMAIL}"
    echo "  授权码: fdzcigdcyrzucgja"
    echo ""
    echo "========================================"
    echo "   常用命令"
    echo "========================================"
    echo ""
    echo "进入项目目录: cd ${DEPLOY_DIR}"
    echo "查看容器状态: docker compose ps"
    echo "查看日志: docker compose logs -f [服务名]"
    echo "重启服务: docker compose restart [服务名]"
    echo "停止服务: docker compose down"
    echo "启动服务: docker compose up -d"
    echo "备份数据库: /opt/backups/myblog/backup.sh"
    echo ""
    echo "========================================"
    echo "   安全提示"
    echo "========================================"
    echo ""
    echo "1. 请妥善保管以上密码信息"
    echo "2. 建议定期更换数据库和管理员密码"
    echo "3. SSL证书已配置自动续期"
    echo "4. 数据库已配置每日自动备份"
    echo "5. 请确保服务器防火墙已正确配置"
    echo ""
}

# ========================================
# 主函数
# ========================================
main() {
    echo ""
    echo "========================================"
    echo "   静心启慧博客系统 - 一键部署脚本"
    echo "========================================"
    echo ""
    echo "服务器IP: ${SERVER_IP}"
    echo "域名: ${DOMAIN}, ${DOMAIN_WWW}"
    echo "部署目录: ${DEPLOY_DIR}"
    echo ""
    read -p "确认开始部署? (y/n): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        log_info "部署已取消"
        exit 0
    fi
    
    # 执行部署步骤
    check_system
    install_dependencies
    install_docker
    configure_firewall
    clone_code
    configure_env
    obtain_ssl_certificates
    configure_ssl_directory
    update_nginx_config
    start_containers
    initialize_database
    configure_backup
    health_check
    show_deployment_info
    
    log_success "部署完成！"
}

# 运行主函数
main "$@"
