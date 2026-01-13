"""
初始化系统专栏的管理命令
"""

from django.core.management.base import BaseCommand
from apps.columns.models import Column


class Command(BaseCommand):
    help = '初始化或修复系统专栏'

    def add_arguments(self, parser):
        parser.add_argument(
            '--force',
            action='store_true',
            help='强制重新创建系统专栏（会删除现有的）',
        )

    def handle(self, *args, **options):
        force = options['force']
        
        system_columns_data = [
            {
                'name': '一阶班',
                'description': '一阶班学习专栏，适合初学者入门传统文化基础知识',
                'is_system': True,
                'is_recommended': True,
                'status': 'active',
            },
            {
                'name': '二阶班',
                'description': '二阶班学习专栏，深入学习传统文化经典著作',
                'is_system': True,
                'is_recommended': True,
                'status': 'active',
            },
            {
                'name': '三阶班',
                'description': '三阶班学习专栏，高级研修与实践应用',
                'is_system': True,
                'is_recommended': True,
                'status': 'active',
            },
            {
                'name': '念书堂',
                'description': '念书堂专栏，分享读书心得与文化感悟',
                'is_system': True,
                'is_recommended': True,
                'status': 'active',
            },
        ]
        
        if force:
            # 删除现有系统专栏
            deleted_count = Column.objects.filter(is_system=True).delete()[0]
            self.stdout.write(
                self.style.WARNING(f'已删除 {deleted_count} 个现有系统专栏')
            )
        
        created_count = 0
        updated_count = 0
        
        for column_data in system_columns_data:
            column, created = Column.objects.get_or_create(
                name=column_data['name'],
                is_system=True,
                defaults=column_data
            )
            
            if created:
                created_count += 1
                self.stdout.write(
                    self.style.SUCCESS(f'✓ 创建系统专栏: {column.name}')
                )
            else:
                # 更新现有专栏的描述和状态
                column.description = column_data['description']
                column.is_recommended = column_data['is_recommended']
                column.status = column_data['status']
                column.save()
                updated_count += 1
                self.stdout.write(
                    self.style.SUCCESS(f'✓ 更新系统专栏: {column.name}')
                )
        
        self.stdout.write(
            self.style.SUCCESS(
                f'\n完成！创建 {created_count} 个，更新 {updated_count} 个系统专栏'
            )
        )
        
        # 显示所有系统专栏
        self.stdout.write('\n当前系统专栏列表:')
        for column in Column.objects.filter(is_system=True):
            self.stdout.write(
                f'  - {column.name} (ID: {column.id}, 文章数: {column.post_count})'
            )
