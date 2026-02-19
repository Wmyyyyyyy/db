#!/bin/bash

# ========================================
# 生产环境 admin-client 部署修复脚本
# 解决 MIME type 错误和路径配置问题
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
# 步骤1: 备份当前配置
# ========================================
backup_current_config() {
    log_info "备份当前Nginx配置..."
    
    if [ -f "/etc/nginx/sites-available/myblog" ]; then
        cp /etc/nginx/sites-available/myblog /etc/nginx/sites-available/myblog.backup.$(date +%Y%m%d_%H%M%S)
        log_success "当前配置已备份"
    else
        log_warning "未找到现有配置文件"
    fi
}

# ========================================
# 步骤2: 应用修复后的配置
# ========================================
apply_fixed_config() {
    log_info "应用修复后的Nginx配置..."
    
    # 直接写入修复后的配置
    cat > /etc/nginx/sites-available/myblog << 'EOF'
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

    # 确保正确的MIME类型
    include mime.types;
    default_type application/octet-stream;

    # 明确设置JavaScript MIME类型
    location ~* \.js$ {
        add_header Content-Type application/javascript;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # 静态资源优化
    location ~* \.(css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        add_header Vary Accept-Encoding;
    }

    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied any;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/json application/xml;

    location / {
        root /www/wwwroot/myblog/web-client/dist;
        try_files $uri $uri/ /index.html;
        expires 1d;
        add_header Cache-Control "public, immutable";
    }

    location /health/ {
        proxy_pass http://unix:/www/wwwroot/myblog/gunicorn.sock;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # 修复后的 admin-panel 配置
    location /admin-panel/ {
        root /www/wwwroot/myblog/admin-client/dist;
        try_files $uri $uri/ /admin-panel/index.html;
        expires 1d;
        add_header Cache-Control "public, immutable";
    }

    location /api/ {
        proxy_pass http://unix:/www/wwwroot/myblog/gunicorn.sock;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
        proxy_connect_timeout 60s;
    }

    location /ws/ {
        proxy_pass http://unix:/www/wwwroot/myblog/gunicorn.sock;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 86400;
    }

    location /django-admin/ {
        proxy_pass http://unix:/www/wwwroot/myblog/gunicorn.sock;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /media/ {
        alias /www/wwwroot/myblog/media/;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    location /static/ {
        alias /www/wwwroot/myblog/backend/staticfiles/;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
}
EOF

    log_success "修复配置已写入"
}

# ========================================
# 步骤3: 测试配置
# ========================================
test_configuration() {
    log_info "测试Nginx配置..."
    
    if nginx -t; then
        log_success "Nginx配置测试通过"
    else
        log_error "Nginx配置测试失败"
        exit 1
    fi
}

# ========================================
# 步骤4: 重启服务
# ========================================
restart_services() {
    log_info "重启Nginx服务..."
    
    systemctl reload nginx
    
    # 检查服务状态
    if systemctl is-active --quiet nginx; then
        log_success "Nginx服务重启成功"
    else
        log_error "Nginx服务重启失败"
        systemctl status nginx
        exit 1
    fi
}

# ========================================
# 步骤5: 验证修复
# ========================================
verify_fix() {
    log_info "验证修复效果..."
    
    # 等待服务启动
    sleep 3
    
    # 检查admin-panel主页面
    if curl -s -f "https://benevolence.com.cn/admin-panel/" > /dev/null; then
        log_success "✅ admin-panel主页访问正常"
    else
        log_error "❌ admin-panel主页访问失败"
    fi
    
    # 检查关键JS文件
    if curl -s -f "https://benevolence.com.cn/admin-panel/js/index-BvjAYWDa.js" > /dev/null; then
        log_success "✅ JavaScript模块文件访问正常"
    else
        log_error "❌ JavaScript模块文件访问失败"
    fi
}

# ========================================
# 步骤6: 显示验证命令
# ========================================
show_verification_commands() {
    echo ""
    echo "========================================"
    echo "   验证和监控命令"
    echo "========================================"
    echo ""
    echo "1. 实时查看Nginx错误日志:"
    echo "   sudo tail -f /var/log/nginx/error.log"
    echo ""
    echo "2. 测试admin-panel访问:"
    echo "   curl -I https://benevolence.com.cn/admin-panel/"
    echo ""
    echo "3. 测试JavaScript文件MIME类型:"
    echo "   curl -I https://benevolence.com.cn/admin-panel/js/index-BvjAYWDa.js"
    echo ""
    echo "4. 浏览器访问验证:"
    echo "   打开 https://benevolence.com.cn/admin-panel/"
    echo "   检查开发者工具Network标签页中JS文件的Content-Type"
    echo ""
}

# ========================================
# 主函数
# ========================================
main() {
    echo ""
    echo "========================================"
    echo "   生产环境 admin-client 部署修复"
    echo "========================================"
    echo ""
    
    if [ "$EUID" -ne 0 ]; then
        log_error "请使用root用户运行此脚本"
        exit 1
    fi
    
    read -p "确认开始修复生产环境? (y/n): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 0
    fi
    
    backup_current_config
    apply_fixed_config
    test_configuration
    restart_services
    verify_fix
    show_verification_commands
    
    log_success "✅ 生产环境修复完成！"
}

main "$@"