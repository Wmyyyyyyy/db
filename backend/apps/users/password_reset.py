"""
密码重置和修改相关视图
"""
from django.views.decorators.csrf import csrf_exempt
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework import status
from django.utils.decorators import method_decorator
from apps.common.email_utils import verify_verification_code
from apps.common.utils import validate_email
from apps.common.ratelimit import api_ratelimit, get_rate_limit
from .models import User
from .password_utils import PasswordUtils
import logging

logger = logging.getLogger(__name__)


@method_decorator(csrf_exempt, name='dispatch')
class ResetPasswordView(APIView):
    """
    重置密码接口（忘记密码）
    POST /api/v1/auth/reset-password
    """
    permission_classes = [AllowAny]

    @method_decorator(api_ratelimit(key='ip', rate=get_rate_limit('reset_password'), method='POST'))
    def post(self, request):
        """重置密码"""
        email = request.data.get('email', '').strip()
        code = request.data.get('code', '').strip()
        new_password = request.data.get('new_password', '').strip()

        # 验证必填字段
        if not email or not code or not new_password:
            return Response({
                'code': 400,
                'message': '邮箱、验证码和新密码不能为空'
            }, status=status.HTTP_400_BAD_REQUEST)

        # 验证邮箱格式
        if not validate_email(email):
            return Response({
                'code': 400,
                'message': '邮箱格式不正确'
            }, status=status.HTTP_400_BAD_REQUEST)

        # 验证密码长度
        if len(new_password) < 6:
            return Response({
                'code': 400,
                'message': '密码长度至少6个字符'
            }, status=status.HTTP_400_BAD_REQUEST)

        # 检查用户是否存在
        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response({
                'code': 404,
                'message': '该邮箱未注册'
            }, status=status.HTTP_404_NOT_FOUND)

        # 验证验证码
        if not verify_verification_code(email, code, 'reset_password'):
            return Response({
                'code': 400,
                'message': '验证码错误或已过期'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # 更新密码
            user.password_hash = PasswordUtils.hash_password(new_password)
            user.save()

            logger.info(f'用户 {user.username} (ID: {user.id}) 重置密码成功')

            return Response({
                'code': 200,
                'message': '密码重置成功',
                'data': {
                    'success': True
                }
            }, status=status.HTTP_200_OK)
        except Exception as e:
            logger.error(f'重置密码失败: {str(e)}')
            return Response({
                'code': 500,
                'message': '密码重置失败，请稍后重试'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@method_decorator(csrf_exempt, name='dispatch')
class ChangePasswordView(APIView):
    """
    修改密码接口（已登录用户）
    POST /api/v1/auth/change-password
    """
    permission_classes = [IsAuthenticated]

    @method_decorator(api_ratelimit(key='user', rate=get_rate_limit('change_password'), method='POST'))
    def post(self, request):
        """修改密码"""
        old_password = request.data.get('old_password', '').strip()
        new_password = request.data.get('new_password', '').strip()

        # 验证必填字段
        if not old_password or not new_password:
            return Response({
                'code': 400,
                'message': '旧密码和新密码不能为空'
            }, status=status.HTTP_400_BAD_REQUEST)

        # 验证新密码长度
        if len(new_password) < 6:
            return Response({
                'code': 400,
                'message': '新密码长度至少6个字符'
            }, status=status.HTTP_400_BAD_REQUEST)

        # 验证旧密码和新密码不能相同
        if old_password == new_password:
            return Response({
                'code': 400,
                'message': '新密码不能与旧密码相同'
            }, status=status.HTTP_400_BAD_REQUEST)

        user = request.user

        # 验证旧密码
        if not PasswordUtils.verify_password(old_password, user.password_hash):
            return Response({
                'code': 400,
                'message': '旧密码错误'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # 更新密码
            user.password_hash = PasswordUtils.hash_password(new_password)
            user.save()

            logger.info(f'用户 {user.username} (ID: {user.id}) 修改密码成功')

            return Response({
                'code': 200,
                'message': '密码修改成功',
                'data': {
                    'success': True
                }
            }, status=status.HTTP_200_OK)
        except Exception as e:
            logger.error(f'修改密码失败: {str(e)}')
            return Response({
                'code': 500,
                'message': '密码修改失败，请稍后重试'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
