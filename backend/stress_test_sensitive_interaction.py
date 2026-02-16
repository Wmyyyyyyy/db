"""
敏感词和交互功能压力测试脚本

测试内容：
1. 敏感词检测功能
2. 点赞、评论、收藏功能
3. 验证通知是否正确创建
"""
import os
import sys
import django
import random
import time
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor, as_completed
from threading import Lock

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')
django.setup()

from django.db import transaction
from django.contrib.auth import get_user_model
from apps.blogs.models import BlogPost
from apps.comments.models import Comment
from apps.interactions.models import Like, Collection, Follow
from apps.notifications.models import Notification
from apps.common.security_utils import TextModerationService
from apps.common.sensitive_word_service import sensitive_word_service

User = get_user_model()

print_lock = Lock()


def log(message):
    with print_lock:
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {message}")


class StressTestResult:
    def __init__(self):
        self.total_tests = 0
        self.success_count = 0
        self.failure_count = 0
        self.notifications_created = 0
        self.sensitive_words_detected = 0
        self.errors = []
        self.lock = Lock()
    
    def add_success(self):
        with self.lock:
            self.success_count += 1
            self.total_tests += 1
    
    def add_failure(self, error):
        with self.lock:
            self.failure_count += 1
            self.total_tests += 1
            self.errors.append(str(error)[:200])
    
    def add_notification(self):
        with self.lock:
            self.notifications_created += 1
    
    def add_sensitive_word(self):
        with self.lock:
            self.sensitive_words_detected += 1
    
    def summary(self):
        return {
            'total': self.total_tests,
            'success': self.success_count,
            'failure': self.failure_count,
            'notifications': self.notifications_created,
            'sensitive_detected': self.sensitive_words_detected,
            'error_rate': f"{(self.failure_count / max(self.total_tests, 1)) * 100:.2f}%"
        }


result = StressTestResult()


def get_test_users():
    users = list(User.objects.filter(status='active')[:10])
    if len(users) < 2:
        test_user, _ = User.objects.get_or_create(
            username='stress_test_user',
            defaults={
                'email': 'stress@test.com',
                'status': 'active'
            }
        )
        users = [test_user]
    return users


def get_test_blogs():
    blogs = list(BlogPost.objects.filter(status='published')[:20])
    return blogs


SENSITIVE_TEST_WORDS = [
    '测试敏感词法轮功',
    '正常内容测试',
    '包含六四的内容',
    '这是一篇技术文章',
    '反政府言论测试',
    'Python编程教程',
    '台独分裂势力',
    'Django框架学习',
    '暴力恐怖主义',
    'Vue.js前端开发',
    '色情低俗内容',
    'React组件设计',
    '赌博诈骗信息',
    'Node.js后端开发',
    'ISIS恐怖组织',
    'Spring Boot框架',
    '颠覆国家政权',
    'MySQL数据库优化',
    '分裂国家领土',
    'Redis缓存应用',
]

NORMAL_TEST_WORDS = [
    '这是一篇关于Python编程的技术文章',
    'Django是一个优秀的Web框架',
    'Vue.js是流行的前端框架',
    '今天天气很好，适合出门散步',
    '学习编程需要坚持不懈的努力',
    '数据库优化是后端开发的重要技能',
    '前端开发需要掌握HTML、CSS和JavaScript',
    'RESTful API设计原则',
    '微服务架构的优势和挑战',
    '代码重构的最佳实践',
]


def test_sensitive_word_detection(thread_id):
    """测试敏感词检测功能"""
    log(f"[线程{thread_id}] 开始敏感词检测测试...")
    
    test_words = SENSITIVE_TEST_WORDS + NORMAL_TEST_WORDS
    random.shuffle(test_words)
    
    moderation_service = TextModerationService()
    
    for i, text in enumerate(test_words[:5]):
        try:
            start_time = time.time()
            detected = sensitive_word_service.contains(text)
            elapsed = (time.time() - start_time) * 1000
            
            if detected:
                result.add_sensitive_word()
                log(f"[线程{thread_id}] 检测到敏感词: '{text[:20]}...' - 耗时: {elapsed:.2f}ms")
            else:
                log(f"[线程{thread_id}] 内容正常: '{text[:20]}...' - 耗时: {elapsed:.2f}ms")
            
            moderation_result = moderation_service.moderate_content(text)
            result.add_success()
            
        except Exception as e:
            result.add_failure(e)
            log(f"[线程{thread_id}] 敏感词检测失败: {e}")


def test_like_function(thread_id, users, blogs):
    """测试点赞功能和通知"""
    log(f"[线程{thread_id}] 开始点赞功能测试...")
    
    if not users or not blogs:
        log(f"[线程{thread_id}] 缺少测试用户或博客")
        return
    
    user = random.choice(users)
    blog = random.choice(blogs)
    
    try:
        with transaction.atomic():
            existing_like = Like.objects.filter(
                user=user,
                content_type='blog',
                content_id=blog.id
            ).first()
            
            if existing_like:
                existing_like.delete()
                BlogPost.objects.filter(id=blog.id).update(
                    like_count=max(0, blog.like_count - 1)
                )
                log(f"[线程{thread_id}] 取消点赞: 博客ID={blog.id}")
            else:
                Like.objects.create(
                    user=user,
                    content_type='blog',
                    content_id=blog.id
                )
                BlogPost.objects.filter(id=blog.id).update(
                    like_count=blog.like_count + 1
                )
                log(f"[线程{thread_id}] 点赞成功: 博客ID={blog.id}")
                
                if blog.author.id != user.id:
                    from apps.notifications.utils import create_like_notification
                    create_like_notification(
                        recipient=blog.author,
                        sender=user,
                        content_type='blog',
                        content_title=blog.title,
                        content_id=blog.id
                    )
                    result.add_notification()
                    log(f"[线程{thread_id}] 点赞通知已创建")
            
            result.add_success()
            
    except Exception as e:
        result.add_failure(e)
        log(f"[线程{thread_id}] 点赞测试失败: {e}")


def test_comment_function(thread_id, users, blogs):
    """测试评论功能和通知"""
    log(f"[线程{thread_id}] 开始评论功能测试...")
    
    if not users or not blogs:
        log(f"[线程{thread_id}] 缺少测试用户或博客")
        return
    
    user = random.choice(users)
    blog = random.choice(blogs)
    
    test_comments = [
        '这是一条测试评论',
        '文章写得很好！',
        '学习了，感谢分享',
        '期待更多精彩内容',
        '这个观点很有见地',
    ]
    
    content = random.choice(test_comments)
    
    try:
        with transaction.atomic():
            comment = Comment.objects.create(
                author=user,
                content_type='blog',
                content_id=blog.id,
                content=content,
                status='active'
            )
            
            BlogPost.objects.filter(id=blog.id).update(
                comment_count=blog.comment_count + 1
            )
            
            log(f"[线程{thread_id}] 评论成功: 博客ID={blog.id}, 内容: '{content[:20]}...'")
            
            if blog.author.id != user.id:
                from apps.notifications.utils import create_comment_notification
                create_comment_notification(
                    recipient=blog.author,
                    sender=user,
                    content_type='blog',
                    content_title=blog.title,
                    content_id=blog.id
                )
                result.add_notification()
                log(f"[线程{thread_id}] 评论通知已创建")
            
            result.add_success()
            
    except Exception as e:
        result.add_failure(e)
        log(f"[线程{thread_id}] 评论测试失败: {e}")


def test_collection_function(thread_id, users, blogs):
    """测试收藏功能"""
    log(f"[线程{thread_id}] 开始收藏功能测试...")
    
    if not users or not blogs:
        log(f"[线程{thread_id}] 缺少测试用户或博客")
        return
    
    user = random.choice(users)
    blog = random.choice(blogs)
    
    try:
        with transaction.atomic():
            existing_collection = Collection.objects.filter(
                user=user,
                content_type='blog',
                content_id=blog.id
            ).first()
            
            if existing_collection:
                existing_collection.delete()
                BlogPost.objects.filter(id=blog.id).update(
                    collection_count=max(0, blog.collection_count - 1)
                )
                log(f"[线程{thread_id}] 取消收藏: 博客ID={blog.id}")
            else:
                Collection.objects.create(
                    user=user,
                    content_type='blog',
                    content_id=blog.id
                )
                BlogPost.objects.filter(id=blog.id).update(
                    collection_count=blog.collection_count + 1
                )
                log(f"[线程{thread_id}] 收藏成功: 博客ID={blog.id}")
            
            result.add_success()
            
    except Exception as e:
        result.add_failure(e)
        log(f"[线程{thread_id}] 收藏测试失败: {e}")


def test_follow_function(thread_id, users):
    """测试关注功能和通知"""
    log(f"[线程{thread_id}] 开始关注功能测试...")
    
    if len(users) < 2:
        log(f"[线程{thread_id}] 缺少测试用户")
        return
    
    user1, user2 = random.sample(users, 2)
    
    try:
        with transaction.atomic():
            existing_follow = Follow.objects.filter(
                follower=user1,
                following=user2
            ).first()
            
            if existing_follow:
                existing_follow.delete()
                log(f"[线程{thread_id}] 取消关注: {user1.username} -> {user2.username}")
            else:
                Follow.objects.create(
                    follower=user1,
                    following=user2
                )
                log(f"[线程{thread_id}] 关注成功: {user1.username} -> {user2.username}")
                
                from apps.notifications.utils import create_follow_notification
                create_follow_notification(
                    recipient=user2,
                    sender=user1
                )
                result.add_notification()
                log(f"[线程{thread_id}] 关注通知已创建")
            
            result.add_success()
            
    except Exception as e:
        result.add_failure(e)
        log(f"[线程{thread_id}] 关注测试失败: {e}")


def test_reply_function(thread_id, users, blogs):
    """测试回复功能和回复通知"""
    log(f"[线程{thread_id}] 开始回复功能测试...")
    
    if not users or not blogs:
        log(f"[线程{thread_id}] 缺少测试用户或博客")
        return
    
    user = random.choice(users)
    blog = random.choice(blogs)
    
    existing_comments = list(Comment.objects.filter(
        content_type='blog',
        content_id=blog.id,
        status='active'
    )[:5])
    
    if not existing_comments:
        parent_comment = Comment.objects.create(
            author=random.choice(users),
            content_type='blog',
            content_id=blog.id,
            content='这是一条父评论，用于测试回复功能',
            status='active'
        )
        existing_comments = [parent_comment]
    
    parent_comment = random.choice(existing_comments)
    
    test_replies = [
        '感谢你的评论！',
        '我同意你的观点',
        '有道理，学习了',
        '补充一点...',
        '这个说法不太准确',
    ]
    
    reply_content = random.choice(test_replies)
    
    try:
        with transaction.atomic():
            reply = Comment.objects.create(
                author=user,
                content_type='blog',
                content_id=blog.id,
                parent_id=parent_comment.id,
                content=reply_content,
                status='active'
            )
            
            log(f"[线程{thread_id}] 回复成功: 评论ID={parent_comment.id}, 回复内容: '{reply_content[:20]}...'")
            
            if parent_comment.author.id != user.id:
                from apps.notifications.utils import create_reply_notification
                create_reply_notification(
                    recipient=parent_comment.author,
                    sender=user,
                    comment_content=reply_content,
                    content_type='blog',
                    content_id=blog.id
                )
                result.add_notification()
                log(f"[线程{thread_id}] 回复通知已创建")
            
            result.add_success()
            
    except Exception as e:
        result.add_failure(e)
        log(f"[线程{thread_id}] 回复测试失败: {e}")


def verify_notifications():
    """验证通知是否正确创建"""
    log("\n========== 验证通知 ==========")
    
    total_notifications = Notification.objects.count()
    like_notifications = Notification.objects.filter(notification_type='like').count()
    comment_notifications = Notification.objects.filter(notification_type='comment').count()
    reply_notifications = Notification.objects.filter(notification_type='reply').count()
    follow_notifications = Notification.objects.filter(notification_type='follow').count()
    
    log(f"通知总数: {total_notifications}")
    log(f"点赞通知: {like_notifications}")
    log(f"评论通知: {comment_notifications}")
    log(f"回复通知: {reply_notifications}")
    log(f"关注通知: {follow_notifications}")
    
    return {
        'total': total_notifications,
        'like': like_notifications,
        'comment': comment_notifications,
        'reply': reply_notifications,
        'follow': follow_notifications
    }


def run_stress_test(num_threads=5, iterations=3):
    """运行压力测试"""
    log("=" * 60)
    log("开始压力测试")
    log("=" * 60)
    
    users = get_test_users()
    blogs = get_test_blogs()
    
    log(f"测试用户数: {len(users)}")
    log(f"测试博客数: {len(blogs)}")
    log(f"并发线程数: {num_threads}")
    log(f"迭代次数: {iterations}")
    log("")
    
    notification_before = verify_notifications()
    
    start_time = time.time()
    
    for iteration in range(iterations):
        log(f"\n----- 迭代 {iteration + 1}/{iterations} -----")
        
        for thread_id in range(num_threads):
            test_sensitive_word_detection(thread_id)
            test_like_function(thread_id, users, blogs)
            test_comment_function(thread_id, users, blogs)
            test_reply_function(thread_id, users, blogs)
            test_collection_function(thread_id, users, blogs)
            test_follow_function(thread_id, users)
            time.sleep(0.1)
    
    elapsed_time = time.time() - start_time
    
    log("\n" + "=" * 60)
    log("压力测试完成")
    log("=" * 60)
    
    notification_after = verify_notifications()
    
    log("\n========== 测试结果 ==========")
    summary = result.summary()
    log(f"总测试数: {summary['total']}")
    log(f"成功数: {summary['success']}")
    log(f"失败数: {summary['failure']}")
    log(f"错误率: {summary['error_rate']}")
    log(f"敏感词检测数: {summary['sensitive_detected']}")
    log(f"测试中创建的通知: {summary['notifications']}")
    log(f"总耗时: {elapsed_time:.2f}秒")
    
    log("\n========== 通知变化 ==========")
    log(f"点赞通知新增: {notification_after['like'] - notification_before['like']}")
    log(f"评论通知新增: {notification_after['comment'] - notification_before['comment']}")
    log(f"回复通知新增: {notification_after['reply'] - notification_before['reply']}")
    log(f"关注通知新增: {notification_after['follow'] - notification_before['follow']}")
    
    if result.errors:
        log("\n========== 错误详情 ==========")
        for i, error in enumerate(result.errors[:10]):
            log(f"错误{i+1}: {error}")
    
    return summary


if __name__ == '__main__':
    import argparse
    
    parser = argparse.ArgumentParser(description='敏感词和交互功能压力测试')
    parser.add_argument('--threads', type=int, default=5, help='并发线程数')
    parser.add_argument('--iterations', type=int, default=3, help='迭代次数')
    
    args = parser.parse_args()
    
    run_stress_test(num_threads=args.threads, iterations=args.iterations)
