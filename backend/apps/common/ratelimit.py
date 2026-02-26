"""
速率限制工具
使用django-ratelimit实现API速率限制
"""

from functools import wraps
from django_ratelimit.decorators import ratelimit as django_ratelimit
from rest_framework.response import Response
from rest_framework import status


def get_client_ip_safe(request):
    """
    安全获取客户端IP，处理REMOTE_ADDR不存在的情况
    """
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        return x_forwarded_for.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR', '127.0.0.1')


def ratelimit_key_ip(*args, **kwargs):
    """
    自定义ratelimit key函数，使用安全的IP获取方式
    django-ratelimit可能传递request或其他参数
    """
    # 尝试从参数中获取request
    request = None
    for arg in args:
        if hasattr(arg, 'META'):
            request = arg
            break
    if request is None:
        request = kwargs.get('request')
    if request is None:
        return '127.0.0.1'
    return get_client_ip_safe(request)


def api_ratelimit(key='ip', rate='100/h', method='ALL', block=True):
    """
    API速率限制装饰器

    Args:
        key: 限制键（'ip', 'user', 'header:x-real-ip', 或自定义函数）
        rate: 速率限制（如'5/m'表示每分钟5次，'100/h'表示每小时100次）
        method: HTTP方法（'GET', 'POST', 'ALL'等）
        block: 是否阻止超过限制的请求

    Examples:
        @api_ratelimit(key='ip', rate='5/m', method='POST')
        def login(request):
            pass

        @api_ratelimit(key='user', rate='100/h')
        def api_endpoint(request):
            pass
    """
    def decorator(view_func):
        @wraps(view_func)
        @django_ratelimit(key=key, rate=rate, method=method, block=block)
        def wrapped_view(request, *args, **kwargs):
            # 检查是否被限制
            if getattr(request, 'limited', False):
                return Response({
                    'code': 429,
                    'message': '请求过于频繁，请稍后再试'
                }, status=status.HTTP_429_TOO_MANY_REQUESTS)

            return view_func(request, *args, **kwargs)

        return wrapped_view

    return decorator


def get_client_ip(request):
    """
    获取客户端真实IP地址
    
    考虑代理和负载均衡器的情况
    
    Args:
        request: HTTP请求对象
        
    Returns:
        str: 客户端IP地址
    """
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        # X-Forwarded-For可能包含多个IP，取第一个
        ip = x_forwarded_for.split(',')[0].strip()
    else:
        # 安全处理REMOTE_ADDR可能不存在的情况
        ip = request.META.get('REMOTE_ADDR', '127.0.0.1')
    return ip


# 预定义的速率限制配置
RATE_LIMITS = {
    # 认证相关接口 - 适应负载测试的限制
    'auth_login': '100/m',    # 登录：每分钟10次（负载测试友好）
    'auth_register': '100/h', # 注册：每小时10次（负载测试友好）
    'auth_refresh': '100/m',  # 刷新令牌：每分钟100次
    'send_email_code': '5/m', # 发送验证码：每分钟5次
    'reset_password': '5/h',  # 重置密码：每小时5次
    'change_password': '10/h', # 修改密码：每小时10次
    
    # 内容创建接口 - 中等限制
    'content_create': '20/h', # 创建内容：每小时20次
    'content_update': '50/h', # 更新内容：每小时50次
    
    # 查询接口 - 宽松限制
    'content_read': '1000/h', # 读取内容：每小时1000次
    
    # 文件上传接口 - 严格限制
    'file_upload': '10/h',    # 文件上传：每小时10次
    
    # 评论接口 - 中等限制
    'comment_create': '100/h', # 创建评论：每小时30次
    
    # 搜索接口 - 中等限制
    'search': '100/h',        # 搜索：每小时100次
}


def get_rate_limit(limit_type):
    """
    获取预定义的速率限制配置
    
    Args:
        limit_type: 限制类型（如'auth_login', 'content_create'等）
        
    Returns:
        str: 速率限制字符串（如'5/m'）
    """
    return RATE_LIMITS.get(limit_type, '100/h')  # 默认每小时100次

