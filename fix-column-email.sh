#!/usr/bin/env bash

# ========================================
# 专栏列表和邮件发送问题修复脚本
# ========================================

set -Eeuo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

DEPLOY_DIR="${DEPLOY_DIR:-/www/wwwroot/myblog}"
BACKEND_DIR="${DEPLOY_DIR}/backend"
WEB_DIR="${DEPLOY_DIR}/web-client"

# 修复专栏API路由问题
fix_column_api_routes() {
    log_info "检查专栏API路由配置..."
    
    cd "$BACKEND_DIR"
    
    # 检查URL配置
    if [ -f "config/urls.py" ]; then
        log_info "检查主URL配置..."
        if grep -q "columns/" config/urls.py; then
            log_success "专栏路由已配置"
        else
            log_warn "专栏路由可能未正确配置"
        fi
    fi
    
    # 检查专栏应用URL配置
    if [ -f "apps/columns/urls.py" ]; then
        log_info "检查专栏应用URL配置..."
        cat apps/columns/urls.py
    fi
    
    # 检查视图文件
    if [ -f "apps/columns/views.py" ]; then
        log_info "检查专栏视图文件..."
        # 检查认证类配置
        if grep -q "authentication_classes.*JWTAuthentication" apps/columns/views.py; then
            log_warn "专栏列表视图需要认证，可能应该允许匿名访问"
            # 临时修改为允许匿名访问
            sed -i 's/authentication_classes = \[JWTAuthentication\]/permission_classes = \[AllowAny\]/' apps/columns/views.py
            log_success "已修改专栏列表视图为允许匿名访问"
        fi
    fi
}

# 修复邮件配置问题
fix_email_configuration() {
    log_info "检查邮件配置..."
    
    cd "$BACKEND_DIR"
    
    # 检查环境变量文件
    if [ -f ".env" ]; then
        log_info "检查环境变量配置..."
        
        # 验证现有配置是否完整
        local missing_config=0
        
        if ! grep -q "EMAIL_HOST=" .env; then
            log_error "缺少EMAIL_HOST配置"
            missing_config=1
        fi
        
        if ! grep -q "EMAIL_HOST_USER=" .env; then
            log_error "缺少EMAIL_HOST_USER配置"
            missing_config=1
        fi
        
        if ! grep -q "EMAIL_HOST_PASSWORD=" .env; then
            log_error "缺少EMAIL_HOST_PASSWORD配置"
            missing_config=1
        fi
        
        if [ $missing_config -eq 0 ]; then
            log_success "邮件配置已完整"
            log_info "当前配置："
            grep "EMAIL_" .env
        else
            log_error "邮件配置不完整，请检查.env文件"
        fi
    else
        log_error "环境变量文件不存在: $BACKEND_DIR/.env"
    fi
}

# 重启后端服务
restart_backend() {
    log_info "重启后端服务..."
    
    if command -v systemctl >/dev/null 2>&1; then
        sudo systemctl restart myblog
        sudo systemctl restart myblog-celery
        sudo systemctl restart myblog-celery-beat
        log_success "服务已重启"
    else
        log_warn "systemctl不可用，请手动重启服务"
    fi
}

# 测试修复结果
test_fixes() {
    log_info "测试修复结果..."
    
    cd "$BACKEND_DIR"
    
    # 测试数据库连接
    log_info "测试数据库连接..."
    python manage.py shell -c "from django.db import connection; print('数据库连接: OK')" || log_error "数据库连接失败"
    
    # 测试专栏API
    log_info "测试专栏API..."
    if [ -S "${DEPLOY_DIR}/gunicorn.sock" ]; then
        curl --unix-socket "${DEPLOY_DIR}/gunicorn.sock" \
            -H "Content-Type: application/json" \
            "http://localhost/api/v1/columns/" | head -n 5 || log_warn "专栏API测试失败"
    fi
    
    # 测试邮件配置
    log_info "测试邮件配置..."
    python manage.py shell -c "
from django.core.mail import send_mail
from django.conf import settings
print('EMAIL_HOST:', settings.EMAIL_HOST)
print('EMAIL_HOST_USER:', settings.EMAIL_HOST_USER)
print('配置测试: OK')
" || log_error "邮件配置测试失败"
}

# 主函数
main() {
    log_info "开始修复专栏列表和邮件发送问题..."
    
    # 检查目录
    if [ ! -d "$DEPLOY_DIR" ]; then
        log_error "部署目录不存在: $DEPLOY_DIR"
        exit 1
    fi
    
    if [ ! -d "$BACKEND_DIR" ]; then
        log_error "后端目录不存在: $BACKEND_DIR"
        exit 1
    fi
    
    # 执行修复
    fix_column_api_routes
    fix_email_configuration
    restart_backend
    test_fixes
    
    log_success "修复完成！"
    echo ""
    echo "建议后续操作："
    echo "1. 检查服务状态: systemctl status myblog"
    echo "2. 查看日志: tail -f ${DEPLOY_DIR}/logs/error.log"
    echo "3. 测试前端访问专栏页面"
    echo "4. 测试注册功能的邮件发送"
}

# 显示帮助
show_help() {
    echo "用法: $0 [选项]"
    echo ""
    echo "选项:"
    echo "  -d, --dir DIR    指定部署目录 (默认: /www/wwwroot/myblog)"
    echo "  -h, --help       显示此帮助信息"
    echo ""
    echo "示例:"
    echo "  $0                           # 使用默认目录修复"
    echo "  $0 -d /var/www/myblog       # 指定自定义目录"
}

# 解析参数
while [[ $# -gt 0 ]]; do
    case $1 in
        -d|--dir)
            DEPLOY_DIR="$2"
            BACKEND_DIR="${DEPLOY_DIR}/backend"
            WEB_DIR="${DEPLOY_DIR}/web-client"
            shift 2
            ;;
        -h|--help)
            show_help
            exit 0
            ;;
        *)
            log_error "未知选项: $1"
            show_help
            exit 1
            ;;
    esac
done

main "$@"