"""
邮箱验证相关视图
"""
from django.views.decorators.csrf import csrf_exempt
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from rest_framework import status
from django.utils.decorators import method_decorator
from apps.common.email_utils import send_verification_code_email
from apps.common.utils import validate_email
from apps.common.ratelimit import api_ratelimit, get_rate_limit, ratelimit_key_ip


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

        # 验证邮箱格式
        if not email:
            return Response({
                'code': 400,
                'message': '邮箱不能为空'
            }, status=status.HTTP_400_BAD_REQUEST)

        if not validate_email(email):
            return Response({
                'code': 400,
                'message': '邮箱格式不正确'
            }, status=status.HTTP_400_BAD_REQUEST)

        # 验证目的参数
        valid_purposes = ['register', 'reset_password', 'change_email']
        if purpose not in valid_purposes:
            return Response({
                'code': 400,
                'message': '无效的验证码用途'
            }, status=status.HTTP_400_BAD_REQUEST)

        # 特定场景的额外验证
        if purpose == 'register':
            from .models import User
            if User.objects.filter(email=email).exists():
                return Response({
                    'code': 400,
                    'message': '邮箱已被注册'
                }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # 发送验证码
            success = send_verification_code_email(email, purpose)
            if success:
                return Response({
                    'code': 200,
                    'message': '验证码发送成功'
                }, status=status.HTTP_200_OK)
            else:
                return Response({
                    'code': 500,
                    'message': '验证码发送失败，请稍后重试'
                }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'发送验证码时发生错误: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
