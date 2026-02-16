"""
查询优化工具模块

提供常用的查询优化功能，包括索引优化、查询缓存、批量操作等
"""

from django.db import models
from django.db.models import Prefetch, Q, Count, F
from django.core.cache import cache
from typing import List, Dict, Any, Optional
import time
import logging


logger = logging.getLogger('query_optimization')


class QueryOptimizer:
    """查询优化器"""

    @staticmethod
    def optimize_blog_queries():
        """
        优化博客查询 - 使用我们新创建的索引
        """
        from apps.blogs.models import BlogPost

        # 使用复合索引优化的查询
        # 1. 按状态和浏览量排序（使用 blogs_status_view_count_idx）
        popular_blogs = BlogPost.objects.filter(
            status='published'
        ).order_by('-view_count', '-created_at')

        # 2. 按作者和创建时间查询（使用 blogs_author_created_idx）
        def user_blogs(user_id): return BlogPost.objects.filter(
            author_id=user_id
        ).order_by('-created_at')

        # 3. 按状态和创建时间查询（使用 blogs_status_created_idx）
        recent_published = BlogPost.objects.filter(
            status='published'
        ).order_by('-created_at')

        # 4. 按发布时间和状态查询（使用 blogs_published_status_idx）
        scheduled_blogs = BlogPost.objects.filter(
            published_at__isnull=False
        ).order_by('-published_at')

        # 5. 按专栏和状态查询（使用 blogs_column_status_idx）
        def column_blogs(column_id): return BlogPost.objects.filter(
            column_id=column_id,
            status='published'
        )

        return {
            'popular_blogs': popular_blogs,
            'user_blogs': user_blogs,
            'recent_published': recent_published,
            'scheduled_blogs': scheduled_blogs,
            'column_blogs': column_blogs
        }

    @staticmethod
    def optimize_user_queries():
        """
        优化用户查询 - 使用我们新创建的索引
        """
        from apps.users.models import User

        # 使用复合索引优化的查询
        # 1. 按用户名和邮箱查询（使用 users_username_email_idx）
        def user_by_username_or_email(username, email): return User.objects.filter(
            Q(username=username) | Q(email=email)
        )

        # 2. 按状态和创建时间查询（使用调整后的索引）
        active_users_recent = User.objects.filter(
            status='active'
        ).order_by('-created_at')

        # 3. 按创建时间和状态查询
        recent_users = User.objects.order_by('-created_at')

        return {
            'user_by_username_or_email': user_by_username_or_email,
            'active_users_recent': active_users_recent,
            'recent_users': recent_users
        }

    @staticmethod
    def optimize_comment_queries():
        """
        优化评论查询 - 使用我们新创建的索引
        """
        from apps.comments.models import Comment

        # 使用复合索引优化的查询
        # 1. 按内容类型和内容ID查询（使用 comments_content_obj_idx）
        def comments_by_content(content_type, content_id): return Comment.objects.filter(
            content_type=content_type,
            content_id=content_id
        )

        # 2. 按父评论和创建时间查询（使用 comments_parent_created_idx）
        def replies_by_parent(parent_id): return Comment.objects.filter(
            parent_id=parent_id
        ).order_by('created_at')

        # 3. 按作者和创建时间查询（使用 comments_user_created_idx）
        def user_comments(user_id): return Comment.objects.filter(
            author_id=user_id
        ).order_by('-created_at')

        # 4. 按状态和创建时间查询（使用 comments_status_created_idx）
        active_comments = Comment.objects.filter(
            status='active'
        ).order_by('-created_at')

        return {
            'comments_by_content': comments_by_content,
            'replies_by_parent': replies_by_parent,
            'user_comments': user_comments,
            'active_comments': active_comments
        }

    @staticmethod
    def optimize_interaction_queries():
        """
        优化互动查询 - 使用我们新创建的索引
        """
        from apps.interactions.models import Like, Follow

        # 使用复合索引优化的查询
        # 1. 按用户、内容类型和内容ID查询点赞（使用 interactions_user_ct_obj_idx）
        def user_likes(user_id): return Like.objects.filter(user_id=user_id)

        # 2. 按内容类型和内容ID查询点赞（使用 interactions_ct_obj_idx）
        def likes_by_content(content_type, content_id): return Like.objects.filter(
            content_type=content_type,
            content_id=content_id
        )

        # 3. 按关注者和被关注者查询（使用 interactions_follower_following_idx）
        def follow_relationship(follower_id, following_id): return Follow.objects.filter(
            follower_id=follower_id,
            following_id=following_id
        )

        # 4. 按被关注者和创建时间查询（使用 interactions_following_created_idx）
        def follows_by_user(following_id): return Follow.objects.filter(
            following_id=following_id
        ).order_by('-created_at')

        return {
            'user_likes': user_likes,
            'likes_by_content': likes_by_content,
            'follow_relationship': follow_relationship,
            'follows_by_user': follows_by_user
        }

    @staticmethod
    def optimize_notification_queries():
        """
        优化通知查询 - 使用我们新创建的索引
        """
        from apps.notifications.models import Notification

        # 使用复合索引优化的查询
        # 1. 按接收者和状态查询（使用 notifications_recipient_read_idx）
        def user_notifications(user_id): return Notification.objects.filter(
            recipient_id=user_id
        ).order_by('-created_at')

        # 2. 按接收者和创建时间查询（使用 notifications_recipient_created_idx）
        def user_recent_notifications(user_id): return Notification.objects.filter(
            recipient_id=user_id
        ).order_by('-created_at')

        # 3. 按通知类型和创建时间查询（使用 notifications_type_created_idx）
        def type_notifications(notification_type): return Notification.objects.filter(
            notification_type=notification_type
        ).order_by('-created_at')

        # 4. 按状态和创建时间查询（使用 notifications_read_created_idx）
        def unread_notifications(user_id): return Notification.objects.filter(
            recipient_id=user_id,
            status='unread'
        ).order_by('-created_at')

        return {
            'user_notifications': user_notifications,
            'user_recent_notifications': user_recent_notifications,
            'type_notifications': type_notifications,
            'unread_notifications': unread_notifications
        }


class IndexOptimizer:
    """索引优化器"""

    @staticmethod
    def get_optimized_filters(model_class, filters: Dict[str, Any]) -> models.QuerySet:
        """
        根据过滤条件获取优化的查询集

        Args:
            model_class: 模型类
            filters: 过滤条件字典

        Returns:
            优化的查询集
        """
        queryset = model_class.objects.all()

        # 根据模型和过滤条件应用最优索引策略
        if model_class.__name__ == 'BlogPost':
            # 对于博客文章，优先使用复合索引
            if 'status' in filters and 'view_count' in filters:
                queryset = queryset.filter(**filters).order_by('-view_count')
            elif 'status' in filters and 'created_at' in filters:
                queryset = queryset.filter(**filters).order_by('-created_at')
            elif 'author_id' in filters and 'created_at' in filters:
                queryset = queryset.filter(**filters).order_by('-created_at')
            elif 'column_id' in filters and 'status' in filters:
                queryset = queryset.filter(**filters)
            else:
                queryset = queryset.filter(**filters)

        elif model_class.__name__ == 'User':
            # 对于用户，优先使用复合索引
            if 'username' in filters and 'email' in filters:
                queryset = queryset.filter(
                    Q(username=filters['username']) | Q(email=filters['email'])
                )
            elif 'status' in filters and 'created_at' in filters:
                queryset = queryset.filter(**filters).order_by('-created_at')
            else:
                queryset = queryset.filter(**filters)

        elif model_class.__name__ == 'Comment':
            # 对于评论，优先使用复合索引
            if 'content_type' in filters and 'content_id' in filters:
                queryset = queryset.filter(**filters)
            elif 'parent_id' in filters and 'created_at' in filters:
                queryset = queryset.filter(**filters).order_by('created_at')
            elif 'author_id' in filters and 'created_at' in filters:
                queryset = queryset.filter(**filters).order_by('-created_at')
            else:
                queryset = queryset.filter(**filters)

        else:
            # 默认过滤
            queryset = queryset.filter(**filters)

        return queryset

    @staticmethod
    def apply_select_related_optimization(queryset, model_relations: List[str]):
        """
        应用select_related优化

        Args:
            queryset: 查询集
            model_relations: 需要预加载的关系列表

        Returns:
            优化的查询集
        """
        for relation in model_relations:
            queryset = queryset.select_related(relation)
        return queryset

    @staticmethod
    def apply_prefetch_related_optimization(queryset, model_relations: List[str]):
        """
        应用prefetch_related优化

        Args:
            queryset: 查询集
            model_relations: 需要预加载的关系列表

        Returns:
            优化的查询集
        """
        for relation in model_relations:
            queryset = queryset.prefetch_related(relation)
        return queryset


class QueryCacheManager:
    """查询缓存管理器"""

    @staticmethod
    def cache_queryset(queryset, cache_key: str, timeout: int = 300):
        """
        缓存查询结果

        Args:
            queryset: 查询集
            cache_key: 缓存键
            timeout: 超时时间（秒）

        Returns:
            查询结果
        """
        cached_result = cache.get(cache_key)
        if cached_result is not None:
            return cached_result

        # 执行查询并缓存结果
        result = list(queryset)
        cache.set(cache_key, result, timeout)
        return result

    @staticmethod
    def invalidate_query_cache(pattern: str):
        """
        使查询缓存失效

        Args:
            pattern: 缓存键模式

        Returns:
            删除的键数量
        """
        # 在Redis后端中，可以使用keys命令查找匹配的键
        # 但这里我们简单返回0，因为Django默认缓存后端不支持模式删除
        try:
            # 如果使用Redis作为缓存后端，可以启用以下代码
            if hasattr(cache, 'delete_pattern'):
                return cache.delete_pattern(pattern)
            else:
                return 0
        except:
            return 0


class BulkOperationOptimizer:
    """批量操作优化器"""

    @staticmethod
    def bulk_create_optimized(model_class, objects: List[models.Model], batch_size: int = 1000):
        """
        优化的批量创建

        Args:
            model_class: 模型类
            objects: 对象列表
            batch_size: 批次大小

        Returns:
            创建的对象数量
        """
        total_created = 0

        for i in range(0, len(objects), batch_size):
            batch = objects[i:i + batch_size]
            created_count = model_class.objects.bulk_create(
                batch, ignore_conflicts=True)
            total_created += len(created_count) if isinstance(
                created_count, list) else len(batch)

        return total_created

    @staticmethod
    def bulk_update_optimized(queryset, fields: List[str], batch_size: int = 1000):
        """
        优化的批量更新

        Args:
            queryset: 查询集
            fields: 要更新的字段列表
            batch_size: 批次大小

        Returns:
            更新的对象数量
        """
        objects = list(queryset)
        total_updated = 0

        for i in range(0, len(objects), batch_size):
            batch = objects[i:i + batch_size]
            updated_count = queryset.model.objects.bulk_update(
                batch, fields, batch_size=batch_size)
            total_updated += updated_count

        return total_updated

    @staticmethod
    def bulk_delete_optimized(queryset, batch_size: int = 1000):
        """
        优化的批量删除

        Args:
            queryset: 查询集
            batch_size: 批次大小

        Returns:
            删除的对象数量
        """
        total_deleted = 0
        pks = list(queryset.values_list('pk', flat=True))

        for i in range(0, len(pks), batch_size):
            batch_pks = pks[i:i + batch_size]
            deleted_count, _ = queryset.model.objects.filter(
                pk__in=batch_pks).delete()
            total_deleted += deleted_count

        return total_deleted


# 初始化全局查询优化组件
query_optimizer = QueryOptimizer()
index_optimizer = IndexOptimizer()
query_cache_manager = QueryCacheManager()
bulk_operation_optimizer = BulkOperationOptimizer()


def optimize_database_queries():
    """
    应用所有数据库查询优化
    """
    logger.info("Applying database query optimizations...")

    # 获取优化的查询构造器
    optimized_blog_queries = query_optimizer.optimize_blog_queries()
    optimized_user_queries = query_optimizer.optimize_user_queries()
    optimized_comment_queries = query_optimizer.optimize_comment_queries()
    optimized_interaction_queries = query_optimizer.optimize_interaction_queries()
    optimized_notification_queries = query_optimizer.optimize_notification_queries()

    # 返回所有优化的查询构造器
    return {
        'blogs': optimized_blog_queries,
        'users': optimized_user_queries,
        'comments': optimized_comment_queries,
        'interactions': optimized_interaction_queries,
        'notifications': optimized_notification_queries
    }


def optimize_blog_list(queryset):
    """
    优化博客列表查询

    Args:
        queryset: 原始查询集

    Returns:
        优化的查询集
    """
    # 应用select_related和prefetch_related优化
    optimized_qs = queryset.select_related('author', 'column').prefetch_related(
        'tags'
    ).order_by('-published_at', '-created_at')

    return optimized_qs


def optimize_blog_detail(queryset):
    """
    优化博客详情查询

    Args:
        queryset: 原始查询集

    Returns:
        优化的查询集
    """
    # 应用select_related和prefetch_related优化
    # 注意：BlogPost模型没有comments关系，应该是comment_set或其他正确的关系名
    optimized_qs = queryset.select_related('author', 'column').prefetch_related(
        'tags'
    )

    return optimized_qs


def optimize_column_list(queryset):
    """
    优化专栏列表查询

    Args:
        queryset: 原始查询集

    Returns:
        优化的查询集
    """
    # 应用select_related和prefetch_related优化
    optimized_qs = queryset.select_related(
        'author').order_by('-subscriber_count', '-created_at')

    return optimized_qs


def optimize_column_detail(queryset):
    """
    优化专栏详情查询

    Args:
        queryset: 原始查询集

    Returns:
        优化的查询集
    """
    # 应用select_related和prefetch_related优化
    optimized_qs = queryset.select_related('author')

    return optimized_qs


def optimize_comment(queryset):
    """
    优化评论查询

    Args:
        queryset: 原始查询集

    Returns:
        优化的查询集
    """
    # 应用select_related和prefetch_related优化
    optimized_qs = queryset.select_related('author').prefetch_related(
        'replies'
    ).order_by('-created_at')

    return optimized_qs


def optimize_question_list(queryset):
    """
    优化问题列表查询

    Args:
        queryset: 原始查询集

    Returns:
        优化的查询集
    """
    # 应用select_related和prefetch_related优化
    optimized_qs = queryset.select_related('author').prefetch_related(
        'tags'
    ).order_by('-created_at')

    return optimized_qs


def optimize_question_detail(queryset):
    """
    优化问题详情查询

    Args:
        queryset: 原始查询集

    Returns:
        优化的查询集
    """
    # 应用select_related和prefetch_related优化
    optimized_qs = queryset.select_related('author').prefetch_related(
        'tags',
        'answers'
    )

    return optimized_qs


def optimize_answer(queryset):
    """
    优化答案查询

    Args:
        queryset: 原始查询集

    Returns:
        优化的查询集
    """
    # 应用select_related和prefetch_related优化
    optimized_qs = queryset.select_related(
        'author', 'question').order_by('-created_at')

    return optimized_qs
