#!/bin/bash

# ========================================
# 全面Nginx配置修复脚本
# 同时修复web-client和admin-client的路径映射问题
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
# 检查当前状态
# ========================================
check_current_status() {
    log_info "检查当前部署状态..."
    
    echo "=== web-client 文件检查 ==="
    if [ -d "/www/wwwroot/myblog/web-client/dist/js" ]; then
        echo "✅ web-client JS目录存在"
        ls -la /www/wwwroot/myblog/web-client/dist/js/ | head -5
    else
        echo "❌ web-client JS目录不存在"
    fi
    
    echo ""
    echo "=== admin-client 文件检查 ==="
    if [ -d "/www/wwwroot/myblog/admin-client/dist/js" ]; then
        echo "✅ admin-client JS目录存在"
        ls -la /www/wwwroot/myblog/admin-client/dist/js/ | head -5
    else
        echo "❌ admin-client JS目录不存在"
    fi
    
    echo ""
    echo "=== 当前Nginx配置 ==="
    nginx -T 2>/dev/null | grep -E "(location / {|location /admin-panel/)" | head -10
}

# ========================================
# 备份当前配置
# ========================================
backup_configuration() {
    log_info "备份当前Nginx配置..."
    
    local backup_file="/etc/nginx/sites-available/myblog.backup.complete.$(date +%Y%m%d_%H%M%S)"
    cp /etc/nginx/sites-available/myblog "$backup_file"
    log_success "配置已备份到: $backup_file"
}

# ========================================
# 应用完整修复配置
# ========================================
apply_complete_fix() {
    log_info "应用完整修复配置..."
    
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

    # 修复后的 web-client 配置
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
        alias /www/wwwroot/myblog/admin-client/dist/;
        try_files $uri $uri/ @admin_rewrite;
        expires 1d;
        add_header Cache-Control "public, immutable";
    }

    location @admin_rewrite {
        rewrite ^/admin-panel/(.*)$ /admin-panel/index.html last;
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

    log_success "完整修复配置已应用"
}

# ========================================
# 测试配置语法
# ========================================
test_configuration() {
    log_info "测试Nginx配置语法..."
    
    if nginx -t; then
        log_success "Nginx配置语法正确"
    else
        log_error "Nginx配置语法错误"
        nginx -t
        exit 1
    fi
}

# ========================================
# 重启服务
# ========================================
restart_services() {
    log_info "重启Nginx服务..."
    systemctl reload nginx
    
    if systemctl is-active --quiet nginx; then
        log_success "Nginx服务重启成功"
    else
        log_error "Nginx服务重启失败"
        systemctl status nginx
        exit 1
    fi
}

# ========================================
# 验证修复结果
# ========================================
verify_fixes() {
    log_info "验证修复结果..."
    
    # 清理错误日志
    > /var/log/nginx/error.log
    
    sleep 3
    
    echo "=== web-client 测试 ==="
    if curl -s -f "https://benevolence.com.cn/js/index-C0SAA4ly.js" > /dev/null; then
        log_success "✅ web-client JS文件访问正常"
    else
        log_error "❌ web-client JS文件访问失败"
        curl -I "https://benevolence.com.cn/js/index-C0SAA4ly.js"
    fi
    
    echo ""
    echo "=== admin-client 测试 ==="
    if curl -s -f "https://benevolence.com.cn/admin-panel/js/index-BvjAYWDa.js" > /dev/null; then
        log_success "✅ admin-client JS文件访问正常"
    else
        log_error "❌ admin-client JS文件访问失败"
        curl -I "https://benevolence.com.cn/admin-panel/js/index-BvjAYWDa.js"
    fi
    
    echo ""
    echo "=== 主页访问测试 ==="
    if curl -s -f "https://benevolence.com.cn/" > /dev/null; then
        log_success "✅ web-client 主页访问正常"
    else
        log_error "❌ web-client 主页访问失败"
    fi
    
    if curl -s -f "https://benevolence.com.cn/admin-panel/" > /dev/null; then
        log_success "✅ admin-client 主页访问正常"
    else
        log_error "❌ admin-client 主页访问失败"
    fi
}

# ========================================
# 显示最终状态
# ========================================
show_final_status() {
    echo ""
    echo "========================================"
    echo "   部署修复完成状态报告"
    echo "========================================"
    echo ""
    echo "1. web-client 访问测试："
    curl -I "https://benevolence.com.cn/"
    echo ""
    echo "2. admin-client 访问测试："
    curl -I "https://benevolence.com.cn/admin-panel/"
    echo ""
    echo "3. 关键资源文件测试："
    echo "   - web-client JS: https://benevolence.com.cn/js/index-C0SAA4ly.js"
    echo "   - admin-client JS: https://benevolence.com.cn/admin-panel/js/index-BvjAYWDa.js"
    echo ""
    echo "4. 实时监控命令："
    echo "   sudo tail -f /var/log/nginx/error.log"
    echo ""
    echo "5. 如果仍有问题，请检查："
    echo "   - 构建文件是否完整存在"
    echo "   - 文件权限设置是否正确"
    echo "   - SSL证书是否有效"
    echo ""
}

# ========================================
# 主函数
# ========================================
main() {
    echo ""
    echo "========================================"
    echo "   全面Nginx部署修复脚本"
    echo "   同时修复 web-client 和 admin-client"
    echo "========================================"
    echo ""
    
    if [ "$EUID" -ne 0 ]; then
        log_error "请使用root用户运行此脚本"
        exit 1
    fi
    
    read -p "确认开始全面修复? (y/n): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 0
    fi
    
    check_current_status
    backup_configuration
    apply_complete_fix
    test_configuration
    restart_services
    verify_fixes
    show_final_status
    
    log_success "✅ 全面修复完成！"
}

main "$@"