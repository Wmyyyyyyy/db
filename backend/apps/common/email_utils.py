"""
邮箱工具类
"""
import logging
from django.core.mail import send_mail
from django.template.loader import render_to_string
from django.conf import settings
from .redis_verification import create_verification_code, verify_verification_code

logger = logging.getLogger(__name__)


class EmailVerificationService:
    """
    邮箱验证服务类
    """

    @staticmethod
    def send_verification_email(email, purpose='register'):
        """
        发送邮箱验证码
        """
        try:
            logger.info(f"开始发送验证码邮件，邮箱: {email}，用途: {purpose}")
            
            # 检查邮件配置
            if not settings.EMAIL_HOST_USER:
                logger.error("EMAIL_HOST_USER 未配置")
                return False
            if not settings.EMAIL_HOST_PASSWORD:
                logger.error("EMAIL_HOST_PASSWORD 未配置")
                return False
            
            logger.info(f"邮件配置检查通过，EMAIL_HOST: {settings.EMAIL_HOST}, EMAIL_PORT: {settings.EMAIL_PORT}")
            
            # 创建验证码（使用Redis存储）
            try:
                code = create_verification_code(email, purpose)
                logger.info(f"验证码创建成功: {email}")
            except Exception as e:
                logger.error(f"创建验证码失败: {str(e)}", exc_info=True)
                return False

            # 准备邮件内容
            subject = ""
            if purpose == 'register':
                subject = "欢迎注册我们的博客平台 - 验证码"
            elif purpose == 'reset_password':
                subject = "重置密码验证码"
            elif purpose == 'change_email':
                subject = "更改邮箱验证码"
            else:
                subject = "验证码"

            # 邮件内容
            context = {
                'code': code,
                'expiry_minutes': getattr(settings, 'EMAIL_VERIFICATION_CODE_EXPIRY', 10),
                'purpose': purpose
            }

            # 渲染HTML内容
            try:
                html_message = render_to_string(
                    'emails/verification_code.html', context)
                logger.info(f"邮件模板渲染成功: {email}")
            except Exception as e:
                logger.error(f"渲染邮件模板失败: {str(e)}", exc_info=True)
                html_message = None
            
            plain_message = f"您的验证码是: {code}，有效期{getattr(settings, 'EMAIL_VERIFICATION_CODE_EXPIRY', 10)}分钟。"

            # 发送邮件
            logger.info(f"开始发送邮件到: {email}, 发件人: {settings.DEFAULT_FROM_EMAIL}")
            send_mail(
                subject=subject,
                message=plain_message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[email],
                html_message=html_message,
                fail_silently=False
            )
            logger.info(f"邮件发送成功: {email}")
            return True
        except Exception as e:
            logger.error(f"发送邮件失败: {str(e)}", exc_info=True)
            return False

    @staticmethod
    def verify_email_code(email, code, purpose='register'):
        """
        验证邮箱验证码
        """
        return verify_verification_code(email, code, purpose)


def send_verification_code_email(email, purpose='register'):
    """
    发送验证码邮件的便捷函数
    """
    service = EmailVerificationService()
    return service.send_verification_email(email, purpose)
