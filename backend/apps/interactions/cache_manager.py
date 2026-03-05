"""
交互功能缓存管理器

提供点赞、收藏、关注等交互数据的缓存支持
"""

import time
import logging
from django.core.cache import cache
from django.conf import settings

logger = logging.getLogger('interactions')


class InteractionCacheManager:
    """交互缓存管理器"""
    
    # 缓存键前缀
    PREFIX = {
        'like': 'interaction:like:',
        'collect': 'interaction:collect:',
        'follow': 'interaction:follow:',
        'count': 'interaction:count:',
        'user_interactions': 'user:interactions:',
    }
    
    # 缓存过期时间（秒）
    TIMEOUT = {
        'user_like': 3600,        # 用户点赞状态 1 小时
        'user_collect': 3600,     # 用户收藏状态 1 小时
        'user_follow': 1800,      # 用户关注状态 30 分钟
        'count': 300,             # 计数 5 分钟
        'user_interactions': 600, # 用户交互列表 10 分钟
    }
    
    @classmethod
    def get_user_like_status(cls, user_id, content_type, content_id):
        """获取用户点赞状态"""
        key = f"{cls.PREFIX['like']}{user_id}:{content_type}:{content_id}"
        return cache.get(key)
    
    @classmethod
    def set_user_like_status(cls, user_id, content_type, content_id, is_liked):
        """设置用户点赞状态"""
        key = f"{cls.PREFIX['like']}{user_id}:{content_type}:{content_id}"
        cache.set(key, is_liked, cls.TIMEOUT['user_like'])
    
    @classmethod
    def delete_user_like_status(cls, user_id, content_type, content_id):
        """删除用户点赞状态缓存"""
        key = f"{cls.PREFIX['like']}{user_id}:{content_type}:{content_id}"
        cache.delete(key)
    
    @classmethod
    def get_user_collect_status(cls, user_id, content_type, content_id):
        """获取用户收藏状态"""
        key = f"{cls.PREFIX['collect']}{user_id}:{content_type}:{content_id}"
        return cache.get(key)
    
    @classmethod
    def set_user_collect_status(cls, user_id, content_type, content_id, is_collected):
        """设置用户收藏状态"""
        key = f"{cls.PREFIX['collect']}{user_id}:{content_type}:{content_id}"
        cache.set(key, is_collected, cls.TIMEOUT['user_collect'])
    
    @classmethod
    def delete_user_collect_status(cls, user_id, content_type, content_id):
        """删除用户收藏状态缓存"""
        key = f"{cls.PREFIX['collect']}{user_id}:{content_type}:{content_id}"
        cache.delete(key)
    
    @classmethod
    def get_user_follow_status(cls, follower_id, following_id):
        """获取用户关注状态"""
        key = f"{cls.PREFIX['follow']}{follower_id}:{following_id}"
        return cache.get(key)
    
    @classmethod
    def set_user_follow_status(cls, follower_id, following_id, is_following):
        """设置用户关注状态"""
        key = f"{cls.PREFIX['follow']}{follower_id}:{following_id}"
        cache.set(key, is_following, cls.TIMEOUT['user_follow'])
    
    @classmethod
    def delete_user_follow_status(cls, follower_id, following_id):
        """删除用户关注状态缓存"""
        key = f"{cls.PREFIX['follow']}{follower_id}:{following_id}"
        cache.delete(key)
    
    @classmethod
    def get_content_count(cls, content_type, content_id, count_type='like'):
        """获取内容计数（点赞数/收藏数等）"""
        key = f"{cls.PREFIX['count']}{content_type}:{content_id}:{count_type}"
        return cache.get(key)
    
    @classmethod
    def set_content_count(cls, content_type, content_id, count_type, count):
        """设置内容计数"""
        key = f"{cls.PREFIX['count']}{content_type}:{content_id}:{count_type}"
        cache.set(key, count, cls.TIMEOUT['count'])
    
    @classmethod
    def delete_content_count(cls, content_type, content_id, count_type='like'):
        """删除内容计数缓存"""
        key = f"{cls.PREFIX['count']}{content_type}:{content_id}:{count_type}"
        cache.delete(key)
    
    @classmethod
    def get_user_interactions(cls, user_id, interaction_type, page=1, page_size=20):
        """获取用户交互列表"""
        key = f"{cls.PREFIX['user_interactions']}{user_id}:{interaction_type}:{page}:{page_size}"
        return cache.get(key)
    
    @classmethod
    def set_user_interactions(cls, user_id, interaction_type, page, page_size, data):
        """设置用户交互列表缓存"""
        key = f"{cls.PREFIX['user_interactions']}{user_id}:{interaction_type}:{page}:{page_size}"
        cache.set(key, data, cls.TIMEOUT['user_interactions'])
    
    @classmethod
    def delete_user_interactions(cls, user_id, interaction_type=None):
        """删除用户交互列表缓存"""
        if interaction_type:
            pattern = f"{cls.PREFIX['user_interactions']}{user_id}:{interaction_type}:*"
        else:
            pattern = f"{cls.PREFIX['user_interactions']}{user_id}:*"
        
        # 使用 delete_pattern 方法（如果 Redis 支持）
        try:
            from django.core.cache import cache as default_cache
            keys = default_cache.keys(pattern)
            if keys:
                default_cache.delete_many(keys)
        except Exception as e:
            logger.warning(f'删除用户交互缓存失败：{e}')
    
    @classmethod
    def invalidate_related_cache(cls, user_id, content_type, content_id):
        """
        使相关缓存失效
        
        当用户进行交互操作时，需要清除相关缓存
        """
        # 清除用户状态缓存
        cls.delete_user_like_status(user_id, content_type, content_id)
        cls.delete_user_collect_status(user_id, content_type, content_id)
        
        # 清除计数缓存
        cls.delete_content_count(content_type, content_id, 'like')
        cls.delete_content_count(content_type, content_id, 'collect')
        
        # 清除用户交互列表缓存
        cls.delete_user_interactions(user_id)
    
    @classmethod
    def warm_up_user_interactions(cls, user_id):
        """
        预热用户交互数据
        
        提前加载用户的点赞、收藏等数据到缓存
        """
        from .models import Like, Collection
        
        try:
            # 预加载用户最近的点赞
            recent_likes = list(
                Like.objects.filter(user=user_id)
                .order_by('-created_at')[:50]
                .values_list('content_type', 'content_id')
            )
            
            # 缓存用户点赞状态
            for content_type, content_id in recent_likes:
                key = f"{cls.PREFIX['like']}{user_id}:{content_type}:{content_id}"
                cache.set(key, True, cls.TIMEOUT['user_like'])
            
            # 预加载用户最近的收藏
            recent_collections = list(
                Collection.objects.filter(user=user_id)
                .order_by('-created_at')[:50]
                .values_list('content_type', 'content_id')
            )
            
            # 缓存用户收藏状态
            for content_type, content_id in recent_collections:
                key = f"{cls.PREFIX['collect']}{user_id}:{content_type}:{content_id}"
                cache.set(key, True, cls.TIMEOUT['user_collect'])
            
            logger.info(f'用户 {user_id} 交互数据预热完成')
            
        except Exception as e:
            logger.error(f'用户交互数据预热失败：{e}')


class CacheDecorator:
    """缓存装饰器"""
    
    @staticmethod
    def cache_result(timeout=300, key_prefix='view'):
        """
        视图函数缓存装饰器
        
        Args:
            timeout: 缓存过期时间（秒）
            key_prefix: 缓存键前缀
        """
        def decorator(func):
            def wrapper(*args, **kwargs):
                # 生成缓存键
                request = args[1] if len(args) > 1 else None
                if request and hasattr(request, 'user') and request.user.is_authenticated:
                    user_key = f"user:{request.user.id}"
                else:
                    user_key = "anonymous"
                
                cache_key = f"{key_prefix}:{func.__name__}:{user_key}:{str(kwargs)}"
                
                # 尝试从缓存获取
                cached_result = cache.get(cache_key)
                if cached_result is not None:
                    return cached_result
                
                # 执行函数
                result = func(*args, **kwargs)
                
                # 缓存结果
                cache.set(cache_key, result, timeout)
                
                return result
            return wrapper
        return decorator
