"""
缓存工具模块

提供常用的缓存功能，包括热门文章、用户信息、标签列表等的缓存
以及缓存性能监控和智能缓存策略
"""

import time
import logging
from django.core.cache import cache
from django.conf import settings
import json

logger = logging.getLogger('cache_utils')


class CachePerformanceMonitor:
    """缓存性能监控器"""

    @staticmethod
    def monitor_cache_operation(operation_func, *args, **kwargs):
        """
        监控缓存操作性能

        Args:
            operation_func: 缓存操作函数
            *args: 位置参数
            **kwargs: 关键字参数

        Returns:
            tuple: (操作结果, 执行时间, 是否命中)
        """
        start_time = time.time()
        try:
            result = operation_func(*args, **kwargs)
            execution_time = time.time() - start_time

            # 判断是否是get操作且命中
            is_hit = False
            if operation_func.__name__ == 'get' and result is not None:
                is_hit = True

            # 记录慢操作（超过50ms）
            if execution_time > 0.05:
                logger.warning(
                    f'Slow cache operation: {operation_func.__name__} took {execution_time:.3f}s',
                    extra={
                        'operation': operation_func.__name__,
                        'execution_time': execution_time,
                        'hit': is_hit
                    }
                )

            return result, execution_time, is_hit
        except Exception as e:
            execution_time = time.time() - start_time
            logger.error(
                f'Cache operation failed: {operation_func.__name__} after {execution_time:.3f}s',
                extra={
                    'operation': operation_func.__name__,
                    'execution_time': execution_time,
                    'error': str(e)
                }
            )
            raise


class SmartCacheManager:
    """智能缓存管理器 - 带预热和失效策略"""

    # 缓存统计
    hit_count = 0
    miss_count = 0

    @classmethod
    def get_hit_rate(cls):
        """获取缓存命中率"""
        total = cls.hit_count + cls.miss_count
        if total == 0:
            return 0
        return cls.hit_count / total

    @classmethod
    def reset_stats(cls):
        """重置统计"""
        cls.hit_count = 0
        cls.miss_count = 0

    @staticmethod
    def get_with_warm_up(key, fallback_func, timeout=None, warm_up_threshold=0.7):
        """
        带预热的缓存获取

        Args:
            key: 缓存键
            fallback_func: 缓存未命中时的回调函数
            timeout: 过期时间
            warm_up_threshold: 预热阈值（命中率低于此值时触发预热）
        """
        # 先尝试获取缓存
        cached_value = CacheManager.get(key)

        if cached_value is not None:
            SmartCacheManager.hit_count += 1
            return cached_value

        SmartCacheManager.miss_count += 1

        # 计算当前命中率
        total_requests = SmartCacheManager.hit_count + SmartCacheManager.miss_count
        if total_requests > 0:
            hit_rate = SmartCacheManager.hit_count / total_requests
        else:
            hit_rate = 1.0

        # 缓存未命中，执行回调函数
        try:
            fresh_value = fallback_func()
            CacheManager.set(key, fresh_value, timeout)

            # 如果命中率低于阈值，触发预热
            if hit_rate < warm_up_threshold:
                SmartCacheManager._trigger_warm_up(key, fresh_value)

            return fresh_value
        except Exception as e:
            logger.error(f'Cache warm-up failed for key {key}: {e}')
            raise

    @staticmethod
    def _trigger_warm_up(key, value):
        """
        触发缓存预热

        Args:
            key: 缓存键
            value: 缓存值
        """
        # 启动后台线程进行缓存预热
        import threading
        warm_up_thread = threading.Thread(
            target=SmartCacheManager._perform_warm_up, args=(key, value))
        warm_up_thread.daemon = True
        warm_up_thread.start()

    @staticmethod
    def _perform_warm_up(key, value):
        """
        执行缓存预热操作

        Args:
            key: 缓存键
            value: 缓存值
        """
        # 预热相关的缓存键
        related_keys = SmartCacheManager._get_related_keys(key, value)
        for related_key in related_keys:
            try:
                # 对相关键执行预热操作
                related_value = SmartCacheManager._get_related_value(
                    related_key, value)
                if related_value is not None:
                    CacheManager.set(related_key, related_value)
            except Exception as e:
                logger.error(
                    f'Failed to warm up related key {related_key}: {e}')

    @staticmethod
    def _get_related_keys(key, value):
        """
        根据原始键和值获取相关的缓存键

        Args:
            key: 原始缓存键
            value: 原始缓存值

        Returns:
            list: 相关缓存键列表
        """
        related_keys = []

        # 根据键的类型生成相关键
        if key.startswith('blog_detail:'):
            # 博客详情变化时，预热相关缓存
            blog_id = key.split(':')[-1]
            related_keys.extend([
                f'hot_blogs:10',
                f'user_stats:{value.get("author_id")}' if isinstance(
                    value, dict) and 'author_id' in value else None
            ])
        elif key.startswith('user_info:'):
            # 用户信息变化时，预热相关缓存
            user_id = key.split(':')[-1]
            related_keys.extend([
                f'user_stats:{user_id}',
                f'hot_blogs:5'
            ])
        elif key.startswith('question_detail:'):
            # 问题详情变化时，预热相关缓存
            question_id = key.split(':')[-1]
            related_keys.extend([
                f'hot_questions:10',
                f'user_stats:{value.get("author_id")}' if isinstance(
                    value, dict) and 'author_id' in value else None
            ])

        # 过滤掉None值
        return [k for k in related_keys if k is not None] if related_keys else []

    @staticmethod
    def _get_related_value(related_key, original_value):
        """
        根据相关键和原始值获取相关值

        Args:
            related_key: 相关缓存键
            original_value: 原始缓存值

        Returns:
            相关缓存值
        """
        # 这里可以实现复杂的预热逻辑
        # 例如，根据原始值计算相关的缓存值
        # 当前简单返回占位符值，实际应用中应实现具体逻辑
        if related_key.startswith('hot_blogs:'):
            # 返回更新后的热门博客列表
            try:
                from apps.blogs.models import BlogPost
                limit = related_key.split(':')[-1]
                try:
                    limit = int(limit)
                except ValueError:
                    limit = 10

                hot_blogs = BlogPost.objects.filter(status='published').order_by(
                    '-view_count', '-created_at')[:limit]
                return [{'id': blog.id, 'title': blog.title, 'view_count': blog.view_count} for blog in hot_blogs]
            except ImportError:
                pass

        return original_value

    @staticmethod
    def invalidate_dependent_caches(base_key_pattern):
        """
        使相关缓存失效

        Args:
            base_key_pattern: 基础键模式
        """
        # 预定义的相关缓存模式
        dependent_patterns = {
            'blog_detail:*': ['hot_blogs:*', 'user_stats:*'],
            'user_stats:*': ['recommended_columns:*'],
            'tag_list:*': ['hot_tags:*'],
        }

        patterns_to_delete = dependent_patterns.get(base_key_pattern, [])
        deleted_count = 0

        for pattern in patterns_to_delete:
            deleted_count += CacheManager.delete_pattern(pattern)

        logger.info(
            f'Invalidated {deleted_count} dependent cache entries for {base_key_pattern}')
        return deleted_count


class CacheKeys:
    """缓存键常量"""

    # 热门文章
    HOT_BLOGS = 'hot_blogs:{limit}'
    HOT_BLOGS_TTL = 300  # 5分钟

    # 用户信息
    USER_INFO = 'user_info:{user_id}'
    USER_INFO_TTL = 600  # 10分钟

    # 用户统计
    USER_STATS = 'user_stats:{user_id}'
    USER_STATS_TTL = 300  # 5分钟

    # 标签列表
    TAG_LIST = 'tag_list:{sort}:{limit}'
    TAG_LIST_TTL = 600  # 10分钟

    # 热门标签
    HOT_TAGS = 'hot_tags:{limit}'
    HOT_TAGS_TTL = 600  # 10分钟

    # 推荐专栏
    RECOMMENDED_COLUMNS = 'recommended_columns:{limit}'
    RECOMMENDED_COLUMNS_TTL = 600  # 10分钟

    # 系统配置
    SYSTEM_CONFIG = 'system_config:{key}'
    SYSTEM_CONFIG_TTL = 3600  # 1小时

    # 公告列表
    ACTIVE_ANNOUNCEMENTS = 'active_announcements'
    ACTIVE_ANNOUNCEMENTS_TTL = 300  # 5分钟

    # 博客详情
    BLOG_DETAIL = 'blog_detail:{blog_id}'
    BLOG_DETAIL_TTL = 300  # 5分钟

    # 问题详情
    QUESTION_DETAIL = 'question_detail:{question_id}'
    QUESTION_DETAIL_TTL = 300  # 5分钟


class CacheManager:
    """缓存管理器"""

    @staticmethod
    def get(key, default=None):
        """
        获取缓存

        Args:
            key: 缓存键
            default: 默认值

        Returns:
            缓存值或默认值
        """
        try:
            value = cache.get(key, default)
            return value
        except Exception as e:
            print(f"Cache get error: {e}")
            return default

    @staticmethod
    def set(key, value, timeout=None):
        """
        设置缓存

        Args:
            key: 缓存键
            value: 缓存值
            timeout: 过期时间（秒）

        Returns:
            是否成功
        """
        try:
            cache.set(key, value, timeout)
            return True
        except Exception as e:
            print(f"Cache set error: {e}")
            return False

    @staticmethod
    def delete(key):
        """
        删除缓存

        Args:
            key: 缓存键

        Returns:
            是否成功
        """
        try:
            cache.delete(key)
            return True
        except Exception as e:
            print(f"Cache delete error: {e}")
            return False

    @staticmethod
    def delete_pattern(pattern):
        """
        删除匹配模式的所有缓存

        Args:
            pattern: 缓存键模式（支持通配符*）

        Returns:
            删除的键数量
        """
        try:
            # 注意：这个功能需要 Redis 后端支持
            # 对于其他缓存后端，可能需要不同的实现
            if hasattr(cache, 'delete_pattern'):
                return cache.delete_pattern(pattern)
            else:
                # 如果不支持 delete_pattern，返回 0
                return 0
        except Exception as e:
            print(f"Cache delete_pattern error: {e}")
            return 0

    @staticmethod
    def clear():
        """
        清空所有缓存

        Returns:
            是否成功
        """
        try:
            cache.clear()
            return True
        except Exception as e:
            print(f"Cache clear error: {e}")
            return False


class HotBlogsCache:
    """热门文章缓存"""

    @staticmethod
    def get(limit=10):
        """
        获取热门文章

        Args:
            limit: 数量限制

        Returns:
            热门文章列表
        """
        key = CacheKeys.HOT_BLOGS.format(limit=limit)
        return CacheManager.get(key)

    @staticmethod
    def set(blogs, limit=10):
        """
        设置热门文章缓存

        Args:
            blogs: 文章列表
            limit: 数量限制

        Returns:
            是否成功
        """
        key = CacheKeys.HOT_BLOGS.format(limit=limit)
        return CacheManager.set(key, blogs, CacheKeys.HOT_BLOGS_TTL)

    @staticmethod
    def invalidate():
        """
        使热门文章缓存失效

        Returns:
            删除的键数量
        """
        return CacheManager.delete_pattern('hot_blogs:*')


class UserInfoCache:
    """用户信息缓存"""

    @staticmethod
    def get(user_id):
        """
        获取用户信息

        Args:
            user_id: 用户ID

        Returns:
            用户信息字典
        """
        key = CacheKeys.USER_INFO.format(user_id=user_id)
        return CacheManager.get(key)

    @staticmethod
    def set(user_id, user_info):
        """
        设置用户信息缓存

        Args:
            user_id: 用户ID
            user_info: 用户信息字典

        Returns:
            是否成功
        """
        key = CacheKeys.USER_INFO.format(user_id=user_id)
        return CacheManager.set(key, user_info, CacheKeys.USER_INFO_TTL)

    @staticmethod
    def invalidate(user_id):
        """
        使用户信息缓存失效

        Args:
            user_id: 用户ID

        Returns:
            是否成功
        """
        key = CacheKeys.USER_INFO.format(user_id=user_id)
        return CacheManager.delete(key)


class UserStatsCache:
    """用户统计缓存"""

    @staticmethod
    def get(user_id):
        """
        获取用户统计信息

        Args:
            user_id: 用户ID

        Returns:
            统计信息字典
        """
        key = CacheKeys.USER_STATS.format(user_id=user_id)
        return CacheManager.get(key)

    @staticmethod
    def set(user_id, stats):
        """
        设置用户统计缓存

        Args:
            user_id: 用户ID
            stats: 统计信息字典

        Returns:
            是否成功
        """
        key = CacheKeys.USER_STATS.format(user_id=user_id)
        return CacheManager.set(key, stats, CacheKeys.USER_STATS_TTL)

    @staticmethod
    def invalidate(user_id):
        """
        使用户统计缓存失效

        Args:
            user_id: 用户ID

        Returns:
            是否成功
        """
        key = CacheKeys.USER_STATS.format(user_id=user_id)
        return CacheManager.delete(key)


class TagListCache:
    """标签列表缓存"""

    @staticmethod
    def get(sort='popular', limit=50):
        """
        获取标签列表

        Args:
            sort: 排序方式
            limit: 数量限制

        Returns:
            标签列表
        """
        key = CacheKeys.TAG_LIST.format(sort=sort, limit=limit)
        return CacheManager.get(key)

    @staticmethod
    def set(tags, sort='popular', limit=50):
        """
        设置标签列表缓存

        Args:
            tags: 标签列表
            sort: 排序方式
            limit: 数量限制

        Returns:
            是否成功
        """
        key = CacheKeys.TAG_LIST.format(sort=sort, limit=limit)
        return CacheManager.set(key, tags, CacheKeys.TAG_LIST_TTL)

    @staticmethod
    def invalidate():
        """
        使标签列表缓存失效

        Returns:
            删除的键数量
        """
        return CacheManager.delete_pattern('tag_list:*')


class HotTagsCache:
    """热门标签缓存"""

    @staticmethod
    def get(limit=20):
        """
        获取热门标签

        Args:
            limit: 数量限制

        Returns:
            热门标签列表
        """
        key = CacheKeys.HOT_TAGS.format(limit=limit)
        return CacheManager.get(key)

    @staticmethod
    def set(tags, limit=20):
        """
        设置热门标签缓存

        Args:
            tags: 标签列表
            limit: 数量限制

        Returns:
            是否成功
        """
        key = CacheKeys.HOT_TAGS.format(limit=limit)
        return CacheManager.set(key, tags, CacheKeys.HOT_TAGS_TTL)

    @staticmethod
    def invalidate():
        """
        使热门标签缓存失效

        Returns:
            删除的键数量
        """
        return CacheManager.delete_pattern('hot_tags:*')


class RecommendedColumnsCache:
    """推荐专栏缓存"""

    @staticmethod
    def get(limit=10):
        """
        获取推荐专栏

        Args:
            limit: 数量限制

        Returns:
            推荐专栏列表
        """
        key = CacheKeys.RECOMMENDED_COLUMNS.format(limit=limit)
        return CacheManager.get(key)

    @staticmethod
    def set(columns, limit=10):
        """
        设置推荐专栏缓存

        Args:
            columns: 专栏列表
            limit: 数量限制

        Returns:
            是否成功
        """
        key = CacheKeys.RECOMMENDED_COLUMNS.format(limit=limit)
        return CacheManager.set(key, columns, CacheKeys.RECOMMENDED_COLUMNS_TTL)

    @staticmethod
    def invalidate():
        """
        使推荐专栏缓存失效

        Returns:
            删除的键数量
        """
        return CacheManager.delete_pattern('recommended_columns:*')


class SystemConfigCache:
    """系统配置缓存"""

    @staticmethod
    def get(config_key):
        """
        获取系统配置

        Args:
            config_key: 配置键

        Returns:
            配置值
        """
        key = CacheKeys.SYSTEM_CONFIG.format(key=config_key)
        return CacheManager.get(key)

    @staticmethod
    def set(config_key, config_value):
        """
        设置系统配置缓存

        Args:
            config_key: 配置键
            config_value: 配置值

        Returns:
            是否成功
        """
        key = CacheKeys.SYSTEM_CONFIG.format(key=config_key)
        return CacheManager.set(key, config_value, CacheKeys.SYSTEM_CONFIG_TTL)

    @staticmethod
    def invalidate(config_key=None):
        """
        使系统配置缓存失效

        Args:
            config_key: 配置键（如果为None，则清除所有配置缓存）

        Returns:
            是否成功或删除的键数量
        """
        if config_key:
            key = CacheKeys.SYSTEM_CONFIG.format(key=config_key)
            return CacheManager.delete(key)
        else:
            return CacheManager.delete_pattern('system_config:*')


class AnnouncementsCache:
    """公告缓存"""

    @staticmethod
    def get():
        """
        获取有效公告列表

        Returns:
            公告列表
        """
        key = CacheKeys.ACTIVE_ANNOUNCEMENTS
        return CacheManager.get(key)

    @staticmethod
    def set(announcements):
        """
        设置公告缓存

        Args:
            announcements: 公告列表

        Returns:
            是否成功
        """
        key = CacheKeys.ACTIVE_ANNOUNCEMENTS
        return CacheManager.set(key, announcements, CacheKeys.ACTIVE_ANNOUNCEMENTS_TTL)

    @staticmethod
    def invalidate():
        """
        使公告缓存失效

        Returns:
            是否成功
        """
        key = CacheKeys.ACTIVE_ANNOUNCEMENTS
        return CacheManager.delete(key)


class BlogDetailCache:
    """博客详情缓存"""

    @staticmethod
    def get(blog_id):
        """
        获取博客详情

        Args:
            blog_id: 博客ID

        Returns:
            博客详情字典
        """
        key = CacheKeys.BLOG_DETAIL.format(blog_id=blog_id)
        return CacheManager.get(key)

    @staticmethod
    def set(blog_id, blog_detail):
        """
        设置博客详情缓存

        Args:
            blog_id: 博客ID
            blog_detail: 博客详情字典

        Returns:
            是否成功
        """
        key = CacheKeys.BLOG_DETAIL.format(blog_id=blog_id)
        return CacheManager.set(key, blog_detail, CacheKeys.BLOG_DETAIL_TTL)

    @staticmethod
    def invalidate(blog_id):
        """
        使博客详情缓存失效

        Args:
            blog_id: 博客ID

        Returns:
            是否成功
        """
        key = CacheKeys.BLOG_DETAIL.format(blog_id=blog_id)
        return CacheManager.delete(key)


class QuestionDetailCache:
    """问题详情缓存"""

    @staticmethod
    def get(question_id):
        """
        获取问题详情

        Args:
            question_id: 问题ID

        Returns:
            问题详情字典
        """
        key = CacheKeys.QUESTION_DETAIL.format(question_id=question_id)
        return CacheManager.get(key)

    @staticmethod
    def set(question_id, question_detail):
        """
        设置问题详情缓存

        Args:
            question_id: 问题ID
            question_detail: 问题详情字典

        Returns:
            是否成功
        """
        key = CacheKeys.QUESTION_DETAIL.format(question_id=question_id)
        return CacheManager.set(key, question_detail, CacheKeys.QUESTION_DETAIL_TTL)

    @staticmethod
    def invalidate(question_id):
        """
        使问题详情缓存失效

        Args:
            question_id: 问题ID

        Returns:
            是否成功
        """
        key = CacheKeys.QUESTION_DETAIL.format(question_id=question_id)
        return CacheManager.delete(key)


# 便捷函数
def cache_hot_blogs(blogs, limit=10):
    """缓存热门文章的便捷函数"""
    return HotBlogsCache.set(blogs, limit)


def get_hot_blogs(limit=10):
    """获取热门文章的便捷函数"""
    return HotBlogsCache.get(limit)


def cache_user_info(user_id, user_info):
    """缓存用户信息的便捷函数"""
    return UserInfoCache.set(user_id, user_info)


def get_user_info(user_id):
    """获取用户信息的便捷函数"""
    return UserInfoCache.get(user_id)


def cache_tags(tags, sort='popular', limit=50):
    """缓存标签列表的便捷函数"""
    return TagListCache.set(tags, sort, limit)


def get_tags(sort='popular', limit=50):
    """获取标签列表的便捷函数"""
    return TagListCache.get(sort, limit)
