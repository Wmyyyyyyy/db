"""
缓存管理器模块

提供统一的缓存接口和管理功能，包括：
- 基础缓存操作（get_or_set, invalidate, refresh）
- 缓存降级机制
- 错误处理和日志记录
- 缓存键生成工具
"""

import logging
import json
from typing import Any, Callable, Optional, Union
from django.core.cache import cache
from django.utils import timezone

logger = logging.getLogger(__name__)


class CacheKeyGenerator:
    """缓存键生成工具类"""
    
    @staticmethod
    def generate(app: str, model: str, action: str, 
                 id: Optional[Union[int, str]] = None, 
                 params: Optional[dict] = None) -> str:
        """
        生成标准化的缓存键
        
        格式: {app}:{model}:{action}:{id}:{params}
        
        Args:
            app: 应用名称（如 blogs, users, interactions）
            model: 模型名称（如 post, user, like）
            action: 操作类型（如 detail, list, count）
            id: 资源ID（可选）
            params: 额外参数（可选，会被序列化）
            
        Returns:
            str: 标准化的缓存键
            
        Examples:
            >>> CacheKeyGenerator.generate('blogs', 'post', 'likes', 123)
            'blogs:post:likes:123'
            
            >>> CacheKeyGenerator.generate('blogs', 'post', 'hot', params={'page': 1})
            'blogs:post:hot:page_1'
        """
        parts = [app, model, action]
        
        if id is not None:
            parts.append(str(id))
        
        if params:
            # 将参数字典转换为字符串
            param_str = '_'.join(f"{k}_{v}" for k, v in sorted(params.items()))
            parts.append(param_str)
        
        return ':'.join(parts)
    
    @staticmethod
    def parse(key: str) -> dict:
        """
        解析缓存键
        
        Args:
            key: 缓存键字符串
            
        Returns:
            dict: 包含 app, model, action 等信息的字典
        """
        parts = key.split(':')
        result = {
            'app': parts[0] if len(parts) > 0 else None,
            'model': parts[1] if len(parts) > 1 else None,
            'action': parts[2] if len(parts) > 2 else None,
        }
        
        # 检查第4部分是否是ID（纯数字）或参数（包含下划线）
        if len(parts) > 3:
            fourth_part = parts[3]
            # 如果包含下划线，可能是参数
            if '_' in fourth_part:
                result['params'] = fourth_part
            else:
                result['id'] = fourth_part
        
        if len(parts) > 4:
            result['params'] = parts[4]
        
        return result


class BaseCacheManager:
    """
    缓存管理器基类
    
    提供统一的缓存操作接口，包括：
    - get_or_set: 获取缓存或设置新值
    - invalidate: 使缓存失效
    - refresh: 刷新缓存
    - 缓存降级机制
    - 错误处理和日志记录
    """
    
    # 默认缓存过期时间（秒）
    DEFAULT_TIMEOUT = 300  # 5分钟
    
    # 缓存键前缀（子类应该覆盖）
    KEY_PREFIX = 'base'
    
    @classmethod
    def get_key(cls, *args, **kwargs) -> str:
        """
        生成缓存键（子类应该实现）
        
        Args:
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            str: 缓存键
        """
        raise NotImplementedError("子类必须实现 get_key 方法")
    
    @classmethod
    def get_or_set(cls, key: str, callback: Callable, 
                   timeout: Optional[int] = None) -> Any:
        """
        获取缓存值，如果不存在则通过回调函数获取并设置
        
        实现了缓存降级机制：
        1. 尝试从缓存获取
        2. 缓存未命中，调用回调函数
        3. 将结果写入缓存
        4. 如果缓存操作失败，直接返回回调结果（降级）
        
        Args:
            key: 缓存键
            callback: 获取数据的回调函数
            timeout: 缓存过期时间（秒），None 使用默认值
            
        Returns:
            Any: 缓存值或回调函数返回值
            
        Examples:
            >>> def get_blog_count():
            ...     return BlogPost.objects.count()
            >>> count = BaseCacheManager.get_or_set('blogs:count', get_blog_count, 300)
        """
        if timeout is None:
            timeout = cls.DEFAULT_TIMEOUT
        
        try:
            # 尝试从缓存获取
            value = cache.get(key)
            
            if value is not None:
                logger.debug(f'缓存命中: {key}')
                return value
            
            logger.debug(f'缓存未命中: {key}')
            
            # 缓存未命中，调用回调函数获取数据
            value = callback()
            
            # 写入缓存
            try:
                cache.set(key, value, timeout)
                logger.debug(f'缓存已设置: {key}, timeout={timeout}s')
            except Exception as cache_error:
                logger.error(f'缓存写入失败: {key}, error={cache_error}')
                # 写入失败不影响返回结果
            
            return value
            
        except Exception as e:
            logger.error(f'缓存操作失败，降级到直接查询: {key}, error={e}')
            # 降级：直接调用回调函数
            try:
                return callback()
            except Exception as callback_error:
                logger.error(f'回调函数执行失败: {key}, error={callback_error}')
                raise
    
    @classmethod
    def get(cls, key: str, default: Any = None) -> Any:
        """
        获取缓存值
        
        Args:
            key: 缓存键
            default: 默认值（缓存不存在时返回）
            
        Returns:
            Any: 缓存值或默认值
        """
        try:
            value = cache.get(key, default)
            if value is not None:
                logger.debug(f'缓存获取成功: {key}')
            else:
                logger.debug(f'缓存不存在: {key}')
            return value
        except Exception as e:
            logger.error(f'缓存获取失败: {key}, error={e}')
            return default
    
    @classmethod
    def set(cls, key: str, value: Any, timeout: Optional[int] = None) -> bool:
        """
        设置缓存值
        
        Args:
            key: 缓存键
            value: 缓存值
            timeout: 过期时间（秒）
            
        Returns:
            bool: 是否设置成功
        """
        if timeout is None:
            timeout = cls.DEFAULT_TIMEOUT
        
        try:
            cache.set(key, value, timeout)
            logger.debug(f'缓存设置成功: {key}, timeout={timeout}s')
            return True
        except Exception as e:
            logger.error(f'缓存设置失败: {key}, error={e}')
            return False
    
    @classmethod
    def invalidate(cls, key: str) -> bool:
        """
        使缓存失效（删除缓存）
        
        Args:
            key: 缓存键
            
        Returns:
            bool: 是否删除成功
            
        Examples:
            >>> BaseCacheManager.invalidate('blogs:post:123')
            True
        """
        try:
            cache.delete(key)
            logger.info(f'缓存已失效: {key}')
            return True
        except Exception as e:
            logger.error(f'缓存失效失败: {key}, error={e}')
            return False
    
    @classmethod
    def invalidate_pattern(cls, pattern: str) -> int:
        """
        批量使缓存失效（根据模式匹配）
        
        Args:
            pattern: 缓存键模式（支持通配符 *）
            
        Returns:
            int: 删除的缓存数量
            
        Examples:
            >>> BaseCacheManager.invalidate_pattern('blogs:post:*')
            10
        """
        try:
            # 获取所有匹配的键
            keys = cache.keys(pattern)
            
            if not keys:
                logger.debug(f'没有匹配的缓存键: {pattern}')
                return 0
            
            # 批量删除
            count = 0
            for key in keys:
                try:
                    cache.delete(key)
                    count += 1
                except Exception as e:
                    logger.error(f'删除缓存失败: {key}, error={e}')
            
            logger.info(f'批量失效缓存: pattern={pattern}, count={count}')
            return count
            
        except Exception as e:
            logger.error(f'批量失效缓存失败: pattern={pattern}, error={e}')
            return 0
    
    @classmethod
    def refresh(cls, key: str, callback: Callable, 
                timeout: Optional[int] = None) -> Any:
        """
        刷新缓存（强制更新）
        
        Args:
            key: 缓存键
            callback: 获取新数据的回调函数
            timeout: 缓存过期时间（秒）
            
        Returns:
            Any: 新的缓存值
            
        Examples:
            >>> def get_blog_detail(blog_id):
            ...     return BlogPost.objects.get(id=blog_id)
            >>> blog = BaseCacheManager.refresh('blogs:post:123', 
            ...                                  lambda: get_blog_detail(123))
        """
        if timeout is None:
            timeout = cls.DEFAULT_TIMEOUT
        
        try:
            # 先删除旧缓存
            cls.invalidate(key)
            
            # 获取新数据
            value = callback()
            
            # 设置新缓存
            cls.set(key, value, timeout)
            
            logger.info(f'缓存已刷新: {key}')
            return value
            
        except Exception as e:
            logger.error(f'缓存刷新失败: {key}, error={e}')
            raise
    
    @classmethod
    def exists(cls, key: str) -> bool:
        """
        检查缓存是否存在
        
        Args:
            key: 缓存键
            
        Returns:
            bool: 缓存是否存在
        """
        try:
            return cache.has_key(key)
        except Exception as e:
            logger.error(f'检查缓存存在性失败: {key}, error={e}')
            return False
    
    @classmethod
    def get_ttl(cls, key: str) -> Optional[int]:
        """
        获取缓存剩余过期时间
        
        Args:
            key: 缓存键
            
        Returns:
            Optional[int]: 剩余秒数，None 表示不存在或永不过期
        """
        try:
            return cache.ttl(key)
        except Exception as e:
            logger.error(f'获取缓存TTL失败: {key}, error={e}')
            return None
    
    @classmethod
    def increment(cls, key: str, delta: int = 1) -> Optional[int]:
        """
        增加缓存值（用于计数器）
        
        Args:
            key: 缓存键
            delta: 增加量
            
        Returns:
            Optional[int]: 增加后的值，None 表示失败
        """
        try:
            value = cache.incr(key, delta)
            logger.debug(f'缓存计数器增加: {key}, delta={delta}, new_value={value}')
            return value
        except Exception as e:
            logger.error(f'缓存计数器增加失败: {key}, error={e}')
            return None
    
    @classmethod
    def decrement(cls, key: str, delta: int = 1) -> Optional[int]:
        """
        减少缓存值（用于计数器）
        
        Args:
            key: 缓存键
            delta: 减少量
            
        Returns:
            Optional[int]: 减少后的值，None 表示失败
        """
        try:
            value = cache.decr(key, delta)
            logger.debug(f'缓存计数器减少: {key}, delta={delta}, new_value={value}')
            return value
        except Exception as e:
            logger.error(f'缓存计数器减少失败: {key}, error={e}')
            return None


class LikeCountCache(BaseCacheManager):
    """
    点赞计数缓存管理器
    
    管理不同内容类型的点赞数缓存，支持：
    - 多种内容类型：blog, question, answer, comment, dynamic
    - 增加/减少点赞数
    - 批量获取点赞数
    - 同步到数据库
    
    缓存键格式: like_count:{content_type}:{content_id}
    默认过期时间: 7天
    """
    
    # 支持的内容类型
    SUPPORTED_TYPES = ['blog', 'question', 'answer', 'comment', 'dynamic']
    
    # 默认过期时间：7天
    DEFAULT_TIMEOUT = 7 * 24 * 60 * 60
    
    @classmethod
    def get_key(cls, content_type: str, content_id: int) -> str:
        """
        生成点赞计数缓存键
        
        Args:
            content_type: 内容类型（blog, question, answer, comment, dynamic）
            content_id: 内容ID
            
        Returns:
            str: 缓存键
            
        Examples:
            >>> LikeCountCache.get_key('blog', 123)
            'like_count:blog:123'
        """
        return CacheKeyGenerator.generate('like_count', content_type, 'count', content_id)
    
    @classmethod
    def validate_content_type(cls, content_type: str) -> bool:
        """
        验证内容类型是否支持
        
        Args:
            content_type: 内容类型
            
        Returns:
            bool: 是否支持
        """
        return content_type in cls.SUPPORTED_TYPES
    
    @classmethod
    def increment(cls, content_type: str, content_id: int, amount: int = 1) -> Optional[int]:
        """
        增加点赞数
        
        Args:
            content_type: 内容类型
            content_id: 内容ID
            amount: 增加量（默认1）
            
        Returns:
            Optional[int]: 增加后的点赞数，失败返回 None
            
        Examples:
            >>> LikeCountCache.increment('blog', 123)
            1
            >>> LikeCountCache.increment('blog', 123, amount=5)
            6
        """
        if not cls.validate_content_type(content_type):
            logger.error(f'不支持的内容类型: {content_type}')
            return None
        
        key = cls.get_key(content_type, content_id)
        
        try:
            # 如果键不存在，先初始化为0
            if not cls.exists(key):
                cls.set(key, 0, cls.DEFAULT_TIMEOUT)
            
            # 增加计数（调用父类的increment方法）
            new_count = BaseCacheManager.increment(key, amount)
            
            # 更新过期时间
            cache.expire(key, cls.DEFAULT_TIMEOUT)
            
            logger.debug(f'点赞数增加: {key}, amount={amount}, new_count={new_count}')
            return new_count
            
        except Exception as e:
            logger.error(f'增加点赞数失败: {key}, error={e}')
            return None
    
    @classmethod
    def decrement(cls, content_type: str, content_id: int, amount: int = 1) -> Optional[int]:
        """
        减少点赞数
        
        Args:
            content_type: 内容类型
            content_id: 内容ID
            amount: 减少量（默认1）
            
        Returns:
            Optional[int]: 减少后的点赞数，失败返回 None
            
        Examples:
            >>> LikeCountCache.decrement('blog', 123)
            5
            >>> LikeCountCache.decrement('blog', 123, amount=2)
            3
        """
        if not cls.validate_content_type(content_type):
            logger.error(f'不支持的内容类型: {content_type}')
            return None
        
        key = cls.get_key(content_type, content_id)
        
        try:
            # 如果键不存在，先初始化为0
            if not cls.exists(key):
                cls.set(key, 0, cls.DEFAULT_TIMEOUT)
            
            # 减少计数（确保不小于0）
            current = cls.get(key, 0)
            new_count = max(0, current - amount)
            cls.set(key, new_count, cls.DEFAULT_TIMEOUT)
            
            logger.debug(f'点赞数减少: {key}, amount={amount}, new_count={new_count}')
            return new_count
            
        except Exception as e:
            logger.error(f'减少点赞数失败: {key}, error={e}')
            return None
    
    @classmethod
    def get_count(cls, content_type: str, content_id: int) -> int:
        """
        获取点赞数
        
        Args:
            content_type: 内容类型
            content_id: 内容ID
            
        Returns:
            int: 点赞数，不存在返回0
            
        Examples:
            >>> LikeCountCache.get_count('blog', 123)
            10
        """
        if not cls.validate_content_type(content_type):
            logger.error(f'不支持的内容类型: {content_type}')
            return 0
        
        key = cls.get_key(content_type, content_id)
        count = cls.get(key, 0)
        
        return int(count) if count is not None else 0
    
    @classmethod
    def get_batch(cls, content_type: str, content_ids: list) -> dict:
        """
        批量获取点赞数
        
        Args:
            content_type: 内容类型
            content_ids: 内容ID列表
            
        Returns:
            dict: {content_id: like_count} 映射
            
        Examples:
            >>> LikeCountCache.get_batch('blog', [1, 2, 3])
            {1: 10, 2: 5, 3: 0}
        """
        if not cls.validate_content_type(content_type):
            logger.error(f'不支持的内容类型: {content_type}')
            return {}
        
        result = {}
        
        try:
            # 批量获取
            for content_id in content_ids:
                count = cls.get_count(content_type, content_id)
                result[content_id] = count
            
            logger.debug(f'批量获取点赞数: type={content_type}, count={len(result)}')
            return result
            
        except Exception as e:
            logger.error(f'批量获取点赞数失败: type={content_type}, error={e}')
            return {}
    
    @classmethod
    def set_count(cls, content_type: str, content_id: int, count: int) -> bool:
        """
        设置点赞数
        
        Args:
            content_type: 内容类型
            content_id: 内容ID
            count: 点赞数
            
        Returns:
            bool: 是否设置成功
            
        Examples:
            >>> LikeCountCache.set_count('blog', 123, 10)
            True
        """
        if not cls.validate_content_type(content_type):
            logger.error(f'不支持的内容类型: {content_type}')
            return False
        
        key = cls.get_key(content_type, content_id)
        return cls.set(key, count, cls.DEFAULT_TIMEOUT)
    
    @classmethod
    def sync_to_db(cls, content_type: str, content_id: int) -> bool:
        """
        同步点赞数到数据库
        
        Args:
            content_type: 内容类型
            content_id: 内容ID
            
        Returns:
            bool: 是否同步成功
            
        Examples:
            >>> LikeCountCache.sync_to_db('blog', 123)
            True
        """
        if not cls.validate_content_type(content_type):
            logger.error(f'不支持的内容类型: {content_type}')
            return False
        
        try:
            # 获取缓存中的点赞数
            count = cls.get_count(content_type, content_id)
            
            # 根据内容类型更新数据库
            if content_type == 'blog':
                from apps.blogs.models import BlogPost
                BlogPost.objects.filter(id=content_id).update(like_count=count)
                
            elif content_type == 'question':
                from apps.qa.models import Question
                Question.objects.filter(id=content_id).update(like_count=count)
                
            elif content_type == 'answer':
                from apps.qa.models import Answer
                Answer.objects.filter(id=content_id).update(like_count=count)
                
            elif content_type == 'comment':
                from apps.comments.models import Comment
                Comment.objects.filter(id=content_id).update(like_count=count)
                
            elif content_type == 'dynamic':
                from apps.dynamics.models import Dynamic
                Dynamic.objects.filter(id=content_id).update(like_count=count)
            
            logger.info(f'点赞数已同步到数据库: {content_type}:{content_id}, count={count}')
            return True
            
        except Exception as e:
            logger.error(f'同步点赞数到数据库失败: {content_type}:{content_id}, error={e}')
            return False
    
    @classmethod
    def sync_all_to_db(cls) -> dict:
        """
        同步所有点赞数到数据库
        
        Returns:
            dict: 同步统计信息 {'success': int, 'failed': int, 'total': int}
            
        Examples:
            >>> LikeCountCache.sync_all_to_db()
            {'success': 100, 'failed': 2, 'total': 102}
        """
        stats = {'success': 0, 'failed': 0, 'total': 0}
        
        try:
            # 获取所有点赞计数缓存键
            pattern = 'like_count:*:count:*'
            keys = cache.keys(pattern)
            
            logger.info(f'开始同步点赞数到数据库，共 {len(keys)} 个缓存')
            
            for key in keys:
                stats['total'] += 1
                
                # 解析键获取 content_type 和 content_id
                parsed = CacheKeyGenerator.parse(key)
                content_type = parsed.get('model')
                content_id = parsed.get('id')
                
                if content_type and content_id:
                    if cls.sync_to_db(content_type, int(content_id)):
                        stats['success'] += 1
                    else:
                        stats['failed'] += 1
                else:
                    logger.warning(f'无法解析缓存键: {key}')
                    stats['failed'] += 1
            
            logger.info(f'点赞数同步完成: {stats}')
            return stats
            
        except Exception as e:
            logger.error(f'批量同步点赞数失败: {e}')
            return stats


class HotContentCache(BaseCacheManager):
    """
    热门内容缓存管理器
    
    管理热门博客、问答、标签等内容的缓存，支持：
    - 多种内容类型：hot_blogs, hot_questions, hot_tags
    - 按热度分数排序
    - 自动刷新机制
    - 分页支持
    
    缓存键格式: hot_content:{content_type}:list
    默认过期时间: 1小时
    """
    
    # 支持的内容类型
    SUPPORTED_TYPES = ['blogs', 'questions', 'tags']
    
    # 默认过期时间：1小时
    DEFAULT_TIMEOUT = 3600
    
    @classmethod
    def get_key(cls, content_type: str) -> str:
        """
        生成热门内容缓存键
        
        Args:
            content_type: 内容类型（blogs, questions, tags）
            
        Returns:
            str: 缓存键
            
        Examples:
            >>> HotContentCache.get_key('blogs')
            'hot_content:blogs:list'
        """
        return CacheKeyGenerator.generate('hot_content', content_type, 'list')
    
    @classmethod
    def validate_content_type(cls, content_type: str) -> bool:
        """
        验证内容类型是否支持
        
        Args:
            content_type: 内容类型
            
        Returns:
            bool: 是否支持
        """
        return content_type in cls.SUPPORTED_TYPES
    
    @classmethod
    def get_hot_blogs(cls, limit: int = 10) -> list:
        """
        获取热门博客列表
        
        Args:
            limit: 返回数量限制（默认10）
            
        Returns:
            list: 热门博客列表，每项包含 {id, title, score, ...}
            
        Examples:
            >>> blogs = HotContentCache.get_hot_blogs(limit=5)
            >>> len(blogs) <= 5
            True
        """
        if not cls.validate_content_type('blogs'):
            logger.error('不支持的内容类型: blogs')
            return []
        
        key = cls.get_key('blogs')
        
        try:
            # 从缓存获取
            blogs = cls.get(key, default=[])
            
            if blogs:
                logger.debug(f'热门博客缓存命中: {key}, count={len(blogs)}')
                return blogs[:limit]
            
            logger.debug(f'热门博客缓存未命中: {key}')
            return []
            
        except Exception as e:
            logger.error(f'获取热门博客失败: {key}, error={e}')
            return []
    
    @classmethod
    def set_hot_blogs(cls, blogs: list, timeout: int = 3600) -> bool:
        """
        设置热门博客列表
        
        Args:
            blogs: 博客列表，每项应包含必要字段
            timeout: 缓存过期时间（秒），默认1小时
            
        Returns:
            bool: 是否设置成功
            
        Examples:
            >>> blogs = [{'id': 1, 'title': 'Test', 'score': 100}]
            >>> HotContentCache.set_hot_blogs(blogs)
            True
        """
        if not cls.validate_content_type('blogs'):
            logger.error('不支持的内容类型: blogs')
            return False
        
        key = cls.get_key('blogs')
        
        try:
            success = cls.set(key, blogs, timeout)
            
            if success:
                logger.info(f'热门博客已缓存: {key}, count={len(blogs)}, timeout={timeout}s')
            
            return success
            
        except Exception as e:
            logger.error(f'设置热门博客失败: {key}, error={e}')
            return False
    
    @classmethod
    def get_hot_questions(cls, limit: int = 10) -> list:
        """
        获取热门问答列表
        
        Args:
            limit: 返回数量限制（默认10）
            
        Returns:
            list: 热门问答列表，每项包含 {id, title, score, ...}
            
        Examples:
            >>> questions = HotContentCache.get_hot_questions(limit=5)
            >>> len(questions) <= 5
            True
        """
        if not cls.validate_content_type('questions'):
            logger.error('不支持的内容类型: questions')
            return []
        
        key = cls.get_key('questions')
        
        try:
            # 从缓存获取
            questions = cls.get(key, default=[])
            
            if questions:
                logger.debug(f'热门问答缓存命中: {key}, count={len(questions)}')
                return questions[:limit]
            
            logger.debug(f'热门问答缓存未命中: {key}')
            return []
            
        except Exception as e:
            logger.error(f'获取热门问答失败: {key}, error={e}')
            return []
    
    @classmethod
    def set_hot_questions(cls, questions: list, timeout: int = 3600) -> bool:
        """
        设置热门问答列表
        
        Args:
            questions: 问答列表，每项应包含必要字段
            timeout: 缓存过期时间（秒），默认1小时
            
        Returns:
            bool: 是否设置成功
            
        Examples:
            >>> questions = [{'id': 1, 'title': 'Test', 'score': 100}]
            >>> HotContentCache.set_hot_questions(questions)
            True
        """
        if not cls.validate_content_type('questions'):
            logger.error('不支持的内容类型: questions')
            return False
        
        key = cls.get_key('questions')
        
        try:
            success = cls.set(key, questions, timeout)
            
            if success:
                logger.info(f'热门问答已缓存: {key}, count={len(questions)}, timeout={timeout}s')
            
            return success
            
        except Exception as e:
            logger.error(f'设置热门问答失败: {key}, error={e}')
            return False
    
    @classmethod
    def get_hot_tags(cls, limit: int = 20) -> list:
        """
        获取热门标签列表
        
        Args:
            limit: 返回数量限制（默认20）
            
        Returns:
            list: 热门标签列表，每项包含 {id, name, count, ...}
            
        Examples:
            >>> tags = HotContentCache.get_hot_tags(limit=10)
            >>> len(tags) <= 10
            True
        """
        if not cls.validate_content_type('tags'):
            logger.error('不支持的内容类型: tags')
            return []
        
        key = cls.get_key('tags')
        
        try:
            # 从缓存获取
            tags = cls.get(key, default=[])
            
            if tags:
                logger.debug(f'热门标签缓存命中: {key}, count={len(tags)}')
                return tags[:limit]
            
            logger.debug(f'热门标签缓存未命中: {key}')
            return []
            
        except Exception as e:
            logger.error(f'获取热门标签失败: {key}, error={e}')
            return []
    
    @classmethod
    def set_hot_tags(cls, tags: list, timeout: int = 3600) -> bool:
        """
        设置热门标签列表
        
        Args:
            tags: 标签列表，每项应包含必要字段
            timeout: 缓存过期时间（秒），默认1小时
            
        Returns:
            bool: 是否设置成功
            
        Examples:
            >>> tags = [{'id': 1, 'name': 'Python', 'count': 100}]
            >>> HotContentCache.set_hot_tags(tags)
            True
        """
        if not cls.validate_content_type('tags'):
            logger.error('不支持的内容类型: tags')
            return False
        
        key = cls.get_key('tags')
        
        try:
            success = cls.set(key, tags, timeout)
            
            if success:
                logger.info(f'热门标签已缓存: {key}, count={len(tags)}, timeout={timeout}s')
            
            return success
            
        except Exception as e:
            logger.error(f'设置热门标签失败: {key}, error={e}')
            return False
    
    @classmethod
    def refresh_hot_content(cls, content_type: str) -> bool:
        """
        从数据库刷新热门内容
        
        根据内容类型从数据库查询最新的热门内容并更新缓存。
        热度计算公式：浏览量 + 点赞数 * 2 + 评论数 * 3
        
        Args:
            content_type: 内容类型（blogs, questions, tags）
            
        Returns:
            bool: 是否刷新成功
            
        Examples:
            >>> HotContentCache.refresh_hot_content('blogs')
            True
        """
        if not cls.validate_content_type(content_type):
            logger.error(f'不支持的内容类型: {content_type}')
            return False
        
        try:
            if content_type == 'blogs':
                return cls._refresh_hot_blogs()
            elif content_type == 'questions':
                return cls._refresh_hot_questions()
            elif content_type == 'tags':
                return cls._refresh_hot_tags()
            else:
                logger.error(f'未实现的内容类型: {content_type}')
                return False
                
        except Exception as e:
            logger.error(f'刷新热门内容失败: {content_type}, error={e}')
            return False
    
    @classmethod
    def _refresh_hot_blogs(cls) -> bool:
        """
        刷新热门博客
        
        从数据库查询热门博客并更新缓存
        
        Returns:
            bool: 是否刷新成功
        """
        try:
            from apps.blogs.models import BlogPost
            from django.db.models import F
            
            # 计算热度分数并排序
            hot_blogs = BlogPost.objects.filter(
                status='published'
            ).annotate(
                score=F('view_count') + F('like_count') * 2 + F('comment_count') * 3
            ).order_by('-score')[:50]
            
            # 序列化为字典列表
            blogs_data = []
            for blog in hot_blogs:
                blogs_data.append({
                    'id': blog.id,
                    'title': blog.title,
                    'summary': blog.summary,
                    'author_id': blog.author_id,
                    'author_username': blog.author.username if blog.author else '',
                    'view_count': blog.view_count,
                    'like_count': blog.like_count,
                    'comment_count': blog.comment_count,
                    'score': blog.view_count + blog.like_count * 2 + blog.comment_count * 3,
                    'created_at': blog.created_at.isoformat() if blog.created_at else None,
                })
            
            # 更新缓存
            success = cls.set_hot_blogs(blogs_data, timeout=cls.DEFAULT_TIMEOUT)
            
            if success:
                logger.info(f'热门博客已刷新: count={len(blogs_data)}')
            
            return success
            
        except Exception as e:
            logger.error(f'刷新热门博客失败: {e}')
            return False
    
    @classmethod
    def _refresh_hot_questions(cls) -> bool:
        """
        刷新热门问答
        
        从数据库查询热门问答并更新缓存
        
        Returns:
            bool: 是否刷新成功
        """
        try:
            from apps.qa.models import Question
            from django.db.models import F
            
            # 计算热度分数并排序
            hot_questions = Question.objects.filter(
                status='active'
            ).annotate(
                score=F('view_count') + F('like_count') * 2 + F('answer_count') * 3
            ).order_by('-score')[:50]
            
            # 序列化为字典列表
            questions_data = []
            for question in hot_questions:
                questions_data.append({
                    'id': question.id,
                    'title': question.title,
                    'content': question.content[:200] if question.content else '',  # 截取前200字符
                    'author_id': question.author_id,
                    'author_username': question.author.username if question.author else '',
                    'view_count': question.view_count,
                    'like_count': question.like_count,
                    'answer_count': question.answer_count,
                    'score': question.view_count + question.like_count * 2 + question.answer_count * 3,
                    'created_at': question.created_at.isoformat() if question.created_at else None,
                })
            
            # 更新缓存
            success = cls.set_hot_questions(questions_data, timeout=cls.DEFAULT_TIMEOUT)
            
            if success:
                logger.info(f'热门问答已刷新: count={len(questions_data)}')
            
            return success
            
        except Exception as e:
            logger.error(f'刷新热门问答失败: {e}')
            return False
    
    @classmethod
    def _refresh_hot_tags(cls) -> bool:
        """
        刷新热门标签
        
        从数据库查询热门标签并更新缓存
        
        Returns:
            bool: 是否刷新成功
        """
        try:
            from apps.common.models import Tag
            from django.db.models import Count
            
            # 统计标签使用次数并排序
            hot_tags = Tag.objects.annotate(
                usage_count=Count('blogpost') + Count('question')
            ).order_by('-usage_count')[:50]
            
            # 序列化为字典列表
            tags_data = []
            for tag in hot_tags:
                tags_data.append({
                    'id': tag.id,
                    'name': tag.name,
                    'slug': tag.slug if hasattr(tag, 'slug') else tag.name,
                    'usage_count': tag.usage_count,
                    'created_at': tag.created_at.isoformat() if hasattr(tag, 'created_at') and tag.created_at else None,
                })
            
            # 更新缓存
            success = cls.set_hot_tags(tags_data, timeout=cls.DEFAULT_TIMEOUT)
            
            if success:
                logger.info(f'热门标签已刷新: count={len(tags_data)}')
            
            return success
            
        except Exception as e:
            logger.error(f'刷新热门标签失败: {e}')
            return False
    
    @classmethod
    def refresh_all(cls) -> dict:
        """
        刷新所有热门内容
        
        Returns:
            dict: 刷新结果统计 {'blogs': bool, 'questions': bool, 'tags': bool}
            
        Examples:
            >>> results = HotContentCache.refresh_all()
            >>> 'blogs' in results
            True
        """
        results = {}
        
        for content_type in cls.SUPPORTED_TYPES:
            try:
                success = cls.refresh_hot_content(content_type)
                results[content_type] = success
            except Exception as e:
                logger.error(f'刷新 {content_type} 失败: {e}')
                results[content_type] = False
        
        logger.info(f'热门内容刷新完成: {results}')
        return results


class CacheStats:
    """缓存统计工具类"""
    
    @staticmethod
    def get_info() -> dict:
        """
        获取缓存统计信息
        
        Returns:
            dict: 包含缓存统计信息的字典
        """
        try:
            # 获取 Redis 客户端
            redis_client = cache.client.get_client()
            info = redis_client.info()
            
            return {
                'used_memory': info.get('used_memory_human'),
                'connected_clients': info.get('connected_clients'),
                'total_commands_processed': info.get('total_commands_processed'),
                'keyspace_hits': info.get('keyspace_hits', 0),
                'keyspace_misses': info.get('keyspace_misses', 0),
                'hit_rate': CacheStats.calculate_hit_rate(
                    info.get('keyspace_hits', 0),
                    info.get('keyspace_misses', 0)
                ),
                'uptime_in_seconds': info.get('uptime_in_seconds'),
            }
        except Exception as e:
            logger.error(f'获取缓存统计信息失败: {e}')
            return {}
    
    @staticmethod
    def calculate_hit_rate(hits: int, misses: int) -> float:
        """
        计算缓存命中率
        
        Args:
            hits: 命中次数
            misses: 未命中次数
            
        Returns:
            float: 命中率（0-1之间）
        """
        total = hits + misses
        if total == 0:
            return 0.0
        return hits / total
    
    @staticmethod
    def check_health() -> bool:
        """
        检查缓存服务健康状态
        
        Returns:
            bool: 是否健康
        """
        try:
            cache.set('health_check', 'ok', 10)
            result = cache.get('health_check')
            return result == 'ok'
        except Exception as e:
            logger.error(f'缓存健康检查失败: {e}')
            return False



class SessionCache(BaseCacheManager):
    """
    会话缓存管理器
    
    管理用户会话信息，支持：
    - 用户会话存储和获取
    - JWT黑名单管理
    - 在线用户统计
    - 会话过期管理
    
    缓存键格式:
    - 用户会话: session:user:{user_id}
    - JWT黑名单: session:jwt:blacklist:{jti}
    - 在线用户集合: session:online:users
    
    默认过期时间: 24小时（会话）、7天（黑名单）
    """
    
    # 会话默认过期时间：24小时
    SESSION_TIMEOUT = 24 * 60 * 60
    
    # JWT黑名单过期时间：7天
    BLACKLIST_TIMEOUT = 7 * 24 * 60 * 60
    
    # 在线用户统计过期时间：30分钟
    ONLINE_TIMEOUT = 30 * 60
    
    @classmethod
    def get_session_key(cls, user_id: int) -> str:
        """
        生成用户会话缓存键
        
        Args:
            user_id: 用户ID
            
        Returns:
            str: 缓存键
        """
        return CacheKeyGenerator.generate('session', 'user', 'data', user_id)

    
    @classmethod
    def get_blacklist_key(cls, jti: str) -> str:
        """
        生成JWT黑名单缓存键
        
        Args:
            jti: JWT ID (唯一标识符)
            
        Returns:
            str: 缓存键
        """
        return CacheKeyGenerator.generate('session', 'jwt', 'blacklist', jti)
    
    @classmethod
    def get_online_users_key(cls) -> str:
        """
        生成在线用户集合缓存键
        
        Returns:
            str: 缓存键
        """
        return 'session:online:users'
    
    @classmethod
    def set_session(cls, user_id: int, session_data: dict, 
                    timeout: Optional[int] = None) -> bool:
        """
        设置用户会话数据
        
        Args:
            user_id: 用户ID
            session_data: 会话数据字典
            timeout: 过期时间（秒），默认24小时
            
        Returns:
            bool: 是否设置成功
        """
        if timeout is None:
            timeout = cls.SESSION_TIMEOUT
        
        key = cls.get_session_key(user_id)
        
        try:
            # 添加时间戳
            session_data['last_activity'] = timezone.now().isoformat()
            session_data['user_id'] = user_id
            
            success = cls.set(key, session_data, timeout)
            
            if success:
                logger.debug(f'用户会话已设置: user_id={user_id}')
                # 同时添加到在线用户集合
                cls.add_online_user(user_id)
            
            return success
            
        except Exception as e:
            logger.error(f'设置用户会话失败: user_id={user_id}, error={e}')
            return False

    
    @classmethod
    def get_session(cls, user_id: int) -> Optional[dict]:
        """
        获取用户会话数据
        
        Args:
            user_id: 用户ID
            
        Returns:
            Optional[dict]: 会话数据，不存在返回None
        """
        key = cls.get_session_key(user_id)
        
        try:
            session_data = cls.get(key)
            
            if session_data:
                logger.debug(f'用户会话获取成功: user_id={user_id}')
                # 更新最后活动时间
                session_data['last_activity'] = timezone.now().isoformat()
                cls.set(key, session_data, cls.SESSION_TIMEOUT)
            
            return session_data
            
        except Exception as e:
            logger.error(f'获取用户会话失败: user_id={user_id}, error={e}')
            return None
    
    @classmethod
    def delete_session(cls, user_id: int) -> bool:
        """
        删除用户会话（用户登出）
        
        Args:
            user_id: 用户ID
            
        Returns:
            bool: 是否删除成功
        """
        key = cls.get_session_key(user_id)
        
        try:
            success = cls.invalidate(key)
            
            if success:
                logger.info(f'用户会话已删除: user_id={user_id}')
                # 同时从在线用户集合中移除
                cls.remove_online_user(user_id)
            
            return success
            
        except Exception as e:
            logger.error(f'删除用户会话失败: user_id={user_id}, error={e}')
            return False

    
    @classmethod
    def add_to_blacklist(cls, jti: str, user_id: int, 
                        timeout: Optional[int] = None) -> bool:
        """
        将JWT添加到黑名单
        
        Args:
            jti: JWT ID
            user_id: 用户ID
            timeout: 过期时间（秒），默认7天
            
        Returns:
            bool: 是否添加成功
        """
        if timeout is None:
            timeout = cls.BLACKLIST_TIMEOUT
        
        key = cls.get_blacklist_key(jti)
        
        try:
            blacklist_data = {
                'jti': jti,
                'user_id': user_id,
                'blacklisted_at': timezone.now().isoformat(),
            }
            
            success = cls.set(key, blacklist_data, timeout)
            
            if success:
                logger.info(f'JWT已加入黑名单: jti={jti}, user_id={user_id}')
            
            return success
            
        except Exception as e:
            logger.error(f'添加JWT到黑名单失败: jti={jti}, error={e}')
            return False
    
    @classmethod
    def is_blacklisted(cls, jti: str) -> bool:
        """
        检查JWT是否在黑名单中
        
        Args:
            jti: JWT ID
            
        Returns:
            bool: 是否在黑名单中
        """
        key = cls.get_blacklist_key(jti)
        
        try:
            exists = cls.exists(key)
            
            if exists:
                logger.debug(f'JWT在黑名单中: jti={jti}')
            
            return exists
            
        except Exception as e:
            logger.error(f'检查JWT黑名单失败: jti={jti}, error={e}')
            # 出错时保守处理，认为在黑名单中
            return True

    
    @classmethod
    def remove_from_blacklist(cls, jti: str) -> bool:
        """
        从黑名单中移除JWT（通常不需要，会自动过期）
        
        Args:
            jti: JWT ID
            
        Returns:
            bool: 是否移除成功
        """
        key = cls.get_blacklist_key(jti)
        
        try:
            success = cls.invalidate(key)
            
            if success:
                logger.info(f'JWT已从黑名单移除: jti={jti}')
            
            return success
            
        except Exception as e:
            logger.error(f'从黑名单移除JWT失败: jti={jti}, error={e}')
            return False
    
    @classmethod
    def add_online_user(cls, user_id: int) -> bool:
        """
        添加在线用户
        
        Args:
            user_id: 用户ID
            
        Returns:
            bool: 是否添加成功
        """
        key = cls.get_online_users_key()
        
        try:
            # 使用Redis的Set数据结构
            redis_client = cache.client.get_client()
            redis_client.sadd(key, user_id)
            # 设置过期时间
            redis_client.expire(key, cls.ONLINE_TIMEOUT)
            
            logger.debug(f'用户已添加到在线列表: user_id={user_id}')
            return True
            
        except Exception as e:
            logger.error(f'添加在线用户失败: user_id={user_id}, error={e}')
            return False

    
    @classmethod
    def remove_online_user(cls, user_id: int) -> bool:
        """
        移除在线用户
        
        Args:
            user_id: 用户ID
            
        Returns:
            bool: 是否移除成功
        """
        key = cls.get_online_users_key()
        
        try:
            redis_client = cache.client.get_client()
            redis_client.srem(key, user_id)
            
            logger.debug(f'用户已从在线列表移除: user_id={user_id}')
            return True
            
        except Exception as e:
            logger.error(f'移除在线用户失败: user_id={user_id}, error={e}')
            return False
    
    @classmethod
    def get_online_users(cls) -> list:
        """
        获取所有在线用户ID列表
        
        Returns:
            list: 在线用户ID列表
        """
        key = cls.get_online_users_key()
        
        try:
            redis_client = cache.client.get_client()
            user_ids = redis_client.smembers(key)
            
            # 转换为整数列表
            result = [int(uid) for uid in user_ids]
            
            logger.debug(f'获取在线用户列表: count={len(result)}')
            return result
            
        except Exception as e:
            logger.error(f'获取在线用户列表失败: {e}')
            return []
    
    @classmethod
    def get_online_count(cls) -> int:
        """
        获取在线用户数量
        
        Returns:
            int: 在线用户数量
        """
        key = cls.get_online_users_key()
        
        try:
            redis_client = cache.client.get_client()
            count = redis_client.scard(key)
            
            logger.debug(f'在线用户数量: {count}')
            return count
            
        except Exception as e:
            logger.error(f'获取在线用户数量失败: {e}')
            return 0
    
    @classmethod
    def is_user_online(cls, user_id: int) -> bool:
        """
        检查用户是否在线
        
        Args:
            user_id: 用户ID
            
        Returns:
            bool: 是否在线
        """
        key = cls.get_online_users_key()
        
        try:
            redis_client = cache.client.get_client()
            is_online = redis_client.sismember(key, user_id)
            
            return bool(is_online)
            
        except Exception as e:
            logger.error(f'检查用户在线状态失败: user_id={user_id}, error={e}')
            return False



class SearchCache(BaseCacheManager):
    """
    搜索缓存管理器
    
    管理搜索相关的缓存，支持：
    - 搜索热词统计和排名
    - 用户搜索历史
    - 搜索结果缓存
    - 搜索建议
    
    缓存键格式:
    - 热门搜索词: search:hot:keywords
    - 用户搜索历史: search:history:user:{user_id}
    - 搜索结果: search:result:{query_hash}
    - 搜索建议: search:suggestions:{prefix}
    
    默认过期时间: 1小时（结果）、7天（历史）、1天（热词）
    """
    
    # 搜索结果缓存过期时间：1小时
    RESULT_TIMEOUT = 3600
    
    # 搜索历史过期时间：7天
    HISTORY_TIMEOUT = 7 * 24 * 60 * 60
    
    # 热词缓存过期时间：1天
    HOT_KEYWORDS_TIMEOUT = 24 * 60 * 60
    
    # 搜索建议缓存过期时间：1小时
    SUGGESTIONS_TIMEOUT = 3600
    
    # 最大历史记录数
    MAX_HISTORY_SIZE = 50
    
    # 热词排行榜大小
    HOT_KEYWORDS_SIZE = 100
    
    @classmethod
    def get_hot_keywords_key(cls) -> str:
        """
        生成热门搜索词缓存键
        
        Returns:
            str: 缓存键
        """
        return 'search:hot:keywords'

    
    @classmethod
    def get_history_key(cls, user_id: int) -> str:
        """
        生成用户搜索历史缓存键
        
        Args:
            user_id: 用户ID
            
        Returns:
            str: 缓存键
        """
        return CacheKeyGenerator.generate('search', 'history', 'user', user_id)
    
    @classmethod
    def get_result_key(cls, query: str, filters: Optional[dict] = None) -> str:
        """
        生成搜索结果缓存键
        
        Args:
            query: 搜索关键词
            filters: 搜索过滤条件
            
        Returns:
            str: 缓存键
        """
        import hashlib
        
        # 生成查询哈希
        query_str = query
        if filters:
            query_str += json.dumps(filters, sort_keys=True)
        
        query_hash = hashlib.md5(query_str.encode()).hexdigest()
        
        return CacheKeyGenerator.generate('search', 'result', 'data', query_hash)
    
    @classmethod
    def get_suggestions_key(cls, prefix: str) -> str:
        """
        生成搜索建议缓存键
        
        Args:
            prefix: 搜索前缀
            
        Returns:
            str: 缓存键
        """
        return CacheKeyGenerator.generate('search', 'suggestions', 'prefix', prefix.lower())

    
    @classmethod
    def increment_keyword(cls, keyword: str, count: int = 1) -> Optional[int]:
        """
        增加搜索关键词计数
        
        Args:
            keyword: 搜索关键词
            count: 增加量（默认1）
            
        Returns:
            Optional[int]: 增加后的计数，失败返回None
        """
        key = cls.get_hot_keywords_key()
        
        try:
            redis_client = cache.client.get_client()
            # 使用Redis的Sorted Set，分数为搜索次数
            new_score = redis_client.zincrby(key, count, keyword)
            # 设置过期时间
            redis_client.expire(key, cls.HOT_KEYWORDS_TIMEOUT)
            
            logger.debug(f'搜索关键词计数增加: keyword={keyword}, new_score={new_score}')
            return int(new_score)
            
        except Exception as e:
            logger.error(f'增加搜索关键词计数失败: keyword={keyword}, error={e}')
            return None
    
    @classmethod
    def get_hot_keywords(cls, limit: int = 10) -> list:
        """
        获取热门搜索词列表
        
        Args:
            limit: 返回数量限制（默认10）
            
        Returns:
            list: 热门搜索词列表，每项包含 {'keyword': str, 'count': int}
        """
        key = cls.get_hot_keywords_key()
        
        try:
            redis_client = cache.client.get_client()
            # 获取分数最高的关键词（降序）
            results = redis_client.zrevrange(key, 0, limit - 1, withscores=True)
            
            hot_keywords = []
            for keyword, score in results:
                hot_keywords.append({
                    'keyword': keyword.decode() if isinstance(keyword, bytes) else keyword,
                    'count': int(score)
                })
            
            logger.debug(f'获取热门搜索词: count={len(hot_keywords)}')
            return hot_keywords
            
        except Exception as e:
            logger.error(f'获取热门搜索词失败: {e}')
            return []

    
    @classmethod
    def add_to_history(cls, user_id: int, keyword: str) -> bool:
        """
        添加搜索历史
        
        Args:
            user_id: 用户ID
            keyword: 搜索关键词
            
        Returns:
            bool: 是否添加成功
        """
        key = cls.get_history_key(user_id)
        
        try:
            redis_client = cache.client.get_client()
            
            # 使用Redis的List，最新的在前面
            # 先移除已存在的相同关键词（避免重复）
            redis_client.lrem(key, 0, keyword)
            # 添加到列表头部
            redis_client.lpush(key, keyword)
            # 保持列表大小
            redis_client.ltrim(key, 0, cls.MAX_HISTORY_SIZE - 1)
            # 设置过期时间
            redis_client.expire(key, cls.HISTORY_TIMEOUT)
            
            logger.debug(f'搜索历史已添加: user_id={user_id}, keyword={keyword}')
            
            # 同时增加热词计数
            cls.increment_keyword(keyword)
            
            return True
            
        except Exception as e:
            logger.error(f'添加搜索历史失败: user_id={user_id}, keyword={keyword}, error={e}')
            return False
    
    @classmethod
    def get_history(cls, user_id: int, limit: int = 10) -> list:
        """
        获取用户搜索历史
        
        Args:
            user_id: 用户ID
            limit: 返回数量限制（默认10）
            
        Returns:
            list: 搜索历史列表（按时间倒序）
        """
        key = cls.get_history_key(user_id)
        
        try:
            redis_client = cache.client.get_client()
            # 获取列表前N项
            history = redis_client.lrange(key, 0, limit - 1)
            
            # 解码字节串
            result = [item.decode() if isinstance(item, bytes) else item for item in history]
            
            logger.debug(f'获取搜索历史: user_id={user_id}, count={len(result)}')
            return result
            
        except Exception as e:
            logger.error(f'获取搜索历史失败: user_id={user_id}, error={e}')
            return []

    
    @classmethod
    def clear_history(cls, user_id: int) -> bool:
        """
        清空用户搜索历史
        
        Args:
            user_id: 用户ID
            
        Returns:
            bool: 是否清空成功
        """
        key = cls.get_history_key(user_id)
        
        try:
            success = cls.invalidate(key)
            
            if success:
                logger.info(f'搜索历史已清空: user_id={user_id}')
            
            return success
            
        except Exception as e:
            logger.error(f'清空搜索历史失败: user_id={user_id}, error={e}')
            return False
    
    @classmethod
    def remove_from_history(cls, user_id: int, keyword: str) -> bool:
        """
        从搜索历史中移除指定关键词
        
        Args:
            user_id: 用户ID
            keyword: 要移除的关键词
            
        Returns:
            bool: 是否移除成功
        """
        key = cls.get_history_key(user_id)
        
        try:
            redis_client = cache.client.get_client()
            # 移除所有匹配的项
            count = redis_client.lrem(key, 0, keyword)
            
            logger.debug(f'从搜索历史移除: user_id={user_id}, keyword={keyword}, count={count}')
            return count > 0
            
        except Exception as e:
            logger.error(f'从搜索历史移除失败: user_id={user_id}, keyword={keyword}, error={e}')
            return False

    
    @classmethod
    def cache_search_result(cls, query: str, results: Any, 
                           filters: Optional[dict] = None,
                           timeout: Optional[int] = None) -> bool:
        """
        缓存搜索结果
        
        Args:
            query: 搜索关键词
            results: 搜索结果
            filters: 搜索过滤条件
            timeout: 过期时间（秒），默认1小时
            
        Returns:
            bool: 是否缓存成功
        """
        if timeout is None:
            timeout = cls.RESULT_TIMEOUT
        
        key = cls.get_result_key(query, filters)
        
        try:
            cache_data = {
                'query': query,
                'filters': filters,
                'results': results,
                'cached_at': timezone.now().isoformat(),
            }
            
            success = cls.set(key, cache_data, timeout)
            
            if success:
                logger.debug(f'搜索结果已缓存: query={query}')
            
            return success
            
        except Exception as e:
            logger.error(f'缓存搜索结果失败: query={query}, error={e}')
            return False
    
    @classmethod
    def get_cached_result(cls, query: str, 
                         filters: Optional[dict] = None) -> Optional[Any]:
        """
        获取缓存的搜索结果
        
        Args:
            query: 搜索关键词
            filters: 搜索过滤条件
            
        Returns:
            Optional[Any]: 搜索结果，不存在返回None
        """
        key = cls.get_result_key(query, filters)
        
        try:
            cache_data = cls.get(key)
            
            if cache_data:
                logger.debug(f'搜索结果缓存命中: query={query}')
                return cache_data.get('results')
            
            logger.debug(f'搜索结果缓存未命中: query={query}')
            return None
            
        except Exception as e:
            logger.error(f'获取缓存搜索结果失败: query={query}, error={e}')
            return None

    
    @classmethod
    def set_suggestions(cls, prefix: str, suggestions: list,
                       timeout: Optional[int] = None) -> bool:
        """
        设置搜索建议
        
        Args:
            prefix: 搜索前缀
            suggestions: 建议列表
            timeout: 过期时间（秒），默认1小时
            
        Returns:
            bool: 是否设置成功
        """
        if timeout is None:
            timeout = cls.SUGGESTIONS_TIMEOUT
        
        key = cls.get_suggestions_key(prefix)
        
        try:
            success = cls.set(key, suggestions, timeout)
            
            if success:
                logger.debug(f'搜索建议已设置: prefix={prefix}, count={len(suggestions)}')
            
            return success
            
        except Exception as e:
            logger.error(f'设置搜索建议失败: prefix={prefix}, error={e}')
            return False
    
    @classmethod
    def get_suggestions(cls, prefix: str, limit: int = 10) -> list:
        """
        获取搜索建议
        
        Args:
            prefix: 搜索前缀
            limit: 返回数量限制（默认10）
            
        Returns:
            list: 搜索建议列表
        """
        key = cls.get_suggestions_key(prefix)
        
        try:
            suggestions = cls.get(key, default=[])
            
            if suggestions:
                logger.debug(f'搜索建议缓存命中: prefix={prefix}, count={len(suggestions)}')
                return suggestions[:limit]
            
            logger.debug(f'搜索建议缓存未命中: prefix={prefix}')
            return []
            
        except Exception as e:
            logger.error(f'获取搜索建议失败: prefix={prefix}, error={e}')
            return []
    
    @classmethod
    def get_keyword_rank(cls, keyword: str) -> Optional[int]:
        """
        获取关键词在热词榜中的排名
        
        Args:
            keyword: 搜索关键词
            
        Returns:
            Optional[int]: 排名（从1开始），不在榜单返回None
        """
        key = cls.get_hot_keywords_key()
        
        try:
            redis_client = cache.client.get_client()
            # 获取排名（降序，从0开始）
            rank = redis_client.zrevrank(key, keyword)
            
            if rank is not None:
                # 转换为从1开始的排名
                return rank + 1
            
            return None
            
        except Exception as e:
            logger.error(f'获取关键词排名失败: keyword={keyword}, error={e}')
            return None
