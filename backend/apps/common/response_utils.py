"""
统一API响应工具类
"""

from rest_framework.response import Response
from rest_framework import status


class APIResponse:
    """统一API响应工具类"""
    
    @staticmethod
    def success(data=None, message='success', code=200, http_status=status.HTTP_200_OK):
        """
        成功响应
        
        Args:
            data: 响应数据
            message: 响应消息
            code: 业务状态码
            http_status: HTTP状态码
        
        Returns:
            Response对象
        """
        return Response({
            'code': code,
            'message': message,
            'data': data
        }, status=http_status)
    
    @staticmethod
    def created(data=None, message='创建成功'):
        """
        创建成功响应
        
        Args:
            data: 响应数据
            message: 响应消息
        
        Returns:
            Response对象
        """
        return Response({
            'code': 201,
            'message': message,
            'data': data
        }, status=status.HTTP_201_CREATED)
    
    @staticmethod
    def error(message='操作失败', code=400, errors=None, http_status=status.HTTP_400_BAD_REQUEST):
        """
        错误响应
        
        Args:
            message: 错误消息
            code: 业务状态码
            errors: 详细错误信息
            http_status: HTTP状态码
        
        Returns:
            Response对象
        """
        response_data = {
            'code': code,
            'message': message,
            'data': None
        }
        if errors:
            response_data['errors'] = errors
        return Response(response_data, status=http_status)
    
    @staticmethod
    def not_found(message='资源不存在'):
        """404响应"""
        return Response({
            'code': 404,
            'message': message,
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    
    @staticmethod
    def unauthorized(message='未认证'):
        """401响应"""
        return Response({
            'code': 401,
            'message': message,
            'data': None
        }, status=status.HTTP_401_UNAUTHORIZED)
    
    @staticmethod
    def forbidden(message='权限不足'):
        """403响应"""
        return Response({
            'code': 403,
            'message': message,
            'data': None
        }, status=status.HTTP_403_FORBIDDEN)
    
    @staticmethod
    def validation_error(message='数据验证失败', errors=None):
        """验证错误响应"""
        return APIResponse.error(
            message=message,
            code=400,
            errors=errors,
            http_status=status.HTTP_400_BAD_REQUEST
        )
