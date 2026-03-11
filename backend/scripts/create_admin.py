"""
创建管理员账户脚本

使用方法（在 Ubuntu 服务器上执行）:
    cd /www/wwwroot/myblog/backend
    source .venv/bin/activate
    python scripts/create_admin.py
"""

import sys

# 检查是否在 Django shell 中执行
if 'django' not in sys.modules:
    print('❌ 请在 Django shell 中执行此脚本')
    print()
    print('使用方法:')
    print('  python manage.py shell < scripts/create_admin.py')
    print()
    sys.exit(1)

from apps.users.models import User
from apps.users.password_utils import PasswordUtils


def create_admin(username, password, email='admin@example.com'):
    """创建管理员账户"""
    
    # 检查用户是否已存在
    if User.objects.filter(username=username).exists():
        print(f'❌ 用户 {username} 已存在')
        user = User.objects.get(username=username)
        if user.role == 'admin':
            print(f'✅ 用户 {username} 已经是管理员')
        else:
            # 提升为管理员
            user.role = 'admin'
            user.save()
            print(f'✅ 已将用户 {username} 提升为管理员')
        return user
    
    # 创建新用户
    try:
        user = User.objects.create(
            username=username,
            email=email,
            password_hash=PasswordUtils.hash_password(password),
            role='admin',
            status='active',
        )
        print(f'✅ 管理员账户创建成功！')
        print(f'   用户名：{username}')
        print(f'   邮箱：{email}')
        print(f'   角色：管理员')
        print(f'   状态：正常')
        return user
    except Exception as e:
        print(f'❌ 创建失败：{e}')
        return None


# 执行创建
if __name__ == '__main__':
    # 配置信息
    ADMIN_USERNAME = 'q5879968'
    ADMIN_PASSWORD = 'a1014253402!'
    ADMIN_EMAIL = 'admin@myblog.com'
    
    print('🔧 开始创建管理员账户...')
    print(f'   用户名：{ADMIN_USERNAME}')
    print(f'   邮箱：{ADMIN_EMAIL}')
    print()
    
    user = create_admin(ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_EMAIL)
    
    if user:
        print()
        print('🎉 完成！')
        print()
        print('📝 访问管理后台:')
        print('   http://your-domain.com/admin-panel/')
        print()
        print('⚠️  安全提示:')
        print('   1. 请尽快修改默认密码')
        print('   2. 不要在生产环境使用简单密码')
        print('   3. 建议启用双因素认证')
    else:
        print()
        print('❌ 创建失败，请检查错误信息')
