"""
调试管理员登录问题
在服务器上运行此脚本，直接调用登录逻辑并输出详细调试信息
"""
import os
import sys

# 设置 Django 环境
sys.path.insert(0, '/www/wwwroot/myblog/backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.production')

import django
django.setup()

from django.test import RequestFactory
from apps.admin_panel.views import admin_login
from apps.admin_panel.serializers import AdminLoginSerializer
from apps.users.models import User
from apps.users.password_utils import PasswordUtils
import json

# 创建测试请求
factory = RequestFactory()

# 准备测试数据
test_data = {
    'username': 'da5879968',
    'password': 'a1014253402!'
}

print("=" * 60)
print("调试管理员登录")
print("=" * 60)

# 1. 模拟序列化器
print("\n[1] 测试序列化器...")
serializer = AdminLoginSerializer(data=test_data)
if serializer.is_valid():
    print("   ✓ 序列化器验证通过")
    print(f"   validated_data: {serializer.validated_data}")
else:
    print(f"   ✗ 序列化器验证失败: {serializer.errors}")

# 2. 模拟查找用户
print("\n[2] 测试查找用户...")
try:
    user = User.objects.get(username=test_data['username'], status='active')
    print(f"   ✓ 用户存在: {user.username}")
    print(f"   - role: [{user.role}]")
    print(f"   - status: {user.status}")
except User.DoesNotExist:
    print("   ✗ 用户不存在")
    sys.exit(1)

# 3. 模拟密码验证
print("\n[3] 测试密码验证...")
password = test_data['password']
password_hash = user.password_hash
print(f"   输入密码: {password}")
print(f"   存储哈希: {password_hash[:30]}...")
result = PasswordUtils.verify_password(password, password_hash)
print(f"   验证结果: {result}")

# 4. 检查角色
print("\n[4] 检查用户角色...")
print(f"   user.role = '{user.role}'")
print(f"   user.role == 'admin': {user.role == 'admin'}")
print(f"   type(user.role): {type(user.role)}")
print(f"   repr(user.role): {repr(user.role)}")

# 5. 模拟完整请求
print("\n[5] 模拟完整HTTP请求...")
request = factory.post(
    '/api/v1/admin/auth/login/',
    data=json.dumps(test_data),
    content_type='application/json'
)

# 调用实际的视图函数
print("\n[6] 调用 admin_login 视图...")
response = admin_login(request)

print(f"\n[结果]")
print(f"   状态码: {response.status_code}")
print(f"   响应内容: {response.content.decode()}")

print("\n" + "=" * 60)
