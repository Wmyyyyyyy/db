"""
缓存工具模块

提供常用的缓存功能，包括热门文章、用户信息、标签列表等的缓存
"""

from django.core.cache import cache
from django.conf import settings
import json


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
