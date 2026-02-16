"""
登录日志记录工具
"""
from .models_login_log import LoginLog
from .ip_utils import get_client_ip


def log_login_success(request, username):
    """
    记录登录成功
    
    Args:
        request: Django request对象
        username: 用户名
    """
    ip_address = get_client_ip(request)
    
    LoginLog.objects.create(
        username=username,
        ip_address=ip_address,
        status=LoginLog.STATUS_SUCCESS,
        error_reason=''
    )


def log_login_failed(request, username, reason):
    """
    记录登录失败
    
    Args:
        request: Django request对象
        username: 用户名
        reason: 失败原因
    """
    ip_address = get_client_ip(request)
    
    LoginLog.objects.create(
        username=username,
        ip_address=ip_address,
        status=LoginLog.STATUS_FAILED,
        error_reason=reason
    )
