"""
用户同步相关视图
"""

from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from django.utils import timezone

from apps.common.response_utils import APIResponse
from .serializers import UserDetailSerializer
from .models_session import UserSession
from .jwt_utils import JWTUtils


class UserSyncView(APIView):
    """
    用户信息同步接口
    POST /api/v1/users/sync/
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """
        检查用户信息是否需要同步
        
        请求参数:
            version: 客户端当前的用户信息版本号（时间戳）
        
        返回:
            - sync_required: 需要同步，返回最新用户信息
            - up_to_date: 无需同步
        """
        client_version = float(request.data.get('version', 0))
        user = request.user
        
        # 使用updated_at的时间戳作为版本号
        server_version = user.updated_at.timestamp()
        
        if server_version > client_version:
            # 服务器版本更新，需要同步
            serializer = UserDetailSerializer(user)
            return APIResponse.success(
                message='sync_required',
                data={
                    'user': serializer.data,
                    'version': server_version,
                    'sync_time': timezone.now().isoformat()
                }
            )
        
        # 无需同步
        return APIResponse.success(
            message='up_to_date',
            data={
                'version': server_version,
                'sync_time': timezone.now().isoformat()
            }
        )


class UserSessionListView(APIView):
    """
    用户会话列表接口
    GET /api/v1/users/sessions/
    """
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """获取当前用户的所有活跃会话"""
        sessions = UserSession.objects.filter(
            user=request.user,
            is_active=True
        ).order_by('-last_active')
        
        # 获取当前请求的token jti
        current_jti = None
        auth_header = request.META.get('HTTP_AUTHORIZATION', '')
        if auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
            payload = JWTUtils.verify_token(token)
            if payload:
                current_jti = payload.get('jti')
        
        session_list = []
        for session in sessions:
            session_list.append({
                'id': session.id,
                'device_type': session.device_type,
                'device_name': session.get_device_name(),
                'ip_address': session.ip_address,
                'last_active': session.last_active.isoformat(),
                'created_at': session.created_at.isoformat(),
                'is_current': session.token_jti == current_jti
            })
        
        return APIResponse.success(
            data={
                'sessions': session_list,
                'total': len(session_list)
            }
        )


class RevokeSessionView(APIView):
    """
    撤销会话接口
    POST /api/v1/users/sessions/<session_id>/revoke/
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request, session_id):
        """撤销指定的会话"""
        try:
            session = UserSession.objects.get(
                id=session_id,
                user=request.user,
                is_active=True
            )
            
            # 标记会话为非活跃
            session.is_active = False
            session.save()
            
            # 将token加入黑名单（需要构造完整token，这里简化处理）
            # 实际应用中，可以通过jti查询并撤销
            
            return APIResponse.success(message='会话已撤销')
            
        except UserSession.DoesNotExist:
            return APIResponse.not_found(message='会话不存在或已被撤销')


class RevokeAllSessionsView(APIView):
    """
    撤销所有会话接口（除当前会话外）
    POST /api/v1/users/sessions/revoke-all/
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """撤销当前用户的所有其他会话"""
        # 获取当前请求的token jti
        current_jti = None
        auth_header = request.META.get('HTTP_AUTHORIZATION', '')
        if auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
            payload = JWTUtils.verify_token(token)
            if payload:
                current_jti = payload.get('jti')
        
        if not current_jti:
            return APIResponse.error(message='无法识别当前会话', code=400)
        
        # 撤销除当前会话外的所有会话
        revoked_count = UserSession.objects.filter(
            user=request.user,
            is_active=True
        ).exclude(
            token_jti=current_jti
        ).update(is_active=False)
        
        return APIResponse.success(
            message=f'已撤销 {revoked_count} 个会话',
            data={'revoked_count': revoked_count}
        )
