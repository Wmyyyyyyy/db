"""
更新专栏统计数据的管理命令
"""

from django.core.management.base import BaseCommand
from django.db.models import Count, Q
from apps.columns.models import Column
from apps.blogs.models import BlogPost


class Command(BaseCommand):
    help = '更新所有专栏的统计数据（文章数、订阅数）'

    def handle(self, *args, **options):
        self.stdout.write('开始更新专栏统计数据...')
        
        # 获取所有专栏
        columns = Column.objects.filter(status='active')
        total = columns.count()
        updated = 0
        
        for column in columns:
            # 计算已发布的文章数
            post_count = BlogPost.objects.filter(
                column=column,
                status='published'
            ).count()
            
            # 更新专栏
            if column.post_count != post_count:
                column.post_count = post_count
                column.save(update_fields=['post_count'])
                updated += 1
                self.stdout.write(
                    f'更新专栏 "{column.name}": post_count={post_count}'
                )
        
        self.stdout.write(
            self.style.SUCCESS(
                f'完成！共处理 {total} 个专栏，更新了 {updated} 个专栏的统计数据。'
            )
        )
