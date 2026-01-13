#!/bin/bash

# 数据库迁移脚本
# 等待数据库就绪，执行Django迁移，验证迁移成功

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 日志函数
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查环境变量
check_env_vars() {
    log_info "检查环境变量..."
    
    if [ -z "$DB_HOST" ]; then
        log_error "DB_HOST 环境变量未设置"
        exit 1
    fi
    
    if [ -z "$DB_PORT" ]; then
        log_error "DB_PORT 环境变量未设置"
        exit 1
    fi
    
    if [ -z "$DB_NAME" ]; then
        log_error "DB_NAME 环境变量未设置"
        exit 1
    fi
    
    log_info "环境变量检查完成"
}

# 等待数据库就绪
wait_for_db() {
    log_info "等待数据库就绪..."
    
    local max_attempts=30
    local attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        log_info "尝试连接数据库 (${attempt}/${max_attempts})..."
        
        # 使用 pg_isready 检查 PostgreSQL 是否就绪
        if command -v pg_isready &> /dev/null; then
            if pg_isready -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" &> /dev/null; then
                log_info "数据库已就绪"
                return 0
            fi
        else
            # 如果没有 pg_isready，使用 Python 检查
            if python -c "
import psycopg2
import sys
try:
    conn = psycopg2.connect(
        host='$DB_HOST',
        port='$DB_PORT',
        user='$DB_USER',
        password='$DB_PASSWORD',
        database='$DB_NAME',
        connect_timeout=3
    )
    conn.close()
    sys.exit(0)
except Exception as e:
    sys.exit(1)
" 2>/dev/null; then
                log_info "数据库已就绪"
                return 0
            fi
        fi
        
        log_warn "数据库未就绪，等待 2 秒后重试..."
        sleep 2
        attempt=$((attempt + 1))
    done
    
    log_error "等待数据库超时"
    exit 1
}

# 执行数据库迁移
run_migrations() {
    log_info "开始执行数据库迁移..."
    
    cd backend
    
    # 检查是否有待迁移的内容
    log_info "检查待迁移内容..."
    if python manage.py showmigrations --plan | grep -q "\[ \]"; then
        log_info "发现待迁移内容，开始迁移..."
        
        # 执行迁移
        if python manage.py migrate --noinput; then
            log_info "数据库迁移成功"
        else
            log_error "数据库迁移失败"
            exit 1
        fi
    else
        log_info "没有待迁移内容，跳过迁移"
    fi
    
    cd ..
}

# 验证迁移成功
verify_migrations() {
    log_info "验证迁移状态..."
    
    cd backend
    
    # 检查是否还有未应用的迁移
    if python manage.py showmigrations --plan | grep -q "\[ \]"; then
        log_error "仍有未应用的迁移"
        python manage.py showmigrations
        exit 1
    fi
    
    log_info "所有迁移已成功应用"
    
    # 显示迁移状态
    log_info "当前迁移状态："
    python manage.py showmigrations
    
    cd ..
}

# 主函数
main() {
    log_info "=========================================="
    log_info "开始数据库迁移流程"
    log_info "=========================================="
    
    # 检查环境变量
    check_env_vars
    
    # 等待数据库就绪
    wait_for_db
    
    # 执行迁移
    run_migrations
    
    # 验证迁移
    verify_migrations
    
    log_info "=========================================="
    log_info "数据库迁移流程完成"
    log_info "=========================================="
}

# 执行主函数
main
