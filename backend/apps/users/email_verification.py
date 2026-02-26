"""
邮箱验证相关视图
"""
import logging
from django.views.decorators.csrf import csrf_exempt
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from rest_framework import status
from django.utils.decorators import method_decorator
from apps.common.email_utils import send_verification_code_email
from apps.common.utils import validate_email
from apps.common.ratelimit import api_ratelimit, get_rate_limit, ratelimit_key_ip

# 获取日志记录器
logger = logging.getLogger(__name__)


@method_decorator(csrf_exempt, name='dispatch')
class SendEmailVerificationCodeView(APIView):
    """
    发送邮箱验证码接口
    POST /api/v1/auth/send-verification-code
    """
    permission_classes = [AllowAny]

    @method_decorator(api_ratelimit(key=ratelimit_key_ip, rate=get_rate_limit('send_email_code'), method='POST'))
    def post(self, request):
        """发送邮箱验证码"""
        email = request.data.get('email', '').strip()
        purpose = request.data.get('purpose', 'register').strip()

        logger.info(f"接收到验证码发送请求，邮箱: {email}，用途: {purpose}")

        # 验证邮箱格式
        if not email:
            logger.warning("验证码发送失败: 邮箱地址为空")
            return Response({
                'code': 400,
                'message': '邮箱不能为空'
            }, status=status.HTTP_400_BAD_REQUEST)

        if not validate_email(email):
            logger.warning(f"验证码发送失败: 邮箱格式不正确，邮箱地址: {email}")
            return Response({
                'code': 400,
                'message': '邮箱格式不正确'
            }, status=status.HTTP_400_BAD_REQUEST)

        # 验证目的参数
        valid_purposes = ['register', 'reset_password', 'change_email']
        if purpose not in valid_purposes:
            logger.warning(f"验证码发送失败: 无效的验证码用途，用途: {purpose}")
            return Response({
                'code': 400,
                'message': '无效的验证码用途'
            }, status=status.HTTP_400_BAD_REQUEST)

        # 特定场景的额外验证
        if purpose == 'register':
            from .models import User
            if User.objects.filter(email=email).exists():
                logger.warning(f"验证码发送失败: 邮箱已被注册，邮箱地址: {email}")
                return Response({
                    'code': 400,
                    'message': '邮箱已被注册'
                }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # 发送验证码
            success = send_verification_code_email(email, purpose)
            if success:
                logger.info(f"验证码发送成功，邮箱: {email}，用途: {purpose}")
                return Response({
                    'code': 200,
                    'message': '验证码发送成功'
                }, status=status.HTTP_200_OK)
            else:
                logger.error(f"验证码发送失败，邮箱: {email}，用途: {purpose}")
                return Response({
                    'code': 500,
                    'message': '验证码发送失败，请稍后重试'
                }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        except Exception as e:
            logger.error(f"发送验证码时发生异常，邮箱: {email}，用途: {purpose}，错误: {str(e)}", exc_info=True)
            return Response({
                'code': 500,
                'message': f'发送验证码时发生错误: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
