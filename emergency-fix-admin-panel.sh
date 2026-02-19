#!/bin/bash

# ========================================
# 紧急修复脚本 - 直接修正Nginx配置
# 解决admin-panel路径映射问题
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
# 检查当前配置问题
# ========================================
check_current_issue() {
    log_info "检查当前配置问题..."
    
    echo "当前Nginx配置中的admin-panel部分："
    echo "=================================="
    nginx -T 2>/dev/null | grep -A 10 "location /admin-panel/" | head -15
    echo "=================================="
    
    log_info "检查错误日志..."
    tail -10 /var/log/nginx/error.log | grep "admin-panel" || echo "暂无相关错误"
}

# ========================================
# 强制修正配置
# ========================================
force_fix_configuration() {
    log_info "强制修正Nginx配置..."
    
    # 备份当前配置
    cp /etc/nginx/sites-available/myblog /etc/nginx/sites-available/myblog.backup.emergency.$(date +%Y%m%d_%H%M%S)
    
    # 直接修改配置文件中的admin-panel部分
    sed -i '/location \/admin-panel\/ {/,/}/c\
    location /admin-panel/ {\
        alias /www/wwwroot/myblog/admin-client/dist/;\
        try_files $uri $uri/ @admin_rewrite;\
        expires 1d;\
        add_header Cache-Control "public, immutable";\
    }\
    \
    location @admin_rewrite {\
        rewrite ^/admin-panel/(.*)$ /admin-panel/index.html last;\
    }' /etc/nginx/sites-available/myblog
    
    log_success "配置已强制修正"
}

# ========================================
# 验证修正结果
# ========================================
verify_fix() {
    log_info "验证修正结果..."
    
    echo "修正后的admin-panel配置："
    echo "========================"
    nginx -T 2>/dev/null | grep -A 10 "location /admin-panel/" | head -15
    echo "========================"
    
    # 测试配置语法
    if nginx -t; then
        log_success "Nginx配置语法正确"
    else
        log_error "Nginx配置语法错误"
        exit 1
    fi
}

# ========================================
# 重启并测试
# ========================================
restart_and_test() {
    log_info "重启Nginx服务..."
    systemctl reload nginx
    
    sleep 3
    
    log_info "测试修复效果..."
    
    # 清理错误日志以便观察新错误
    > /var/log/nginx/error.log
    
    # 测试访问
    if curl -s -f "https://benevolence.com.cn/admin-panel/" > /dev/null; then
        log_success "✅ admin-panel主页访问成功"
    else
        log_error "❌ admin-panel主页访问失败"
        echo "错误详情："
        curl -I "https://benevolence.com.cn/admin-panel/"
    fi
    
    # 测试JS文件
    if curl -s -f "https://benevolence.com.cn/admin-panel/js/index-BvjAYWDa.js" > /dev/null; then
        log_success "✅ JavaScript文件访问成功"
    else
        log_error "❌ JavaScript文件访问失败"
    fi
    
    # 显示最新的错误日志
    log_info "最新错误日志："
    tail -10 /var/log/nginx/error.log
}

# ========================================
# 最终验证
# ========================================
final_verification() {
    echo ""
    echo "========================================"
    echo "   最终验证结果"
    echo "========================================"
    echo ""
    echo "1. admin-panel主页测试："
    curl -I "https://benevolence.com.cn/admin-panel/"
    echo ""
    echo "2. 关键JS文件测试："
    curl -I "https://benevolence.com.cn/admin-panel/js/index-BvjAYWDa.js"
    echo ""
    echo "3. 实时错误日志监控："
    echo "   sudo tail -f /var/log/nginx/error.log"
    echo ""
    echo "4. 如果仍有问题，请检查："
    echo "   - admin-client是否已正确构建"
    echo "   - /www/wwwroot/myblog/admin-client/dist/ 目录是否存在"
    echo "   - 文件权限是否正确"
    echo ""
}

# ========================================
# 主函数
# ========================================
main() {
    echo ""
    echo "========================================"
    echo "   紧急修复 admin-panel 路径问题"
    echo "========================================"
    echo ""
    
    if [ "$EUID" -ne 0 ]; then
        log_error "请使用root用户运行此脚本"
        exit 1
    fi
    
    read -p "确认开始紧急修复? (y/n): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 0
    fi
    
    check_current_issue
    force_fix_configuration
    verify_fix
    restart_and_test
    final_verification
    
    log_success "紧急修复完成！"
}

main "$@"