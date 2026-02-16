# backend/apps/common/permissions.py
"""
统一权限控制
"""

from rest_framework.permissions import BasePermission


class IsOwnerOrReadOnly(BasePermission):
    """
    只有所有者可以编辑，其他人只读
    """
    
    def has_object_permission(self, request, view, obj):
        # 读取权限允许任何请求
        if request.method in ['GET', 'HEAD', 'OPTIONS']:
            return True
        
        # 写入权限只允许所有者
        return obj.author == request.user


class IsPublishedOrOwner(BasePermission):
    """
    只有已发布的内容可以被访客查看，作者可以查看自己的所有内容
    """
    
    def has_object_permission(self, request, view, obj):
        # 如果是已发布状态，任何人都可以查看
        if hasattr(obj, 'status') and obj.status == 'published':
            return True
        
        # 如果是作者本人，可以查看任何状态
        if request.user and request.user.is_authenticated:
            if hasattr(obj, 'author') and obj.author == request.user:
                return True
        
        # 其他情况不允许访问
        return False


class IsAdminUser(BasePermission):
    """
    只有管理员可以访问
    """
    
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.role == 'admin'


class CanAccessPrivateContent(BasePermission):
    """
    检查是否可以访问私密内容
    """
    
    def has_object_permission(self, request, view, obj):
        # 公开内容任何人都可以访问
        if hasattr(obj, 'visibility') and obj.visibility == 'public':
            return True
        
        # 私密内容只有作者和相关用户可以访问
        if request.user and request.user.is_authenticated:
            # 作者可以访问
            if hasattr(obj, 'author') and obj.author == request.user:
                return True
            
            # 好友可以访问（如果有好友系统）
            if hasattr(obj, 'visibility') and obj.visibility == 'friends':
                # TODO: 实现好友检查逻辑
                pass
        
        return False
