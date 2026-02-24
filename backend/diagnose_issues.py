#!/usr/bin/env python
"""
诊断专栏列表和邮件发送问题
"""
from apps.common.email_utils import send_verification_code_email
from apps.users.models import User
from apps.columns.models import Column
from django.core.mail import send_mail
import os
import sys
import django
from django.conf import settings

# 设置 Django 环境
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')
django.setup()


def diagnose_column_issues():
    """诊断专栏相关问题"""
    print("=== 专栏问题诊断 ===")

    # 1. 检查专栏数据
    total_columns = Column.objects.count()
    active_columns = Column.objects.filter(status='active').count()
    recommended_columns = Column.objects.filter(
        status='active', is_recommended=True).count()

    print(f"专栏总数: {total_columns}")
    print(f"活跃专栏: {active_columns}")
    print(f"推荐专栏: {recommended_columns}")

    # 2. 检查专栏作者信息
    columns_without_author = Column.objects.filter(author__isnull=True).count()
    print(f"无作者专栏数: {columns_without_author}")

    # 3. 检查专栏数据完整性
    if active_columns > 0:
        sample_column = Column.objects.filter(status='active').first()
        print(f"示例专栏: {sample_column.name} (ID: {sample_column.id})")
        print(
            f"作者: {sample_column.author.username if sample_column.author else '无'}")
        print(
            f"描述: {sample_column.description[:50] if sample_column.description else '无'}")

    print()


def diagnose_email_issues():
    """诊断邮件发送问题"""
    print("=== 邮件发送问题诊断 ===")

    # 1. 检查邮件配置
    print(f"EMAIL_HOST: {settings.EMAIL_HOST}")
    print(f"EMAIL_PORT: {settings.EMAIL_PORT}")
    print(f"EMAIL_USE_SSL: {settings.EMAIL_USE_SSL}")
    print(f"EMAIL_HOST_USER: {settings.EMAIL_HOST_USER}")
    print(f"DEFAULT_FROM_EMAIL: {settings.DEFAULT_FROM_EMAIL}")

    # 2. 测试基本邮件发送
    print("\n测试基本邮件发送...")
    try:
        result = send_mail(
            subject='测试邮件',
            message='这是一封测试邮件',
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[settings.EMAIL_HOST_USER],
            fail_silently=False
        )
        print(f"✅ 基本邮件发送成功，发送了 {result} 封邮件")
    except Exception as e:
        print(f"❌ 基本邮件发送失败: {str(e)}")

    # 3. 测试验证码邮件发送
    print("\n测试验证码邮件发送...")
    try:
        success = send_verification_code_email('test@example.com', 'register')
        if success:
            print("✅ 验证码邮件发送成功")
        else:
            print("❌ 验证码邮件发送失败")
    except Exception as e:
        print(f"❌ 验证码邮件发送异常: {str(e)}")

    print()


def diagnose_database_connection():
    """诊断数据库连接"""
    print("=== 数据库连接诊断 ===")

    try:
        from django.db import connection
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            result = cursor.fetchone()
            print(f"✅ 数据库连接正常: {result}")
    except Exception as e:
        print(f"❌ 数据库连接失败: {str(e)}")

    print()


def main():
    """主诊断函数"""
    print("开始诊断生产环境问题...\n")

    diagnose_database_connection()
    diagnose_column_issues()
    diagnose_email_issues()

    print("诊断完成！")


if __name__ == '__main__':
    main()
