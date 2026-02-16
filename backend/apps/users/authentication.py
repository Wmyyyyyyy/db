"""
自定义JWT认证类
"""

from rest_framework import authentication, exceptions
from .jwt_utils import JWTUtils
from .models import User


class JWTAuthentication(authentication.BaseAuthentication):
    """
    JWT认证类
    从请求头中提取Bearer Token并验证
    """
    
    def authenticate(self, request):
        """
        认证请求
        
        Args:
            request: HTTP请求对象
            
        Returns:
            tuple: (user, token) 如果认证成功
            None: 如果没有提供认证信息
            
        Raises:
            AuthenticationFailed: 如果认证失败
        """
        # 1. 尝试从请求头获取 Authorization
        auth_header = request.META.get('HTTP_AUTHORIZATION')
        token = None

        if auth_header:
            parts = auth_header.split()
            if len(parts) == 2 and parts[0].lower() == 'bearer':
                token = parts[1]
        
        # 2. 如果请求头没有，尝试从 Cookie 获取 (用于 admin-client 安全加固)
        if not token:
            token = request.COOKIES.get('admin_token')

        if not token:
            return None
        
        # 验证令牌
        payload = JWTUtils.verify_token(token)
        
        if not payload:
            raise exceptions.AuthenticationFailed('令牌无效或已过期')
        
        # 获取用户
        try:
            user = User.objects.get(id=payload['user_id'])
        except User.DoesNotExist:
            raise exceptions.AuthenticationFailed('用户不存在')
        
        # 检查用户状态
        if user.status != 'active':
            raise exceptions.AuthenticationFailed('用户账户已被禁用')
        
        return (user, token)
    
    def authenticate_header(self, request):
        """
        返回认证失败时的响应头
        """
        return 'Bearer'
