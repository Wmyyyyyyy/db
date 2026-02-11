"""
清理过期邮箱验证码的管理命令
"""
from django.core.management.base import BaseCommand
from django.utils import timezone
from apps.common.models.email_verification import EmailVerificationCode


class Command(BaseCommand):
    help = '清理过期的邮箱验证码'

    def add_arguments(self, parser):
        parser.add_argument(
            '--days',
            type=int,
            default=7,
            help='保留最近多少天的数据（默认7天）'
        )

    def handle(self, *args, **options):
        days = options['days']
        cutoff_date = timezone.now() - timezone.timedelta(days=days)

        # 删除过期的验证码
        deleted_count, _ = EmailVerificationCode.objects.filter(
            created_at__lt=cutoff_date
        ).delete()

        self.stdout.write(
            self.style.SUCCESS(
                f'成功清理 {deleted_count} 条过期的邮箱验证码（{days} 天前的数据）'
            )
        )
