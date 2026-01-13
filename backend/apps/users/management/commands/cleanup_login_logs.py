"""
清理3个月前的登录日志
"""
from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from apps.users.models_login_log import LoginLog


class Command(BaseCommand):
    help = '清理3个月前的登录日志'
    
    def add_arguments(self, parser):
        parser.add_argument(
            '--days',
            type=int,
            default=90,
            help='保留最近N天的日志（默认90天）'
        )
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='模拟运行，不实际删除'
        )
    
    def handle(self, *args, **options):
        days = options['days']
        dry_run = options['dry_run']
        
        # 计算截止日期
        cutoff_date = timezone.now() - timedelta(days=days)
        
        # 查询要删除的日志
        old_logs = LoginLog.objects.filter(login_time__lt=cutoff_date)
        count = old_logs.count()
        
        if count == 0:
            self.stdout.write(self.style.SUCCESS(f'没有需要清理的日志'))
            return
        
        if dry_run:
            self.stdout.write(
                self.style.WARNING(
                    f'[模拟运行] 将删除 {count} 条 {days} 天前的登录日志'
                )
            )
        else:
            # 执行删除
            deleted_count, _ = old_logs.delete()
            self.stdout.write(
                self.style.SUCCESS(
                    f'成功删除 {deleted_count} 条 {days} 天前的登录日志'
                )
            )
