#!/bin/bash

# ========================================
# 服务器端Nginx配置检查脚本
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

# 检查Nginx配置
check_nginx_config() {
    log_info "检查Nginx配置..."

    # 检查配置文件
    if [ ! -f "/www/wwwroot/myblog/nginx/myblog.conf" ]; then
        log_error "Nginx配置文件不存在: /www/wwwroot/myblog/nginx/myblog.conf"
        return 1
    fi

    # 检查启用的配置
    if [ ! -L "/etc/nginx/sites-enabled/myblog" ]; then
        log_error "Nginx配置未启用: /etc/nginx/sites-enabled/myblog"
        return 1
    fi

    # 检查配置语法
    if nginx -t >/dev/null 2>&1; then
        log_success "Nginx配置语法正确"
    else
        log_error "Nginx配置语法错误"
        nginx -t
        return 1
    fi

    # 检查API代理配置
    if grep -A 5 "location /api/" "/www/wwwroot/myblog/nginx/myblog.conf" >/dev/null; then
        log_success "API代理配置存在"
    else
        log_error "API代理配置缺失"
        return 1
    fi
}

# 检查Django服务状态
check_django_service() {
    log_info "检查Django服务状态..."

    if systemctl status myblog >/dev/null 2>&1; then
        log_success "Django服务正在运行"
    else
        log_error "Django服务未运行"
        return 1
    fi
}

# 检查Gunicorn套接字
check_gunicorn_socket() {
    log_info "检查Gunicorn套接字..."

    if [ -S "/www/wwwroot/myblog/gunicorn.sock" ]; then
        log_success "Gunicorn套接字存在"
    else
        log_error "Gunicorn套接字不存在"
        return 1
    fi
}

# 测试API响应
test_api_response() {
    log_info "测试API响应..."

    local response=$(curl -s -w "%{http_code}" "http://unix:/www/wwwroot/myblog/gunicorn.sock/api/v1/blogs/")
    local status_code=${response: -3}
    local content=${response:0:-3}

    if [ $status_code -eq 200 ]; then
        log_success "API响应成功: HTTP $status_code"
        log_info "响应内容: $content"
    elif [ $status_code -eq 301 ] || [ $status_code -eq 302 ]; then
        log_warning "API返回重定向: HTTP $status_code"
        log_info "响应内容: $content"
    else
        log_error "API响应失败: HTTP $status_code"
        log_info "响应内容: $content"
    fi
}

# 检查服务器状态
check_server_status() {
    log_info "检查服务器状态..."

    local cpu_load=$(uptime | awk -F'load average:' '{print $2}')
    local mem_usage=$(free -h | awk '/^Mem:/ {print $3 "/" $2}')
    local disk_usage=$(df -h / | awk 'NR==2 {print $3 "/" $2 " (" $5 ")"}')

    log_info "CPU负载: $cpu_load"
    log_info "内存使用: $mem_usage"
    log_info "磁盘使用: $disk_usage"
}

# 显示配置内容
show_config_content() {
    log_info "显示Nginx配置内容..."
    cat "/www/wwwroot/myblog/nginx/myblog.conf"
}

# 主函数
main() {
    echo ""
    echo "========================================"
    echo "   服务器端Nginx配置检查"
    echo "========================================"
    echo ""

    check_nginx_config
    check_django_service
    check_gunicorn_socket
    test_api_response
    check_server_status
    show_config_content

    log_success "所有检查完成！"
}

main "$@"
