#!/usr/bin/env python
"""
验证生产环境邮件配置
"""
from email.mime.text import MIMEText
import smtplib
from django.core.mail import send_mail
import os
import sys
import django
from django.conf import settings

# 设置 Django 环境
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.production')
django.setup()


def test_email_config():
    """测试邮件配置"""
    print("=== 邮件配置验证 ===")

    # 1. 显示当前配置
    print(f"EMAIL_HOST: {settings.EMAIL_HOST}")
    print(f"EMAIL_PORT: {settings.EMAIL_PORT}")
    print(f"EMAIL_USE_SSL: {settings.EMAIL_USE_SSL}")
    print(f"EMAIL_HOST_USER: {settings.EMAIL_HOST_USER}")
    print(f"DEFAULT_FROM_EMAIL: {settings.DEFAULT_FROM_EMAIL}")
    print()

    # 2. 测试SMTP连接
    print("测试SMTP连接...")
    try:
        if settings.EMAIL_USE_SSL:
            server = smtplib.SMTP_SSL(settings.EMAIL_HOST, settings.EMAIL_PORT)
        else:
            server = smtplib.SMTP(settings.EMAIL_HOST, settings.EMAIL_PORT)
            server.starttls()

        # 登录测试
        server.login(settings.EMAIL_HOST_USER, settings.EMAIL_HOST_PASSWORD)
        print("✅ SMTP连接和登录成功")
        server.quit()
    except Exception as e:
        print(f"❌ SMTP连接失败: {str(e)}")
        return False

    # 3. 测试Django邮件发送
    print("\n测试Django邮件发送...")
    try:
        result = send_mail(
            subject='生产环境邮件配置测试',
            message='这是一封测试邮件，用于验证生产环境的邮件配置是否正常工作。',
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[settings.EMAIL_HOST_USER],  # 发送给自己测试
            fail_silently=False
        )
        if result == 1:
            print("✅ Django邮件发送成功")
            return True
        else:
            print(f"❌ Django邮件发送异常，返回值: {result}")
            return False
    except Exception as e:
        print(f"❌ Django邮件发送失败: {str(e)}")
        return False


def test_verification_code_email():
    """测试验证码邮件发送"""
    print("\n=== 验证码邮件测试 ===")

    try:
        from apps.common.email_utils import send_verification_code_email

        success = send_verification_code_email(
            email='1701684737@qq.com',
            purpose='register'
        )

        if success:
            print("✅ 验证码邮件发送成功")
            return True
        else:
            print("❌ 验证码邮件发送失败")
            return False
    except Exception as e:
        print(f"❌ 验证码邮件发送异常: {str(e)}")
        return False


def main():
    """主函数"""
    print("开始验证生产环境邮件配置...\n")

    # 测试基础邮件功能
    basic_success = test_email_config()

    # 如果基础功能正常，测试验证码功能
    if basic_success:
        verification_success = test_verification_code_email()

        if verification_success:
            print("\n🎉 所有邮件功能测试通过！")
            print("生产环境邮件配置正常可用。")
        else:
            print("\n⚠️  基础邮件功能正常，但验证码功能有问题。")
    else:
        print("\n❌ 邮件配置存在问题，请检查配置。")


if __name__ == '__main__':
    main()
