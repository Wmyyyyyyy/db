"""
搜索结果缓存工具
"""

from django.core.cache import cache
import hashlib
import json
import logging

logger = logging.getLogger(__name__)


class SearchCache:
    """搜索结果缓存管理"""
    
    # 缓存前缀
    CACHE_PREFIX = 'search'
    
    # 缓存时间（秒）
    CACHE_TIMEOUT = 300  # 5分钟
    
    @classmethod
    def _generate_cache_key(cls, query, search_type='all', page=1, page_size=20, sort='relevance'):
        """
        生成缓存键
        
        Args:
            query: 搜索关键词
            search_type: 搜索类型
            page: 页码
            page_size: 每页数量
            sort: 排序方式
        
        Returns:
            str: 缓存键
        """
        # 创建参数字典
        params = {
            'query': query.lower().strip(),
            'type': search_type,
            'page': page,
            'page_size': page_size,
            'sort': sort
        }
        
        # 生成MD5哈希
        params_str = json.dumps(params, sort_keys=True)
        hash_key = hashlib.md5(params_str.encode()).hexdigest()
        
        return f'{cls.CACHE_PREFIX}:{hash_key}'
    
    @classmethod
    def get(cls, query, search_type='all', page=1, page_size=20, sort='relevance'):
        """
        获取缓存的搜索结果
        
        Args:
            query: 搜索关键词
            search_type: 搜索类型
            page: 页码
            page_size: 每页数量
            sort: 排序方式
        
        Returns:
            dict or None: 缓存的搜索结果，如果不存在返回None
        """
        try:
            cache_key = cls._generate_cache_key(query, search_type, page, page_size, sort)
            result = cache.get(cache_key)
            
            if result:
                logger.info(f'搜索缓存命中: {query} (type={search_type}, page={page})')
            
            return result
        except Exception as e:
            logger.error(f'获取搜索缓存失败: {str(e)}')
            return None
    
    @classmethod
    def set(cls, query, result, search_type='all', page=1, page_size=20, sort='relevance', timeout=None):
        """
        设置搜索结果缓存
        
        Args:
            query: 搜索关键词
            result: 搜索结果
            search_type: 搜索类型
            page: 页码
            page_size: 每页数量
            sort: 排序方式
            timeout: 缓存超时时间（秒），默认使用CACHE_TIMEOUT
        """
        try:
            cache_key = cls._generate_cache_key(query, search_type, page, page_size, sort)
            timeout = timeout or cls.CACHE_TIMEOUT
            
            cache.set(cache_key, result, timeout)
            logger.info(f'搜索结果已缓存: {query} (type={search_type}, page={page}, timeout={timeout}s)')
        except Exception as e:
            logger.error(f'设置搜索缓存失败: {str(e)}')
    
    @classmethod
    def invalidate(cls, query=None):
        """
        清除搜索缓存
        
        Args:
            query: 搜索关键词，如果为None则清除所有搜索缓存
        """
        try:
            if query:
                # 清除特定关键词的所有缓存
                # 注意：这需要遍历所有可能的参数组合，实际使用中可能需要优化
                for search_type in ['all', 'blog', 'question', 'column', 'user']:
                    for page in range(1, 11):  # 假设最多10页
                        for sort in ['relevance', 'time', 'views', 'likes', 'answers', 'subscribers', 'followers']:
                            cache_key = cls._generate_cache_key(query, search_type, page, 20, sort)
                            cache.delete(cache_key)
                
                logger.info(f'已清除搜索缓存: {query}')
            else:
                # 清除所有搜索缓存（需要Redis支持pattern删除）
                try:
                    from django.core.cache.backends.redis import RedisCache
                    if isinstance(cache, RedisCache):
                        cache.delete_pattern(f'{cls.CACHE_PREFIX}:*')
                        logger.info('已清除所有搜索缓存')
                except Exception:
                    logger.warning('无法批量清除缓存，请使用Redis缓存后端')
        except Exception as e:
            logger.error(f'清除搜索缓存失败: {str(e)}')


class HotKeywordsCache:
    """热门搜索词缓存"""
    
    CACHE_KEY = 'search:hot_keywords'
    CACHE_TIMEOUT = 3600  # 1小时
    
    @classmethod
    def get(cls):
        """获取缓存的热门搜索词"""
        try:
            result = cache.get(cls.CACHE_KEY)
            if result:
                logger.info('热门搜索词缓存命中')
            return result
        except Exception as e:
            logger.error(f'获取热门搜索词缓存失败: {str(e)}')
            return None
    
    @classmethod
    def set(cls, keywords, timeout=None):
        """设置热门搜索词缓存"""
        try:
            timeout = timeout or cls.CACHE_TIMEOUT
            cache.set(cls.CACHE_KEY, keywords, timeout)
            logger.info(f'热门搜索词已缓存 (timeout={timeout}s)')
        except Exception as e:
            logger.error(f'设置热门搜索词缓存失败: {str(e)}')
    
    @classmethod
    def invalidate(cls):
        """清除热门搜索词缓存"""
        try:
            cache.delete(cls.CACHE_KEY)
            logger.info('已清除热门搜索词缓存')
        except Exception as e:
            logger.error(f'清除热门搜索词缓存失败: {str(e)}')
