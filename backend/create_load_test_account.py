"""
创建压力测试账号
"""
import os
import sys
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')
django.setup()

from apps.users.models import User
from apps.users.password_utils import PasswordUtils

TEST_USERNAME = "q5879968"
TEST_PASSWORD = "q5879968"
TEST_EMAIL = "q5879968@test.com"

def create_test_account():
    """创建测试账号"""
    try:
        user, created = User.objects.get_or_create(
            username=TEST_USERNAME,
            defaults={
                'email': TEST_EMAIL,
                'nickname': '压力测试账号',
                'role': 'user',
                'status': 'active'
            }
        )
        
        if created:
            user.password_hash = PasswordUtils.hash_password(TEST_PASSWORD)
            user.save()
            print("✓ 压力测试账号创建成功！")
            print(f"  用户名: {TEST_USERNAME}")
            print(f"  密码: {TEST_PASSWORD}")
            print(f"  邮箱: {TEST_EMAIL}")
        else:
            print("✓ 压力测试账号已存在")
            print(f"  用户名: {TEST_USERNAME}")
            print(f"  密码: {TEST_PASSWORD}")
            
            # 更新密码以确保正确
            user.password_hash = PasswordUtils.hash_password(TEST_PASSWORD)
            user.save()
            print("  密码已更新")
        
        return user
        
    except Exception as e:
        print(f"✗ 创建测试账号失败: {e}")
        return None


if __name__ == '__main__':
    print("=" * 60)
    print("创建压力测试账号")
    print("=" * 60)
    create_test_account()
    print("=" * 60)
