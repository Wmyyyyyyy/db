#!/bin/bash

# ========================================
# 推送更新到Git的脚本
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

# 检查Git状态
check_git_status() {
    log_info "检查Git状态..."

    if [ ! -d ".git" ]; then
        log_error "当前目录不是Git仓库"
        exit 1
    fi

    git status
}

# 提交更改
commit_changes() {
    log_info "提交更改..."

    local commit_msg="更新Nginx配置和部署脚本"

    git add nginx/myblog.conf deploy-ubuntu.sh
    git add web-client/src/views/auth/Register.css
    git add backend/config/settings/base.py
    git add backend/config/settings/development.py

    if git commit -m "$commit_msg"; then
        log_success "提交成功"
    else
        log_warning "没有需要提交的更改"
    fi
}

# 推送远程仓库
push_to_remote() {
    log_info "推送到远程仓库..."

    git push origin master

    if [ $? -eq 0 ]; then
        log_success "推送成功"
    else
        log_error "推送失败"
        exit 1
    fi
}

# 主函数
main() {
    echo ""
    echo "========================================"
    echo "   推送更新到Git"
    echo "========================================"
    echo ""

    check_git_status
    commit_changes
    push_to_remote

    log_success "更新已成功推送到Git仓库！"
}

main "$@"
