"""
清理过期操作日志的管理命令

使用方法:
python manage.py cleanup_operation_logs
python manage.py cleanup_operation_logs --days 120  # 保留120天
python manage.py cleanup_operation_logs --dry-run   # 预览模式，不实际删除
"""

from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone
from datetime import timedelta
from apps.admin_panel.models import OperationLog


class Command(BaseCommand):
    help = '清理过期的操作日志记录'
    
    def add_arguments(self, parser):
        parser.add_argument(
            '--days',
            type=int,
            default=90,
            help='保留天数（默认90天）'
        )
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='预览模式，显示将要删除的记录数量但不实际删除'
        )
        parser.add_argument(
            '--batch-size',
            type=int,
            default=1000,
            help='批量删除的大小（默认1000条）'
        )
    
    def handle(self, *args, **options):
        days = options['days']
        dry_run = options['dry_run']
        batch_size = options['batch_size']
        
        # 验证参数
        if days < 1:
            raise CommandError('保留天数必须大于0')
        
        if days < 30:
            self.stdout.write(
                self.style.WARNING(f'警告: 保留天数({days})少于30天，这可能不符合审计要求')
            )
        
        # 计算截止日期
        cutoff_date = timezone.now() - timedelta(days=days)
        
        # 查询过期的日志
        expired_logs = OperationLog.objects.filter(created_at__lt=cutoff_date)
        total_count = expired_logs.count()
        
        if total_count == 0:
            self.stdout.write(
                self.style.SUCCESS(f'没有找到超过{days}天的操作日志记录')
            )
            return
        
        self.stdout.write(f'找到 {total_count} 条超过{days}天的操作日志记录')
        self.stdout.write(f'截止日期: {cutoff_date.strftime("%Y-%m-%d %H:%M:%S")}')
        
        if dry_run:
            self.stdout.write(
                self.style.WARNING('预览模式: 以下记录将被删除（但现在不会实际删除）')
            )
            
            # 显示一些示例记录
            sample_logs = expired_logs.select_related('operator')[:10]
            for log in sample_logs:
                self.stdout.write(
                    f'  - ID: {log.id}, 操作者: {log.operator.username}, '
                    f'操作: {log.action_type}, 时间: {log.created_at.strftime("%Y-%m-%d %H:%M:%S")}'
                )
            
            if total_count > 10:
                self.stdout.write(f'  ... 还有 {total_count - 10} 条记录')
            
            self.stdout.write(
                self.style.SUCCESS(f'预览完成，共 {total_count} 条记录将被删除')
            )
            return
        
        # 确认删除
        if not self._confirm_deletion(total_count, days):
            self.stdout.write('操作已取消')
            return
        
        # 批量删除
        deleted_count = 0
        
        self.stdout.write('开始删除过期日志...')
        
        while True:
            # 获取一批要删除的ID
            batch_ids = list(
                expired_logs.values_list('id', flat=True)[:batch_size]
            )
            
            if not batch_ids:
                break
            
            # 删除这一批记录
            batch_deleted, _ = OperationLog.objects.filter(id__in=batch_ids).delete()
            deleted_count += batch_deleted
            
            self.stdout.write(f'已删除 {deleted_count}/{total_count} 条记录')
        
        self.stdout.write(
            self.style.SUCCESS(f'清理完成！共删除了 {deleted_count} 条过期的操作日志记录')
        )
        
        # 显示剩余记录统计
        remaining_count = OperationLog.objects.count()
        self.stdout.write(f'剩余操作日志记录: {remaining_count} 条')
    
    def _confirm_deletion(self, count, days):
        """
        确认删除操作
        
        Args:
            count: 要删除的记录数
            days: 保留天数
            
        Returns:
            bool: 是否确认删除
        """
        self.stdout.write(
            self.style.WARNING(
                f'即将删除 {count} 条超过{days}天的操作日志记录。'
            )
        )
        self.stdout.write(
            self.style.WARNING(
                '注意: 删除的日志记录无法恢复！'
            )
        )
        
        try:
            confirm = input('确认删除吗？输入 "yes" 继续: ')
            return confirm.lower() == 'yes'
        except KeyboardInterrupt:
            self.stdout.write('\n操作被中断')
            return False