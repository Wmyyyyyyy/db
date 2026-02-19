#!/bin/bash

# ========================================
# 修复构建配置脚本
# 重新构建web-client和admin-client以匹配Nginx路径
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

PROJECT_DIR="/www/wwwroot/myblog"

# ========================================
# 备份当前构建文件
# ========================================
backup_current_builds() {
    log_info "备份当前构建文件..."
    
    local timestamp=$(date +%Y%m%d_%H%M%S)
    
    if [ -d "$PROJECT_DIR/web-client/dist" ]; then
        mv "$PROJECT_DIR/web-client/dist" "$PROJECT_DIR/web-client/dist.backup.$timestamp"
        log_success "web-client构建已备份"
    fi
    
    if [ -d "$PROJECT_DIR/admin-client/dist" ]; then
        mv "$PROJECT_DIR/admin-client/dist" "$PROJECT_DIR/admin-client/dist.backup.$timestamp"
        log_success "admin-client构建已备份"
    fi
}

# ========================================
# 检查并修正web-client配置
# ========================================
fix_web_client_config() {
    log_info "检查web-client配置..."
    
    cd "$PROJECT_DIR/web-client"
    
    # 检查vite.config.js中的base配置
    if grep -q "base:" vite.config.js; then
        # 如果存在base配置，确保是正确的
        sed -i 's|base:.*|base: "/",|' vite.config.js
        log_success "web-client base路径已修正为 /"
    else
        # 如果不存在base配置，添加它
        sed -i '/export default defineConfig({/a\  base: "/",' vite.config.js
        log_success "web-client base路径已添加"
    fi
}

# ========================================
# 检查并修正admin-client配置
# ========================================
fix_admin_client_config() {
    log_info "检查admin-client配置..."
    
    cd "$PROJECT_DIR/admin-client"
    
    # 检查vite.config.js中的base配置
    if grep -q "base:" vite.config.js; then
        # 如果存在base配置，确保是正确的
        sed -i 's|base:.*|base: "/admin-panel/",|' vite.config.js
        log_success "admin-client base路径已修正为 /admin-panel/"
    else
        # 如果不存在base配置，添加它
        sed -i '/export default defineConfig({/a\  base: "/admin-panel/",' vite.config.js
        log_success "admin-client base路径已添加"
    fi
}

# ========================================
# 重新构建客户端
# ========================================
rebuild_clients() {
    log_info "重新构建客户端..."
    
    # 构建web-client
    log_info "构建web-client..."
    cd "$PROJECT_DIR/web-client"
    rm -rf node_modules package-lock.json
    npm install
    npm run build
    log_success "web-client构建完成"
    
    # 构建admin-client
    log_info "构建admin-client..."
    cd "$PROJECT_DIR/admin-client"
    rm -rf node_modules package-lock.json
    npm install
    npm run build
    log_success "admin-client构建完成"
}

# ========================================
# 重启Nginx服务
# ========================================
restart_nginx() {
    log_info "重启Nginx服务..."
    systemctl reload nginx
    
    if systemctl is-active --quiet nginx; then
        log_success "Nginx服务重启成功"
    else
        log_error "Nginx服务重启失败"
        exit 1
    fi
}

# ========================================
# 验证修复结果
# ========================================
verify_fix() {
    log_info "验证修复结果..."
    
    sleep 3
    
    echo "=== 验证web-client资源 ==="
    if curl -s -f "https://benevolence.com.cn/js/index-C0SAA4ly.js" > /dev/null; then
        log_success "✅ web-client JS文件访问正常"
    else
        log_error "❌ web-client JS文件访问失败"
    fi
    
    echo "=== 验证admin-client资源 ==="
    # 注意：这里需要使用构建后实际生成的文件名
    local admin_js_file=$(ls "$PROJECT_DIR/admin-client/dist/js/" | grep "index-" | head -1)
    if [ -n "$admin_js_file" ] && curl -s -f "https://benevolence.com.cn/admin-panel/js/$admin_js_file" > /dev/null; then
        log_success "✅ admin-client JS文件访问正常"
    else
        log_error "❌ admin-client JS文件访问失败"
    fi
    
    echo "=== 验证主页访问 ==="
    if curl -s -f "https://benevolence.com.cn/" > /dev/null; then
        log_success "✅ web-client主页访问正常"
    fi
    
    if curl -s -f "https://benevolence.com.cn/admin-panel/" > /dev/null; then
        log_success "✅ admin-client主页访问正常"
    fi
}

# ========================================
# 显示最终状态
# ========================================
show_final_status() {
    echo ""
    echo "========================================"
    echo "   构建配置修复完成状态"
    echo "========================================"
    echo ""
    echo "1. web-client访问测试："
    curl -I "https://benevolence.com.cn/"
    echo ""
    echo "2. admin-client访问测试："
    curl -I "https://benevolence.com.cn/admin-panel/"
    echo ""
    echo "3. 实际构建文件检查："
    echo "web-client JS文件："
    ls -la "$PROJECT_DIR/web-client/dist/js/" | head -3
    echo ""
    echo "admin-client JS文件："
    ls -la "$PROJECT_DIR/admin-client/dist/js/" | head -3
    echo ""
    echo "4. 如果仍有问题，请检查："
    echo "   - 构建配置是否正确应用"
    echo "   - Nginx配置是否匹配新的路径"
    echo "   - 文件权限是否正确设置"
    echo ""
}

# ========================================
# 主函数
# ========================================
main() {
    echo ""
    echo "========================================"
    echo "   构建配置修复脚本"
    echo "   重新构建以匹配Nginx路径配置"
    echo "========================================"
    echo ""
    
    if [ "$EUID" -ne 0 ]; then
        log_error "请使用root用户运行此脚本"
        exit 1
    fi
    
    read -p "确认开始构建配置修复? (y/n): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 0
    fi
    
    backup_current_builds
    fix_web_client_config
    fix_admin_client_config
    rebuild_clients
    restart_nginx
    verify_fix
    show_final_status
    
    log_success "✅ 构建配置修复完成！"
}

main "$@"