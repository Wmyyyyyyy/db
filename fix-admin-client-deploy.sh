#!/bin/bash

# ========================================
# 修复 admin-client 部署问题的脚本
# 解决 MIME type 错误和静态资源访问问题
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

DEPLOY_DIR="/www/wwwroot/myblog"

# ========================================
# 步骤1: 备份原配置
# ========================================
backup_config() {
    log_info "备份原Nginx配置..."
    
    if [ -f "/etc/nginx/sites-available/myblog" ]; then
        cp /etc/nginx/sites-available/myblog /etc/nginx/sites-available/myblog.backup.$(date +%Y%m%d_%H%M%S)
        log_success "配置已备份"
    else
        log_warning "未找到现有配置文件"
    fi
}

# ========================================
# 步骤2: 更新Nginx配置
# ========================================
update_nginx_config() {
    log_info "更新Nginx配置..."
    
    # 复制新的配置文件
    cp "$DEPLOY_DIR/nginx/myblog.conf" /etc/nginx/sites-available/myblog
    
    # 创建软链接（如果不存在）
    if [ ! -L "/etc/nginx/sites-enabled/myblog" ]; then
        ln -sf /etc/nginx/sites-available/myblog /etc/nginx/sites-enabled/
    fi
    
    # 删除默认配置
    rm -f /etc/nginx/sites-enabled/default
    
    log_success "Nginx配置更新完成"
}

# ========================================
# 步骤3: 测试配置
# ========================================
test_config() {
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
    log_info "重启相关服务..."
    
    # 重启Nginx
    systemctl reload nginx
    log_success "Nginx重启完成"
    
    # 检查服务状态
    if systemctl is-active --quiet nginx; then
        log_success "Nginx服务运行正常"
    else
        log_error "Nginx服务启动失败"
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
    
    # 检查admin-panel路径是否可访问
    if curl -s -f "https://benevolence.com.cn/admin-panel/" > /dev/null; then
        log_success "admin-panel访问正常"
    else
        log_warning "admin-panel访问可能仍有问题，请手动检查"
    fi
    
    # 检查关键JS文件
    if curl -s -f "https://benevolence.com.cn/admin-panel/js/index-BvjAYWDa.js" > /dev/null; then
        log_success "JavaScript模块文件访问正常"
    else
        log_warning "JavaScript模块文件访问可能有问题"
    fi
}

# ========================================
# 步骤6: 显示验证命令
# ========================================
show_verification_commands() {
    echo ""
    echo "========================================"
    echo "   验证命令"
    echo "========================================"
    echo ""
    echo "1. 检查Nginx错误日志:"
    echo "   sudo tail -f /var/log/nginx/error.log"
    echo ""
    echo "2. 测试admin-panel访问:"
    echo "   curl -I https://benevolence.com.cn/admin-panel/"
    echo ""
    echo "3. 检查JavaScript文件MIME类型:"
    echo "   curl -I https://benevolence.com.cn/admin-panel/js/index-BvjAYWDa.js"
    echo ""
    echo "4. 浏览器开发者工具检查:"
    echo "   - 打开 https://benevolence.com.cn/admin-panel/"
    echo "   - 查看Network标签页中JS文件的Content-Type"
    echo "   - 应该显示 application/javascript"
    echo ""
}

# ========================================
# 主函数
# ========================================
main() {
    echo ""
    echo "========================================"
    echo "   修复 admin-client 部署问题"
    echo "========================================"
    echo ""
    
    if [ "$EUID" -ne 0 ]; then
        log_error "请使用root用户或sudo运行此脚本"
        exit 1
    fi
    
    read -p "确认开始修复? (y/n): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 0
    fi
    
    backup_config
    update_nginx_config
    test_config
    restart_services
    verify_fix
    show_verification_commands
    
    log_success "修复完成！"
}

main "$@"