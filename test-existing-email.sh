#!/usr/bin/env bash

# ========================================
# 使用现有配置测试邮件功能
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

# 使用现有配置测试邮件
test_existing_email_config() {
    log_info "使用现有配置测试邮件功能..."
    
    cd "$BACKEND_DIR"
    
    # 检查环境变量文件
    if [ ! -f ".env" ]; then
        log_error "环境变量文件不存在: $BACKEND_DIR/.env"
        return 1
    fi
    
    # 显示当前邮件配置
    log_info "当前邮件配置："
    grep "EMAIL_" .env || true
    
    # 在Django环境中测试邮件
    log_info "执行邮件测试..."
    
    # 创建临时测试脚本
    cat > test_email_temp.py << 'EOF'
import os
import django
import sys

# 设置Django环境
sys.path.append('/www/wwwroot/myblog/backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.production')
django.setup()

from django.core.mail import send_mail
from django.conf import settings

def test_email():
    print("=== 邮件配置测试 ===")
    print(f"EMAIL_HOST: {settings.EMAIL_HOST}")
    print(f"EMAIL_HOST_USER: {settings.EMAIL_HOST_USER}")
    print(f"DEFAULT_FROM_EMAIL: {settings.DEFAULT_FROM_EMAIL}")
    print()
    
    try:
        result = send_mail(
            subject='生产环境邮件测试',
            message='这是一封使用现有配置发送的测试邮件。',
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[settings.EMAIL_HOST_USER],
            fail_silently=False
        )
        if result == 1:
            print("✅ 邮件发送成功")
            return True
        else:
            print(f"❌ 邮件发送异常，返回值: {result}")
            return False
    except Exception as e:
        print(f"❌ 邮件发送失败: {str(e)}")
        return False

if __name__ == '__main__':
    success = test_email()
    sys.exit(0 if success else 1)
EOF
    
    # 执行测试
    if python test_email_temp.py; then
        log_success "邮件功能测试通过！"
        rm -f test_email_temp.py
        return 0
    else
        log_error "邮件功能测试失败"
        rm -f test_email_temp.py
        return 1
    fi
}

# 测试验证码功能
test_verification_code() {
    log_info "测试验证码邮件功能..."
    
    cd "$BACKEND_DIR"
    
    # 创建验证码测试脚本
    cat > test_verification_temp.py << 'EOF'
import os
import django
import sys

# 设置Django环境
sys.path.append('/www/wwwroot/myblog/backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.production')
django.setup()

def test_verification():
    try:
        from apps.common.email_utils import send_verification_code_email
        from django.conf import settings
        
        print("=== 验证码邮件测试 ===")
        print(f"测试邮箱: {settings.EMAIL_HOST_USER}")
        print()
        
        success = send_verification_code_email(
            email=settings.EMAIL_HOST_USER,
            purpose='register'
        )
        
        if success:
            print("✅ 验证码邮件发送成功")
            return True
        else:
            print("❌ 验证码邮件发送失败")
            return False
    except Exception as e:
        print(f"❌ 验证码测试异常: {str(e)}")
        return False

if __name__ == '__main__':
    success = test_verification()
    sys.exit(0 if success else 1)
EOF
    
    # 执行测试
    if python test_verification_temp.py; then
        log_success "验证码功能测试通过！"
        rm -f test_verification_temp.py
        return 0
    else
        log_error "验证码功能测试失败"
        rm -f test_verification_temp.py
        return 1
    fi
}

# 主函数
main() {
    log_info "开始使用现有配置测试邮件功能..."
    
    # 检查目录
    if [ ! -d "$DEPLOY_DIR" ]; then
        log_error "部署目录不存在: $DEPLOY_DIR"
        exit 1
    fi
    
    if [ ! -d "$BACKEND_DIR" ]; then
        log_error "后端目录不存在: $BACKEND_DIR"
        exit 1
    fi
    
    # 执行测试
    local email_success=0
    local verification_success=0
    
    if test_existing_email_config; then
        email_success=1
    fi
    
    if test_verification_code; then
        verification_success=1
    fi
    
    # 输出结果
    echo ""
    echo "=== 测试结果 ==="
    if [ $email_success -eq 1 ] && [ $verification_success -eq 1 ]; then
        log_success "🎉 所有邮件功能测试通过！"
        echo "现有配置可以正常使用。"
    elif [ $email_success -eq 1 ]; then
        log_warn "基础邮件功能正常，但验证码功能有问题。"
    else
        log_error "❌ 邮件功能存在问题，请检查配置。"
        exit 1
    fi
}

# 显示帮助
show_help() {
    echo "用法: $0 [选项]"
    echo ""
    echo "选项:"
    echo "  -d, --dir DIR    指定部署目录 (默认: /www/wwwroot/myblog)"
    echo "  -h, --help       显示此帮助信息"
    echo ""
    echo "说明:"
    echo "  此脚本使用你现有的 .env 配置文件测试邮件功能"
    echo "  不会修改任何现有配置"
}

# 解析参数
while [[ $# -gt 0 ]]; do
    case $1 in
        -d|--dir)
            DEPLOY_DIR="$2"
            BACKEND_DIR="${DEPLOY_DIR}/backend"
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