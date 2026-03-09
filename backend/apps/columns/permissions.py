"""
专栏相关权限类
"""

from rest_framework import permissions


class IsAuthenticatedOrReadOnly(permissions.BasePermission):
    """
    允许认证用户进行写操作，所有用户进行读操作
    """
    def has_permission(self, request, view):
        # 允许所有用户进行安全方法（GET, HEAD, OPTIONS）
        if request.method in permissions.SAFE_METHODS:
            return True
        # 只允许认证用户进行其他方法
        return request.user and request.user.is_authenticated


class IsColumnOwner(permissions.BasePermission):
    """
    只允许专栏作者进行操作
    """
    def has_object_permission(self, request, view, obj):
        # 系统专栏有特殊处理，在视图中单独检查
        if obj.is_system:
            return False

        # 检查是否是专栏作者
        return obj.author == request.user


class IsColumnOwnerOrReadOnly(permissions.BasePermission):
    """
    允许所有人读，只允许专栏作者进行写操作
    """
    def has_object_permission(self, request, view, obj):
        # 允许所有用户进行安全方法
        if request.method in permissions.SAFE_METHODS:
            return True

        # 系统专栏不可修改
        if obj.is_system:
            return False

        # 检查是否是专栏作者
        return obj.author == request.user


class CanManageSystemColumn(permissions.BasePermission):
    """
    只允许管理员管理系统专栏
    """
    def has_permission(self, request, view):
        return request.user and request.user.is_staff

    def has_object_permission(self, request, view, obj):
        return request.user and request.user.is_staff


class IsColumnOwnerOrSystemColumn(permissions.BasePermission):
    """
    允许专栏作者操作自己的专栏，或任何人都可以使用系统专栏（只读）
    """
    def has_object_permission(self, request, view, obj):
        # 系统专栏可以被任何人查看
        if obj.is_system and request.method in permissions.SAFE_METHODS:
            return True

        # 非系统专栏需要检查作者
        return obj.author == request.user


class CanSubscribeColumn(permissions.BasePermission):
    """
    允许认证用户订阅/取消订阅专栏
    """
    def has_permission(self, request, view):
        # 订阅/取消订阅需要认证用户
        return request.user and request.user.is_authenticated

    def has_object_permission(self, request, view, obj):
        # 检查专栏状态
        if obj.status != 'active':
            return False

        # 允许订阅活跃专栏
        return True