#!/usr/bin/env bash

# ========================================
# Rollup 平台兼容性问题修复脚本
# 用于修复已部署环境中出现的 @rollup/rollup-linux-x64-gnu 错误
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
WEB_DIR="${DEPLOY_DIR}/web-client"
ADMIN_DIR="${DEPLOY_DIR}/admin-client"

# 检查必要命令
ensure_command() {
    command -v "$1" >/dev/null 2>&1 || {
        log_error "Missing command: $1"
        exit 1
    }
}

# 修复单个项目的 Rollup 问题
fix_project_rollup() {
    local project_name="$1"
    local project_dir="$2"
    
    log_info "修复 ${project_name} 的 Rollup 兼容性问题..."
    
    cd "$project_dir"
    
    # 1. 检查当前状态
    if [ -d "node_modules" ]; then
        log_info "检查当前安装的 Rollup 模块..."
        if npm ls @rollup/rollup-linux-x64-gnu >/dev/null 2>&1; then
            log_warn "发现 @rollup/rollup-linux-x64-gnu 模块"
        fi
    fi
    
    # 2. 清理缓存和依赖
    log_info "清理缓存和依赖..."
    npm cache clean --force
    rm -rf node_modules package-lock.json dist
    
    # 3. 重新安装依赖（指定 Linux 平台）
    log_info "重新安装依赖..."
    npm install --platform=linux --arch=x64 --verbose
    
    # 4. 验证安装
    log_info "验证安装..."
    if npm ls @rollup/rollup-linux-x64-gnu >/dev/null 2>&1; then
        log_success "${project_name} 的 Rollup 模块安装成功"
    else
        log_warn "${project_name} 中未找到 @rollup/rollup-linux-x64-gnu 模块"
    fi
    
    # 5. 尝试构建
    log_info "尝试构建 ${project_name}..."
    if npm run build; then
        log_success "${project_name} 构建成功"
    else
        log_error "${project_name} 构建失败"
        return 1
    fi
}

# 主修复函数
main() {
    ensure_command npm
    ensure_command node
    
    log_info "开始修复 Rollup 平台兼容性问题..."
    log_info "部署目录: ${DEPLOY_DIR}"
    
    # 检查目录是否存在
    if [ ! -d "$DEPLOY_DIR" ]; then
        log_error "部署目录不存在: ${DEPLOY_DIR}"
        exit 1
    fi
    
    local has_error=0
    
    # 修复 web-client
    if [ -d "$WEB_DIR" ]; then
        if ! fix_project_rollup "web-client" "$WEB_DIR"; then
            has_error=1
        fi
    else
        log_warn "web-client 目录不存在: ${WEB_DIR}"
    fi
    
    # 修复 admin-client
    if [ -d "$ADMIN_DIR" ]; then
        if ! fix_project_rollup "admin-client" "$ADMIN_DIR"; then
            has_error=1
        fi
    else
        log_warn "admin-client 目录不存在: ${ADMIN_DIR}"
    fi
    
    if [ $has_error -eq 0 ]; then
        log_success "Rollup 平台兼容性问题修复完成！"
        echo ""
        echo "建议后续操作："
        echo "1. 重启相关服务: systemctl restart myblog"
        echo "2. 检查服务状态: systemctl status myblog"
        echo "3. 查看日志: tail -f ${DEPLOY_DIR}/logs/error.log"
    else
        log_error "修复过程中出现错误，请检查日志"
        exit 1
    fi
}

# 显示帮助信息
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
    echo "  DEPLOY_DIR=/var/www/myblog $0  # 通过环境变量指定目录"
}

# 解析命令行参数
while [[ $# -gt 0 ]]; do
    case $1 in
        -d|--dir)
            DEPLOY_DIR="$2"
            WEB_DIR="${DEPLOY_DIR}/web-client"
            ADMIN_DIR="${DEPLOY_DIR}/admin-client"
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