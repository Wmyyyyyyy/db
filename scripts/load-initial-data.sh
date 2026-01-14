#!/bin/bash

# 初始数据加载脚本
# 创建管理员账户，加载测试数据（开发环境）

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

# 检查环境
check_environment() {
    log_info "检查当前环境..."
    
    if [ -z "$ENVIRONMENT" ]; then
        log_warn "ENVIRONMENT 环境变量未设置，默认为 development"
        ENVIRONMENT="development"
    fi
    
    log_info "当前环境: $ENVIRONMENT"
}

# 创建管理员账户
create_admin_user() {
    log_info "=========================================="
    log_info "创建管理员账户"
    log_info "=========================================="
    
    cd backend
    
    # 检查管理员是否已存在
    log_info "检查管理员账户是否已存在..."
    
    if python manage.py shell -c "
from apps.users.models import User
admin_exists = User.objects.filter(role='admin').exists()
print('EXISTS' if admin_exists else 'NOT_EXISTS')
" | grep -q "EXISTS"; then
        log_warn "管理员账户已存在，跳过创建"
        cd ..
        return 0
    fi
    
    log_info "管理员账户不存在，开始创建..."
    
    # 从环境变量获取管理员信息
    ADMIN_USERNAME="${ADMIN_USERNAME:-admin}"
    ADMIN_EMAIL="${ADMIN_EMAIL:-admin@example.com}"
    ADMIN_PASSWORD="${ADMIN_PASSWORD:-admin123}"
    
    log_info "管理员用户名: $ADMIN_USERNAME"
    log_info "管理员邮箱: $ADMIN_EMAIL"
    
    # 创建管理员
    python manage.py shell << EOF
from apps.users.models import User
from apps.users.password_utils import PasswordUtils

# 创建管理员账户
admin = User.objects.create(
    username='$ADMIN_USERNAME',
    email='$ADMIN_EMAIL',
    password_hash=PasswordUtils.hash_password('$ADMIN_PASSWORD'),
    role='admin',
    status='active',
    display_name='系统管理员',
    bio='系统管理员账户'
)

print(f'管理员账户创建成功: {admin.username} (ID: {admin.id})')
EOF
    
    if [ $? -eq 0 ]; then
        log_info "管理员账户创建成功"
        log_info "用户名: $ADMIN_USERNAME"
        log_info "密码: $ADMIN_PASSWORD"
        log_warn "请在生产环境中立即修改默认密码！"
    else
        log_error "管理员账户创建失败"
        cd ..
        exit 1
    fi
    
    cd ..
}

# 初始化系统专栏
init_system_columns() {
    log_info "=========================================="
    log_info "初始化系统专栏"
    log_info "=========================================="
    
    cd backend
    
    # 检查系统专栏是否已存在
    log_info "检查系统专栏是否已存在..."
    
    if python manage.py shell -c "
from apps.columns.models import Column
system_columns_exist = Column.objects.filter(is_system=True).exists()
print('EXISTS' if system_columns_exist else 'NOT_EXISTS')
" | grep -q "EXISTS"; then
        log_warn "系统专栏已存在，跳过创建"
        cd ..
        return 0
    fi
    
    log_info "系统专栏不存在，开始创建..."
    
    # 执行初始化命令
    python manage.py init_system_columns
    
    if [ $? -eq 0 ]; then
        log_info "系统专栏初始化成功"
    else
        log_error "系统专栏初始化失败"
        cd ..
        exit 1
    fi
    
    cd ..
}

# 加载测试数据（仅开发环境）
load_test_data() {
    if [ "$ENVIRONMENT" != "development" ]; then
        log_info "非开发环境，跳过测试数据加载"
        return 0
    fi
    
    log_info "=========================================="
    log_info "加载测试数据（开发环境）"
    log_info "=========================================="
    
    cd backend
    
    # 检查是否已加载测试数据
    log_info "检查测试数据是否已加载..."
    
    if python manage.py shell -c "
from apps.blogs.models import BlogPost
test_data_exists = BlogPost.objects.filter(title__contains='测试').exists()
print('EXISTS' if test_data_exists else 'NOT_EXISTS')
" | grep -q "EXISTS"; then
        log_warn "测试数据已存在，跳过加载"
        cd ..
        return 0
    fi
    
    log_info "开始加载测试数据..."
    
    # 创建测试数据
    python manage.py shell << 'EOF'
from apps.users.models import User
from apps.users.password_utils import PasswordUtils
from apps.blogs.models import BlogPost
from apps.columns.models import Column
from apps.qa.models import Question
from apps.common.models import Tag
from django.utils import timezone

print("创建测试用户...")
# 创建测试用户
test_users = []
for i in range(1, 6):
    user, created = User.objects.get_or_create(
        username=f'testuser{i}',
        defaults={
            'email': f'testuser{i}@example.com',
            'password_hash': PasswordUtils.hash_password('test123'),
            'role': 'user',
            'status': 'active',
            'display_name': f'测试用户{i}',
            'bio': f'这是测试用户{i}的个人简介'
        }
    )
    test_users.append(user)
    if created:
        print(f'  创建用户: {user.username}')

print("\n创建测试标签...")
# 创建测试标签
tags = []
tag_names = ['Python', 'Django', 'Vue', 'JavaScript', '前端开发', '后端开发', '数据库', 'Docker']
for tag_name in tag_names:
    tag, created = Tag.objects.get_or_create(
        name=tag_name,
        defaults={'description': f'{tag_name}相关内容'}
    )
    tags.append(tag)
    if created:
        print(f'  创建标签: {tag.name}')

print("\n创建测试博客...")
# 创建测试博客
for i in range(1, 11):
    blog, created = BlogPost.objects.get_or_create(
        title=f'测试博客文章 {i}',
        defaults={
            'author': test_users[i % len(test_users)],
            'content_markdown': f'# 测试博客 {i}\n\n这是测试博客文章 {i} 的内容。\n\n## 章节1\n\n这是一些测试内容。',
            'content_html': f'<h1>测试博客 {i}</h1><p>这是测试博客文章 {i} 的内容。</p>',
            'summary': f'这是测试博客文章 {i} 的摘要',
            'status': 'published',
            'view_count': i * 10,
            'like_count': i * 2,
            'comment_count': i
        }
    )
    if created:
        # 添加标签
        blog.tags.add(*tags[:3])
        print(f'  创建博客: {blog.title}')

print("\n创建测试专栏...")
# 创建测试专栏
for i in range(1, 4):
    column, created = Column.objects.get_or_create(
        name=f'测试专栏 {i}',
        defaults={
            'creator': test_users[i % len(test_users)],
            'description': f'这是测试专栏 {i} 的描述',
            'status': 'active',
            'subscriber_count': i * 5
        }
    )
    if created:
        print(f'  创建专栏: {column.name}')

print("\n创建测试问答...")
# 创建测试问答
for i in range(1, 6):
    question, created = Question.objects.get_or_create(
        title=f'测试问题 {i}',
        defaults={
            'author': test_users[i % len(test_users)],
            'content': f'这是测试问题 {i} 的详细描述。',
            'status': 'open' if i % 2 == 0 else 'solved',
            'view_count': i * 8,
            'answer_count': i
        }
    )
    if created:
        # 添加标签
        question.tags.add(*tags[3:6])
        print(f'  创建问题: {question.title}')

print("\n测试数据加载完成！")
print(f"  用户数: {User.objects.count()}")
print(f"  博客数: {BlogPost.objects.count()}")
print(f"  专栏数: {Column.objects.count()}")
print(f"  问题数: {Question.objects.count()}")
print(f"  标签数: {Tag.objects.count()}")
EOF
    
    if [ $? -eq 0 ]; then
        log_info "测试数据加载成功"
    else
        log_error "测试数据加载失败"
        cd ..
        exit 1
    fi
    
    cd ..
}

# 显示初始化摘要
show_summary() {
    log_info "=========================================="
    log_info "初始化摘要"
    log_info "=========================================="
    
    cd backend
    
    python manage.py shell << 'EOF'
from apps.users.models import User
from apps.blogs.models import BlogPost
from apps.columns.models import Column
from apps.qa.models import Question
from apps.common.models import Tag

print(f"用户总数: {User.objects.count()}")
print(f"  - 管理员: {User.objects.filter(role='admin').count()}")
print(f"  - 普通用户: {User.objects.filter(role='user').count()}")
print(f"博客总数: {BlogPost.objects.count()}")
print(f"专栏总数: {Column.objects.count()}")
print(f"问题总数: {Question.objects.count()}")
print(f"标签总数: {Tag.objects.count()}")
EOF
    
    cd ..
}

# 主函数
main() {
    log_info "=========================================="
    log_info "开始初始数据加载流程"
    log_info "=========================================="
    
    # 检查环境
    check_environment
    
    # 创建管理员账户
    create_admin_user
    
    # 初始化系统专栏
    init_system_columns
    
    # 加载测试数据（仅开发环境）
    load_test_data
    
    # 显示摘要
    show_summary
    
    log_info "=========================================="
    log_info "初始数据加载流程完成"
    log_info "=========================================="
}

# 执行主函数
main
