"""
创建测试用户
"""
import bcrypt
from apps.users.models import User
import os
import sys
import django
from django.conf import settings

# 设置Django环境
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')
django.setup()


# 创建管理员用户
password = 'admin123'
hashed = bcrypt.hashpw(password.encode(
    'utf-8'), bcrypt.gensalt()).decode('utf-8')

user, created = User.objects.get_or_create(
    username='admin',
    defaults={
        'email': 'admin@example.com',
        'password_hash': hashed,
        'role': 'admin',
        'status': 'active'
    }
)

if created:
    print("管理员用户创建成功!")
    print(f"用户名: admin")
    print(f"密码: admin123")
else:
    print("管理员用户已存在")

# 创建普通用户
user2, created = User.objects.get_or_create(
    username='testuser',
    defaults={
        'email': 'test@example.com',
        'password_hash': hashed,
        'role': 'user',
        'status': 'active'
    }
)

if created:
    print("测试用户创建成功!")
    print(f"用户名: testuser")
    print(f"密码: admin123")
else:
    print("测试用户已存在")
