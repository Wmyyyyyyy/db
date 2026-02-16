"""
创建初始热门搜索词数据
"""

import os
import django

# 设置Django环境
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')
django.setup()

from apps.common.models import HotKeyword

def create_hot_keywords():
    """创建初始热门搜索词"""
    
    keywords_data = [
        {'keyword': 'Python', 'count': 5000, 'trend': 'up'},
        {'keyword': 'Vue3', 'count': 3500, 'trend': 'up'},
        {'keyword': 'Django', 'count': 3000, 'trend': 'stable'},
        {'keyword': 'JavaScript', 'count': 2800, 'trend': 'stable'},
        {'keyword': 'React', 'count': 2500, 'trend': 'down'},
        {'keyword': 'TypeScript', 'count': 2200, 'trend': 'up'},
        {'keyword': 'Node.js', 'count': 2000, 'trend': 'stable'},
        {'keyword': 'Docker', 'count': 1800, 'trend': 'up'},
        {'keyword': 'Kubernetes', 'count': 1500, 'trend': 'up'},
        {'keyword': 'Redis', 'count': 1200, 'trend': 'stable'},
    ]
    
    created_count = 0
    updated_count = 0
    
    for data in keywords_data:
        keyword, created = HotKeyword.objects.get_or_create(
            keyword=data['keyword'],
            defaults={
                'count': data['count'],
                'trend': data['trend']
            }
        )
        
        if created:
            created_count += 1
            print(f'✓ 创建热门搜索词: {keyword.keyword} (搜索次数: {keyword.count})')
        else:
            # 更新已存在的关键词
            keyword.count = data['count']
            keyword.trend = data['trend']
            keyword.save()
            updated_count += 1
            print(f'✓ 更新热门搜索词: {keyword.keyword} (搜索次数: {keyword.count})')
    
    print(f'\n总计: 创建 {created_count} 个，更新 {updated_count} 个热门搜索词')


if __name__ == '__main__':
    print('开始创建热门搜索词数据...\n')
    create_hot_keywords()
    print('\n完成！')
