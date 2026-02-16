"""
创建热门标签测试数据
"""

import os
import django

# 设置Django环境
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')
django.setup()

from apps.common.models import Tag

def create_hot_tags():
    """创建热门标签测试数据"""
    
    tags = [
        {'name': 'Python', 'usage_count': 150},
        {'name': 'JavaScript', 'usage_count': 120},
        {'name': 'Vue.js', 'usage_count': 100},
        {'name': 'Django', 'usage_count': 90},
        {'name': 'React', 'usage_count': 85},
        {'name': '前端开发', 'usage_count': 80},
        {'name': '后端开发', 'usage_count': 75},
        {'name': '数据库', 'usage_count': 70},
        {'name': '算法', 'usage_count': 65},
        {'name': '人工智能', 'usage_count': 60},
        {'name': 'Node.js', 'usage_count': 55},
        {'name': 'TypeScript', 'usage_count': 50},
        {'name': 'Docker', 'usage_count': 45},
        {'name': 'Kubernetes', 'usage_count': 40},
        {'name': '微服务', 'usage_count': 35},
        {'name': 'Redis', 'usage_count': 30},
        {'name': 'PostgreSQL', 'usage_count': 28},
        {'name': 'MongoDB', 'usage_count': 25},
        {'name': 'Git', 'usage_count': 22},
        {'name': 'Linux', 'usage_count': 20},
    ]
    
    created_count = 0
    updated_count = 0
    
    for tag_data in tags:
        tag, created = Tag.objects.get_or_create(
            name=tag_data['name'],
            defaults={'usage_count': tag_data['usage_count']}
        )
        
        if created:
            created_count += 1
            print(f'✓ 创建标签: {tag.name} (使用次数: {tag.usage_count})')
        else:
            # 更新使用次数
            if tag.usage_count < tag_data['usage_count']:
                tag.usage_count = tag_data['usage_count']
                tag.save()
                updated_count += 1
                print(f'↻ 更新标签: {tag.name} (使用次数: {tag.usage_count})')
            else:
                print(f'- 标签已存在: {tag.name} (使用次数: {tag.usage_count})')
    
    print(f'\n完成！创建 {created_count} 个标签，更新 {updated_count} 个标签')
    print(f'总标签数: {Tag.objects.count()}')

if __name__ == '__main__':
    print('开始创建热门标签...\n')
    create_hot_tags()
