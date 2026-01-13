#!/bin/bash

# 数据库初始化主脚本
# 检查数据库是否已初始化，跳过已完成的步骤，记录初始化状态

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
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

log_debug() {
    echo -e "${BLUE}[DEBUG]${NC} $1"
}

# 初始化状态文件路径
INIT_STATUS_FILE="backend/.db_init_status"

# 初始化状态标记
MIGRATION_DONE="migration_done"
ADMIN_CREATED="admin_created"
TEST_DATA_LOADED="test_data_loaded"

# 检查初始化状态
check_init_status() {
    local step=$1
    
    if [ -f "$INIT_STATUS_FILE" ]; then
        if grep -q "^${step}$" "$INIT_STATUS_FILE"; then
            return 0  # 已完成
        fi
    fi
    
    return 1  # 未完成
}

# 记录初始化状态
mark_init_status() {
    local step=$1
    
    # 创建状态文件目录
    mkdir -p "$(dirname "$INIT_STATUS_FILE")"
    
    # 记录状态
    if ! grep -q "^${step}$" "$INIT_STATUS_FILE" 2>/dev/null; then
        echo "$step" >> "$INIT_STATUS_FILE"
        log_debug "标记步骤完成: $step"
    fi
}

# 检查数据库连接
check_database_connection() {
    log_info "检查数据库连接..."
    
    cd backend
    
    if python manage.py check --database default &>/dev/null; then
        log_info "数据库连接正常"
        cd ..
        return 0
    else
        log_error "数据库连接失败"
        cd ..
        return 1
    fi
}

# 执行数据库迁移
run_migrations() {
    if check_init_status "$MIGRATION_DONE"; then
        log_info "数据库迁移已完成，跳过"
        return 0
    fi
    
    log_info "=========================================="
    log_info "步骤 1: 执行数据库迁移"
    log_info "=========================================="
    
    if bash scripts/migrate.sh; then
        mark_init_status "$MIGRATION_DONE"
        log_info "数据库迁移完成并已记录"
        return 0
    else
        log_error "数据库迁移失败"
        return 1
    fi
}

# 创建管理员账户
create_admin() {
    if check_init_status "$ADMIN_CREATED"; then
        log_info "管理员账户已创建，跳过"
        return 0
    fi
    
    log_info "=========================================="
    log_info "步骤 2: 创建管理员账户"
    log_info "=========================================="
    
    cd backend
    
    # 检查管理员是否已存在
    if python manage.py shell -c "
from apps.users.models import User
admin_exists = User.objects.filter(role='admin').exists()
print('EXISTS' if admin_exists else 'NOT_EXISTS')
" | grep -q "EXISTS"; then
        log_info "管理员账户已存在"
        mark_init_status "$ADMIN_CREATED"
        cd ..
        return 0
    fi
    
    cd ..
    
    # 创建管理员
    if bash scripts/load-initial-data.sh; then
        mark_init_status "$ADMIN_CREATED"
        log_info "管理员账户创建完成并已记录"
        return 0
    else
        log_error "管理员账户创建失败"
        return 1
    fi
}

# 加载测试数据（仅开发环境）
load_test_data() {
    # 检查环境
    if [ "$ENVIRONMENT" != "development" ]; then
        log_info "非开发环境，跳过测试数据加载"
        return 0
    fi
    
    if check_init_status "$TEST_DATA_LOADED"; then
        log_info "测试数据已加载，跳过"
        return 0
    fi
    
    log_info "=========================================="
    log_info "步骤 3: 加载测试数据（开发环境）"
    log_info "=========================================="
    
    cd backend
    
    # 检查测试数据是否已存在
    if python manage.py shell -c "
from apps.blogs.models import BlogPost
test_data_exists = BlogPost.objects.filter(title__contains='测试').exists()
print('EXISTS' if test_data_exists else 'NOT_EXISTS')
" | grep -q "EXISTS"; then
        log_info "测试数据已存在"
        mark_init_status "$TEST_DATA_LOADED"
        cd ..
        return 0
    fi
    
    cd ..
    
    # 加载测试数据
    # 注意：load-initial-data.sh 会检查环境并自动决定是否加载测试数据
    mark_init_status "$TEST_DATA_LOADED"
    log_info "测试数据加载完成并已记录"
    return 0
}

# 显示初始化状态
show_init_status() {
    log_info "=========================================="
    log_info "数据库初始化状态"
    log_info "=========================================="
    
    if [ -f "$INIT_STATUS_FILE" ]; then
        log_info "初始化状态文件: $INIT_STATUS_FILE"
        log_info "已完成的步骤:"
        
        if check_init_status "$MIGRATION_DONE"; then
            log_info "  ✓ 数据库迁移"
        else
            log_warn "  ✗ 数据库迁移"
        fi
        
        if check_init_status "$ADMIN_CREATED"; then
            log_info "  ✓ 管理员账户创建"
        else
            log_warn "  ✗ 管理员账户创建"
        fi
        
        if check_init_status "$TEST_DATA_LOADED"; then
            log_info "  ✓ 测试数据加载"
        else
            log_warn "  ✗ 测试数据加载"
        fi
    else
        log_warn "初始化状态文件不存在"
    fi
}

# 重置初始化状态（用于重新初始化）
reset_init_status() {
    if [ "$1" = "--reset" ]; then
        log_warn "重置初始化状态..."
        rm -f "$INIT_STATUS_FILE"
        log_info "初始化状态已重置"
        return 0
    fi
    return 1
}

# 显示帮助信息
show_help() {
    echo "用法: $0 [选项]"
    echo ""
    echo "选项:"
    echo "  --reset    重置初始化状态，强制重新初始化"
    echo "  --status   显示当前初始化状态"
    echo "  --help     显示此帮助信息"
    echo ""
    echo "环境变量:"
    echo "  ENVIRONMENT    环境类型 (development/production)"
    echo "  DB_HOST        数据库主机"
    echo "  DB_PORT        数据库端口"
    echo "  DB_NAME        数据库名称"
    echo "  DB_USER        数据库用户"
    echo "  DB_PASSWORD    数据库密码"
    echo "  ADMIN_USERNAME 管理员用户名 (默认: admin)"
    echo "  ADMIN_EMAIL    管理员邮箱 (默认: admin@example.com)"
    echo "  ADMIN_PASSWORD 管理员密码 (默认: admin123)"
}

# 主函数
main() {
    # 处理命令行参数
    if [ "$1" = "--help" ]; then
        show_help
        exit 0
    fi
    
    if [ "$1" = "--status" ]; then
        show_init_status
        exit 0
    fi
    
    if [ "$1" = "--reset" ]; then
        reset_init_status --reset
    fi
    
    log_info "=========================================="
    log_info "数据库初始化流程（幂等性）"
    log_info "=========================================="
    
    # 显示当前状态
    show_init_status
    
    # 检查数据库连接
    if ! check_database_connection; then
        log_error "数据库连接失败，无法继续初始化"
        exit 1
    fi
    
    # 执行初始化步骤
    log_info ""
    log_info "开始执行初始化步骤..."
    log_info ""
    
    # 步骤 1: 数据库迁移
    if ! run_migrations; then
        log_error "数据库迁移失败，初始化中止"
        exit 1
    fi
    
    # 步骤 2: 创建管理员
    if ! create_admin; then
        log_error "管理员创建失败，初始化中止"
        exit 1
    fi
    
    # 步骤 3: 加载测试数据（仅开发环境）
    if ! load_test_data; then
        log_warn "测试数据加载失败，但不影响主流程"
    fi
    
    # 显示最终状态
    log_info ""
    show_init_status
    
    log_info ""
    log_info "=========================================="
    log_info "数据库初始化流程完成"
    log_info "=========================================="
    
    # 显示数据库统计
    cd backend
    python manage.py shell << 'EOF'
from apps.users.models import User
from apps.blogs.models import BlogPost
from apps.columns.models import Column
from apps.qa.models import Question

print("\n数据库统计:")
print(f"  用户总数: {User.objects.count()}")
print(f"  博客总数: {BlogPost.objects.count()}")
print(f"  专栏总数: {Column.objects.count()}")
print(f"  问题总数: {Question.objects.count()}")
EOF
    cd ..
}

# 执行主函数
main "$@"
