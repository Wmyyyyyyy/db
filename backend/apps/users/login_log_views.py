"""
登录日志查询视图
"""
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from rest_framework.response import Response
from django.db.models import Q
from datetime import datetime

from .models_login_log import LoginLog
from apps.common.pagination import StandardPagination


class LoginLogListView(APIView):
    """
    登录日志列表
    GET /api/v1/auth/login-logs/
    
    查询参数:
    - username: 用户名（模糊搜索）
    - ip_address: IP地址（精确匹配）
    - status: 登录状态（success/failed）
    - date_from: 开始日期（YYYY-MM-DD）
    - date_to: 结束日期（YYYY-MM-DD）
    - page: 页码
    - page_size: 每页数量
    """
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """获取登录日志列表"""
        # 只有管理员可以查看所有日志
        if request.user.role != 'admin':
            return Response({
                'code': 403,
                'message': '权限不足'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # 构建查询
        queryset = LoginLog.objects.all()
        
        # 用户名筛选（模糊搜索）
        username = request.GET.get('username', '').strip()
        if username:
            queryset = queryset.filter(username__icontains=username)
        
        # IP地址筛选（精确匹配）
        ip_address = request.GET.get('ip_address', '').strip()
        if ip_address:
            queryset = queryset.filter(ip_address=ip_address)
        
        # 状态筛选
        log_status = request.GET.get('status', '').strip()
        if log_status in ['success', 'failed']:
            queryset = queryset.filter(status=log_status)
        
        # 日期范围筛选
        date_from = request.GET.get('date_from', '').strip()
        date_to = request.GET.get('date_to', '').strip()
        
        if date_from:
            try:
                date_from_obj = datetime.strptime(date_from, '%Y-%m-%d')
                queryset = queryset.filter(login_time__gte=date_from_obj)
            except ValueError:
                pass
        
        if date_to:
            try:
                date_to_obj = datetime.strptime(date_to, '%Y-%m-%d')
                # 包含当天的所有时间
                from datetime import timedelta
                date_to_obj = date_to_obj + timedelta(days=1)
                queryset = queryset.filter(login_time__lt=date_to_obj)
            except ValueError:
                pass
        
        # 分页
        paginator = StandardPagination()
        page = paginator.paginate_queryset(queryset, request)
        
        # 序列化数据
        data = []
        for log in page:
            data.append({
                'id': log.id,
                'username': log.username,
                'ip_address': log.ip_address,
                'status': log.status,
                'error_reason': log.error_reason,
                'login_time': log.login_time.strftime('%Y-%m-%d %H:%M:%S')
            })
        
        return paginator.get_paginated_response(data)


class MyLoginLogListView(APIView):
    """
    我的登录日志
    GET /api/v1/auth/my-login-logs/
    
    普通用户只能查看自己的登录日志
    """
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """获取当前用户的登录日志"""
        # 查询当前用户的日志
        queryset = LoginLog.objects.filter(username=request.user.username)
        
        # 状态筛选
        log_status = request.GET.get('status', '').strip()
        if log_status in ['success', 'failed']:
            queryset = queryset.filter(status=log_status)
        
        # 分页
        paginator = StandardPagination()
        page = paginator.paginate_queryset(queryset, request)
        
        # 序列化数据
        data = []
        for log in page:
            data.append({
                'id': log.id,
                'ip_address': log.ip_address,
                'status': log.status,
                'error_reason': log.error_reason,
                'login_time': log.login_time.strftime('%Y-%m-%d %H:%M:%S')
            })
        
        return paginator.get_paginated_response(data)
