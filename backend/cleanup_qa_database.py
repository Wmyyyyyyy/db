"""
清理问答功能相关的数据库数据

警告：此脚本会永久删除数据，请在执行前备份数据库！

使用方法：
    python cleanup_qa_database.py
"""

import os
import sys
import django

# 设置Django环境
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')
django.setup()

from django.db import connection, transaction
from apps.interactions.models import Like, Collection
from apps.comments.models import Comment
from apps.notifications.models import Notification
from apps.share.models import ShareRecord


def cleanup_qa_data():
    """清理问答相关数据"""
    
    print("=" * 60)
    print("开始清理问答功能相关数据...")
    print("=" * 60)
    
    try:
        with transaction.atomic():
            # 1. 清理点赞数据
            print("\n1. 清理点赞数据...")
            question_likes = Like.objects.filter(content_type='question').count()
            answer_likes = Like.objects.filter(content_type='answer').count()
            Like.objects.filter(content_type__in=['question', 'answer']).delete()
            print(f"   ✓ 删除了 {question_likes} 条问题点赞记录")
            print(f"   ✓ 删除了 {answer_likes} 条答案点赞记录")
            
            # 2. 清理收藏数据
            print("\n2. 清理收藏数据...")
            question_collections = Collection.objects.filter(content_type='question').count()
            answer_collections = Collection.objects.filter(content_type='answer').count()
            Collection.objects.filter(content_type__in=['question', 'answer']).delete()
            print(f"   ✓ 删除了 {question_collections} 条问题收藏记录")
            print(f"   ✓ 删除了 {answer_collections} 条答案收藏记录")
            
            # 3. 清理评论数据
            print("\n3. 清理评论数据...")
            question_comments = Comment.objects.filter(content_type='question').count()
            answer_comments = Comment.objects.filter(content_type='answer').count()
            Comment.objects.filter(content_type__in=['question', 'answer']).delete()
            print(f"   ✓ 删除了 {question_comments} 条问题评论")
            print(f"   ✓ 删除了 {answer_comments} 条答案评论")
            
            # 4. 清理通知数据
            print("\n4. 清理通知数据...")
            question_notifications = Notification.objects.filter(
                content_type__in=['question', 'answer']
            ).count()
            Notification.objects.filter(content_type__in=['question', 'answer']).delete()
            print(f"   ✓ 删除了 {question_notifications} 条问答相关通知")
            
            # 5. 清理分享记录
            print("\n5. 清理分享记录...")
            question_shares = ShareRecord.objects.filter(content_type='question').count()
            ShareRecord.objects.filter(content_type='question').delete()
            print(f"   ✓ 删除了 {question_shares} 条问题分享记录")
            
            # 6. 删除问答相关表
            print("\n6. 删除问答相关数据表...")
            with connection.cursor() as cursor:
                tables_to_drop = [
                    'qa_question_tags',
                    'qa_answer',
                    'qa_question',
                ]
                
                for table in tables_to_drop:
                    try:
                        cursor.execute(f"DROP TABLE IF EXISTS {table} CASCADE;")
                        print(f"   ✓ 删除表: {table}")
                    except Exception as e:
                        print(f"   ⚠ 删除表 {table} 失败: {str(e)}")
            
            print("\n" + "=" * 60)
            print("✓ 问答功能数据清理完成！")
            print("=" * 60)
            
            # 统计信息
            print("\n清理统计：")
            print(f"  - 点赞记录: {question_likes + answer_likes} 条")
            print(f"  - 收藏记录: {question_collections + answer_collections} 条")
            print(f"  - 评论记录: {question_comments + answer_comments} 条")
            print(f"  - 通知记录: {question_notifications} 条")
            print(f"  - 分享记录: {question_shares} 条")
            print(f"  - 数据表: 3 个")
            
    except Exception as e:
        print(f"\n✗ 清理失败: {str(e)}")
        import traceback
        traceback.print_exc()
        sys.exit(1)


def confirm_cleanup():
    """确认是否执行清理"""
    print("\n" + "!" * 60)
    print("警告：此操作将永久删除所有问答功能相关数据！")
    print("!" * 60)
    print("\n将要删除的数据包括：")
    print("  1. 所有问题和答案的点赞记录")
    print("  2. 所有问题和答案的收藏记录")
    print("  3. 所有问题和答案的评论")
    print("  4. 所有问答相关的通知")
    print("  5. 所有问题的分享记录")
    print("  6. qa_question、qa_answer、qa_question_tags 数据表")
    print("\n请确保已经备份数据库！")
    print("\n是否继续？(yes/no): ", end='')
    
    response = input().strip().lower()
    return response == 'yes'


if __name__ == '__main__':
    if confirm_cleanup():
        cleanup_qa_data()
    else:
        print("\n已取消清理操作。")
