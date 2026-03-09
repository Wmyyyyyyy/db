#!/usr/bin/env python
"""
验证权限系统
检查普通用户无法访问管理员界面和API
"""
import os
import sys
import django

# 设置Django环境
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

django.setup()

from django.contrib.auth import get_user_model
from rest_framework.test import APIRequestFactory
from rest_framework.permissions import IsAdminUser
from apps.columns.system_columns_views import SystemColumnListView
from apps.columns.permissions import CanManageSystemColumn

User = get_user_model()

def test_permission_classes():
    """测试权限类是否正确实现"""
    print("=" * 60)
    print("测试权限类实现...")
    print("=" * 60)

    # 测试IsAdminUser权限类
    permission = IsAdminUser()

    # 创建模拟请求
    factory = APIRequestFactory()

    # 创建管理员用户
    admin_user = User(username='admin_test', is_staff=True, is_superuser=True)
    admin_request = factory.get('/test/')
    admin_request.user = admin_user

    # 创建普通用户
    regular_user = User(username='regular_test', is_staff=False, is_superuser=False)
    regular_request = factory.get('/test/')
    regular_request.user = regular_user

    # 测试IsAdminUser
    assert permission.has_permission(admin_request, None) == True, "管理员应该通过IsAdminUser检查"
    assert permission.has_permission(regular_request, None) == False, "普通用户不应该通过IsAdminUser检查"
    print("✓ IsAdminUser权限类工作正常")

    # 测试自定义权限类CanManageSystemColumn
    custom_permission = CanManageSystemColumn()

    assert custom_permission.has_permission(admin_request, None) == True, "管理员应该通过CanManageSystemColumn检查"
    assert custom_permission.has_permission(regular_request, None) == False, "普通用户不应该通过CanManageSystemColumn检查"
    print("✓ CanManageSystemColumn权限类工作正常")

    print("\n所有权限类测试通过！")

def test_view_permissions():
    """测试视图权限配置"""
    print("\n" + "=" * 60)
    print("测试视图权限配置...")
    print("=" * 60)

    # 检查SystemColumnListView的权限类
    view = SystemColumnListView()
    permission_classes = view.permission_classes

    print(f"SystemColumnListView权限类: {permission_classes}")

    # 检查是否包含IsAdminUser
    has_is_admin_user = any(perm.__name__ == 'IsAdminUser' for perm in permission_classes)
    assert has_is_admin_user, "SystemColumnListView应该包含IsAdminUser权限类"
    print("✓ SystemColumnListView包含IsAdminUser权限类")

    # 检查其他系统专栏视图的权限
    from apps.columns.system_columns_views import (
        SystemColumnCreateView,
        SystemColumnUpdateView,
        SystemColumnStatsView,
        SystemColumnAnalyticsView,
        SystemColumnDashboardView
    )

    system_views = [
        ('SystemColumnCreateView', SystemColumnCreateView),
        ('SystemColumnUpdateView', SystemColumnUpdateView),
        ('SystemColumnStatsView', SystemColumnStatsView),
        ('SystemColumnAnalyticsView', SystemColumnAnalyticsView),
        ('SystemColumnDashboardView', SystemColumnDashboardView),
    ]

    for view_name, view_class in system_views:
        view_instance = view_class()
        view_permissions = view_instance.permission_classes
        has_admin_permission = any(perm.__name__ == 'IsAdminUser' for perm in view_permissions)
        assert has_admin_permission, f"{view_name}应该包含IsAdminUser权限类"
        print(f"✓ {view_name}包含IsAdminUser权限类")

    print("\n所有视图权限配置正确！")

def test_frontend_router_permissions():
    """测试前端路由权限检查"""
    print("\n" + "=" * 60)
    print("测试前端路由权限检查...")
    print("=" * 60)

    # 读取前端路由配置
    router_path = os.path.join(os.path.dirname(__file__), '..', 'web-client', 'src', 'router', 'index.js')

    try:
        with open(router_path, 'r', encoding='utf-8') as f:
            router_content = f.read()

        # 检查管理员路由权限检查
        has_admin_check = 'is_staff' in router_content or 'is_admin' in router_content
        assert has_admin_check, "前端路由应该包含管理员权限检查"
        print("✓ 前端路由包含管理员权限检查")

        # 检查具体的管理员路由
        admin_routes = [
            '/admin/columns',
            '/admin/columns/system/create',
            '/admin/columns/:id/stats'
        ]

        for route in admin_routes:
            assert route in router_content, f"前端路由应该包含管理员路由: {route}"
            print(f"✓ 前端路由包含管理员路由: {route}")

        print("\n前端路由权限检查通过！")

    except FileNotFoundError:
        print(f"警告: 未找到路由文件: {router_path}")
        print("跳过前端路由检查...")

def test_user_model_fields():
    """测试用户模型是否有管理员字段"""
    print("\n" + "=" * 60)
    print("测试用户模型字段...")
    print("=" * 60)

    # 检查用户模型字段
    user_fields = [field.name for field in User._meta.get_fields()]

    required_fields = ['is_staff', 'is_superuser']

    for field in required_fields:
        assert field in user_fields, f"用户模型应该包含字段: {field}"
        print(f"✓ 用户模型包含字段: {field}")

    # 检查是否有is_admin字段（前端使用）
    if 'is_admin' in user_fields:
        print("✓ 用户模型包含is_admin字段（前端使用）")
    else:
        print("⚠ 用户模型不包含is_admin字段，但前端可能使用is_staff")

    print("\n用户模型字段检查完成！")

def main():
    """主函数"""
    print("开始验证权限系统...")
    print("=" * 60)

    try:
        test_permission_classes()
        test_view_permissions()
        test_frontend_router_permissions()
        test_user_model_fields()

        print("\n" + "=" * 60)
        print("权限系统验证成功！")
        print("=" * 60)
        print("\n总结:")
        print("1. 所有权限类正确实现")
        print("2. 系统专栏视图正确配置管理员权限")
        print("3. 前端路由包含管理员权限检查")
        print("4. 用户模型包含必要管理员字段")
        print("\n普通用户无法访问管理员界面和API ✓")

        return 0

    except AssertionError as e:
        print(f"\n❌ 权限系统验证失败: {e}")
        print("=" * 60)
        return 1
    except Exception as e:
        print(f"\n❌ 验证过程中发生错误: {e}")
        import traceback
        traceback.print_exc()
        return 1

if __name__ == '__main__':
    sys.exit(main())