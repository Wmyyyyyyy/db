#!/usr/bin/env python
"""
检查管理员用户状态
"""

from apps.users.models import User
from apps.users.password_utils import PasswordUtils

if __name__ == "__main__":
    # 检查所有管理员用户
    admin_users = User.objects.filter(role='admin')
    
    print("=== 管理员用户检查 ===")
    print(f"找到 {admin_users.count()} 个管理员用户")
    
    for user in admin_users:
        print(f"\n用户名: {user.username}")
        print(f"邮箱: {user.email}")
        print(f"状态: {user.status}")
        print(f"角色: {user.role}")
        print(f"密码哈希: {user.password_hash[:50]}...")
        
        # 验证密码是否正确
        password_correct = PasswordUtils.verify_password('admin123', user.password_hash)
        print(f"密码 'admin123' 是否正确: {password_correct}")
    
    # 如果没有管理员用户，提示创建
    if admin_users.count() == 0:
        print("\n没有找到管理员用户！")
        print("请运行: python manage.py create_superuser --username admin --email admin@example.com --password admin123")
