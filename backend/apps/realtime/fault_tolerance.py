"""
故障处理和容错模块

提供Redis故障降级、WebSocket断线重连、数据一致性校验等功能
"""

import logging
from typing import Any, Optional, Callable
from functools import wraps
from django.core.cache import cache
from django.db import transaction

logger = logging.getLogger(__name__)


class RedisFallback:
    """Redis故障降级"""
    
    @staticmethod
    def with_fallback(fallback_func: Callable = None):
        """
        Redis操作装饰器，提供故障降级
        
        Args:
            fallback_func: 降级函数，Redis失败时调用
        """
        def decorator(func):
            @wraps(func)
            def wrapper(*args, **kwargs):
                try:
                    # 尝试执行Redis操作
                    return func(*args, **kwargs)
                except Exception as e:
                    logger.error(f"Redis操作失败，启用降级: {e}")
                    
                    # 执行降级逻辑
                    if fallback_func:
                        try:
                            return fallback_func(*args, **kwargs)
                        except Exception as fallback_error:
                            logger.error(f"降级操作也失败: {fallback_error}")
                            return None
                    return None
            
            return wrapper
        return decorator
    
    @staticmethod
    def get_from_db(content_type: str, content_id: int, field: str = 'like_count'):
        """
        从数据库获取数据（降级方案）
        
        Args:
            content_type: 内容类型
            content_id: 内容ID
            field: 字段名
        
        Returns:
            Any: 字段值
        """
        try:
            if content_type == 'blog':
                from apps.blogs.models import BlogPost
                obj = BlogPost.objects.get(id=content_id)
            elif content_type == 'question':
                from apps.qa.models import Question
                obj = Question.objects.get(id=content_id)
            else:
                return None
            
            return getattr(obj, field, None)
            
        except Exception as e:
            logger.error(f"从数据库获取数据失败: {e}")
            return None
    
    @staticmethod
    def check_redis_health() -> bool:
        """
        检查Redis健康状态
        
        Returns:
            bool: Redis是否健康
        """
        try:
            cache.set('health_check', 'ok', 10)
            result = cache.get('health_check')
            return result == 'ok'
        except Exception:
            return False



class WebSocketReconnection:
    """WebSocket断线重连管理"""
    
    # 重连配置
    MAX_RECONNECT_ATTEMPTS = 5
    RECONNECT_DELAY = 3  # 秒
    BACKOFF_MULTIPLIER = 1.5  # 退避倍数
    
    @staticmethod
    def get_reconnect_delay(attempt: int) -> float:
        """
        计算重连延迟（指数退避）
        
        Args:
            attempt: 重连尝试次数
        
        Returns:
            float: 延迟秒数
        """
        delay = WebSocketReconnection.RECONNECT_DELAY * (
            WebSocketReconnection.BACKOFF_MULTIPLIER ** (attempt - 1)
        )
        # 最大延迟30秒
        return min(delay, 30.0)
    
    @staticmethod
    def should_reconnect(attempt: int) -> bool:
        """
        判断是否应该重连
        
        Args:
            attempt: 重连尝试次数
        
        Returns:
            bool: 是否应该重连
        """
        return attempt <= WebSocketReconnection.MAX_RECONNECT_ATTEMPTS
    
    @staticmethod
    def log_reconnection(user_id: int, attempt: int, success: bool):
        """
        记录重连日志
        
        Args:
            user_id: 用户ID
            attempt: 尝试次数
            success: 是否成功
        """
        if success:
            logger.info(f"WebSocket重连成功: user_id={user_id}, attempt={attempt}")
        else:
            logger.warning(f"WebSocket重连失败: user_id={user_id}, attempt={attempt}")


class DataConsistencyChecker:
    """数据一致性校验"""
    
    @staticmethod
    def verify_like_count(content_type: str, content_id: int) -> bool:
        """
        校验点赞数一致性
        
        Args:
            content_type: 内容类型
            content_id: 内容ID
        
        Returns:
            bool: 是否一致
        """
        try:
            from .cache_manager import LikeCountCache
            
            # 获取缓存中的点赞数
            cached_count = LikeCountCache.get_count(content_type, content_id)
            
            # 获取数据库中的点赞数
            db_count = RedisFallback.get_from_db(content_type, content_id, 'like_count')
            
            if db_count is None:
                logger.warning(f"无法获取数据库点赞数: {content_type}:{content_id}")
                return False
            
            # 比较
            is_consistent = (cached_count == db_count)
            
            if not is_consistent:
                logger.warning(
                    f"点赞数不一致: {content_type}:{content_id}, "
                    f"缓存={cached_count}, 数据库={db_count}"
                )
            
            return is_consistent
            
        except Exception as e:
            logger.error(f"校验点赞数一致性失败: {e}")
            return False
    
    @staticmethod
    def fix_inconsistency(content_type: str, content_id: int) -> bool:
        """
        修复数据不一致
        
        Args:
            content_type: 内容类型
            content_id: 内容ID
        
        Returns:
            bool: 是否修复成功
        """
        try:
            from .cache_manager import LikeCountCache
            
            # 从数据库获取正确的值
            db_count = RedisFallback.get_from_db(content_type, content_id, 'like_count')
            
            if db_count is None:
                return False
            
            # 更新缓存
            key = LikeCountCache.get_key(content_type, content_id)
            cache.hset(key, 'count', db_count)
            cache.expire(key, 86400)
            
            logger.info(f"修复数据不一致: {content_type}:{content_id}, 更新为 {db_count}")
            return True
            
        except Exception as e:
            logger.error(f"修复数据不一致失败: {e}")
            return False
    
    @staticmethod
    def batch_verify_consistency(content_type: str, limit: int = 100) -> dict:
        """
        批量校验数据一致性
        
        Args:
            content_type: 内容类型
            limit: 检查数量限制
        
        Returns:
            dict: 校验结果统计
        """
        try:
            # 获取最近的内容ID列表
            if content_type == 'blog':
                from apps.blogs.models import BlogPost
                content_ids = BlogPost.objects.filter(
                    status='published'
                ).order_by('-created_at')[:limit].values_list('id', flat=True)
            elif content_type == 'question':
                from apps.qa.models import Question
                content_ids = Question.objects.filter(
                    status='active'
                ).order_by('-created_at')[:limit].values_list('id', flat=True)
            else:
                return {}
            
            # 批量校验
            total = len(content_ids)
            consistent = 0
            inconsistent = 0
            fixed = 0
            
            for content_id in content_ids:
                is_consistent = DataConsistencyChecker.verify_like_count(
                    content_type, content_id
                )
                
                if is_consistent:
                    consistent += 1
                else:
                    inconsistent += 1
                    # 尝试修复
                    if DataConsistencyChecker.fix_inconsistency(content_type, content_id):
                        fixed += 1
            
            result = {
                'total': total,
                'consistent': consistent,
                'inconsistent': inconsistent,
                'fixed': fixed,
                'consistency_rate': (consistent / total * 100) if total > 0 else 0,
            }
            
            logger.info(f"批量校验完成: {result}")
            return result
            
        except Exception as e:
            logger.error(f"批量校验数据一致性失败: {e}")
            return {}


class CircuitBreaker:
    """熔断器"""
    
    def __init__(self, failure_threshold: int = 5, timeout: int = 60):
        """
        初始化熔断器
        
        Args:
            failure_threshold: 失败阈值
            timeout: 熔断超时时间（秒）
        """
        self.failure_threshold = failure_threshold
        self.timeout = timeout
        self.failure_count = 0
        self.last_failure_time = None
        self.state = 'closed'  # closed, open, half_open
    
    def call(self, func: Callable, *args, **kwargs) -> Any:
        """
        通过熔断器调用函数
        
        Args:
            func: 要调用的函数
            *args: 位置参数
            **kwargs: 关键字参数
        
        Returns:
            Any: 函数返回值
        """
        import time
        
        # 检查熔断器状态
        if self.state == 'open':
            # 检查是否可以进入半开状态
            if time.time() - self.last_failure_time >= self.timeout:
                self.state = 'half_open'
                logger.info("熔断器进入半开状态")
            else:
                raise Exception("熔断器开启，拒绝请求")
        
        try:
            # 执行函数
            result = func(*args, **kwargs)
            
            # 成功，重置计数
            if self.state == 'half_open':
                self.state = 'closed'
                logger.info("熔断器关闭")
            
            self.failure_count = 0
            return result
            
        except Exception as e:
            # 失败，增加计数
            self.failure_count += 1
            self.last_failure_time = time.time()
            
            # 检查是否达到阈值
            if self.failure_count >= self.failure_threshold:
                self.state = 'open'
                logger.warning(f"熔断器开启: 失败次数={self.failure_count}")
            
            raise e
