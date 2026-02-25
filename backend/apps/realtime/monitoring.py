"""
Redis和WebSocket监控模块

提供Redis缓存和WebSocket连接的监控功能，包括：
- Redis连接状态监控
- Redis性能指标收集
- WebSocket连接数监控
- WebSocket消息统计
- 系统健康检查
"""

import logging
import time
from typing import Dict, Any, Optional
from django.core.cache import cache
from django.utils import timezone
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync

logger = logging.getLogger(__name__)


class RedisMonitor:
    """Redis监控类"""
    
    # 监控指标缓存键
    STATS_KEY = "monitoring:redis:stats"
    HEALTH_CHECK_KEY = "monitoring:redis:health"
    
    @classmethod
    def check_connection(cls) -> bool:
        """
        检查Redis连接状态
        
        Returns:
            bool: 连接是否正常
        """
        try:
            # 尝试设置和获取测试键
            test_key = cls.HEALTH_CHECK_KEY
            test_value = f"ok_{int(time.time())}"
            
            cache.set(test_key, test_value, 10)
            result = cache.get(test_key)
            
            is_healthy = (result == test_value)
            
            if is_healthy:
                logger.debug("Redis连接正常")
            else:
                logger.warning("Redis连接异常：测试值不匹配")
            
            return is_healthy
            
        except Exception as e:
            logger.error(f"Redis连接检查失败: {e}")
            return False

    @classmethod
    def get_info(cls) -> Dict[str, Any]:
        """
        获取Redis服务器信息
        
        Returns:
            dict: Redis服务器信息
        """
        try:
            # 获取Redis客户端
            redis_client = cache.client.get_client()
            info = redis_client.info()
            
            return {
                'server': {
                    'redis_version': info.get('redis_version'),
                    'os': info.get('os'),
                    'uptime_in_seconds': info.get('uptime_in_seconds'),
                    'uptime_in_days': info.get('uptime_in_days'),
                },
                'clients': {
                    'connected_clients': info.get('connected_clients'),
                    'blocked_clients': info.get('blocked_clients'),
                },
                'memory': {
                    'used_memory': info.get('used_memory'),
                    'used_memory_human': info.get('used_memory_human'),
                    'used_memory_peak': info.get('used_memory_peak'),
                    'used_memory_peak_human': info.get('used_memory_peak_human'),
                    'maxmemory': info.get('maxmemory'),
                    'maxmemory_human': info.get('maxmemory_human'),
                },
                'stats': {
                    'total_connections_received': info.get('total_connections_received'),
                    'total_commands_processed': info.get('total_commands_processed'),
                    'instantaneous_ops_per_sec': info.get('instantaneous_ops_per_sec'),
                    'keyspace_hits': info.get('keyspace_hits'),
                    'keyspace_misses': info.get('keyspace_misses'),
                },
                'persistence': {
                    'rdb_last_save_time': info.get('rdb_last_save_time'),
                    'rdb_changes_since_last_save': info.get('rdb_changes_since_last_save'),
                },
            }
            
        except Exception as e:
            logger.error(f"获取Redis信息失败: {e}")
            return {}

    @classmethod
    def get_stats(cls) -> Dict[str, Any]:
        """
        获取Redis统计信息
        
        Returns:
            dict: 统计信息
        """
        try:
            redis_client = cache.client.get_client()
            info = redis_client.info()
            
            # 计算命中率
            hits = info.get('keyspace_hits', 0)
            misses = info.get('keyspace_misses', 0)
            total = hits + misses
            hit_rate = (hits / total * 100) if total > 0 else 0
            
            # 计算内存使用率
            used_memory = info.get('used_memory', 0)
            maxmemory = info.get('maxmemory', 0)
            memory_usage = (used_memory / maxmemory * 100) if maxmemory > 0 else 0
            
            stats = {
                'connection_status': 'connected' if cls.check_connection() else 'disconnected',
                'connected_clients': info.get('connected_clients', 0),
                'used_memory_human': info.get('used_memory_human', '0B'),
                'memory_usage_percent': round(memory_usage, 2),
                'total_commands_processed': info.get('total_commands_processed', 0),
                'ops_per_sec': info.get('instantaneous_ops_per_sec', 0),
                'keyspace_hits': hits,
                'keyspace_misses': misses,
                'hit_rate_percent': round(hit_rate, 2),
                'uptime_in_days': info.get('uptime_in_days', 0),
                'last_check': timezone.now().isoformat(),
            }
            
            # 缓存统计信息（5分钟）
            cache.set(cls.STATS_KEY, stats, 300)
            
            return stats
            
        except Exception as e:
            logger.error(f"获取Redis统计信息失败: {e}")
            # 尝试从缓存获取上次的统计信息
            cached_stats = cache.get(cls.STATS_KEY)
            if cached_stats:
                cached_stats['connection_status'] = 'error'
                return cached_stats
            return {
                'connection_status': 'error',
                'error': str(e)
            }

    @classmethod
    def _count_pattern_keys(cls, redis_client, pattern: str) -> int:
        """Count keys by pattern with SCAN to avoid KEYS blocking."""
        count = 0
        cursor = 0

        while True:
            cursor, keys = redis_client.scan(
                cursor=cursor,
                match=pattern,
                count=500,
            )
            count += len(keys)
            if cursor == 0:
                break

        return count

    @classmethod
    def get_cache_keys_count(cls) -> Dict[str, int]:
        """
        获取各类缓存键的数量
        
        Returns:
            dict: 各类缓存键数量
        """
        try:
            redis_client = cache.client.get_client()
            
            patterns = {
                'likes': 'interactions:likes:*',
                'hot_content': 'blogs:hot:*',
                'sessions': 'users:session:*',
                'search': 'search:*',
                'notifications': 'notifications:*',
            }
            
            counts = {}
            for name, pattern in patterns.items():
                counts[name] = cls._count_pattern_keys(redis_client, pattern)
            
            # 总键数
            info = redis_client.info('keyspace')
            db_info = info.get('db0', {})
            counts['total'] = db_info.get('keys', 0) if isinstance(db_info, dict) else 0
            
            return counts
            
        except Exception as e:
            logger.error(f"获取缓存键数量失败: {e}")
            return {}
    
    @classmethod
    def get_health_status(cls) -> Dict[str, Any]:
        """
        获取Redis健康状态
        
        Returns:
            dict: 健康状态信息
        """
        is_healthy = cls.check_connection()
        stats = cls.get_stats()
        
        # 判断健康状态
        warnings = []
        
        # 检查命中率
        hit_rate = stats.get('hit_rate_percent', 0)
        if hit_rate < 70:
            warnings.append(f"缓存命中率较低: {hit_rate}%")
        
        # 检查内存使用
        memory_usage = stats.get('memory_usage_percent', 0)
        if memory_usage > 80:
            warnings.append(f"内存使用率过高: {memory_usage}%")
        
        # 检查连接数
        connected_clients = stats.get('connected_clients', 0)
        if connected_clients > 100:
            warnings.append(f"连接数较多: {connected_clients}")
        
        return {
            'status': 'healthy' if is_healthy and not warnings else 'warning' if is_healthy else 'error',
            'is_connected': is_healthy,
            'warnings': warnings,
            'stats': stats,
            'checked_at': timezone.now().isoformat(),
        }


class WebSocketMonitor:
    """WebSocket监控类"""
    
    # 监控指标缓存键
    CONNECTIONS_KEY = "monitoring:websocket:connections"
    MESSAGES_KEY = "monitoring:websocket:messages"
    STATS_KEY = "monitoring:websocket:stats"

    @classmethod
    def record_connection(cls, user_id: int, action: str, channel_name: str = None):
        """
        记录WebSocket连接事件
        
        Args:
            user_id: 用户ID
            action: 动作（connect/disconnect）
            channel_name: 频道名称
        """
        try:
            timestamp = timezone.now().isoformat()
            
            # 记录连接日志
            logger.info(
                f"WebSocket {action}: user_id={user_id}, "
                f"channel={channel_name}, time={timestamp}"
            )
            
            # 更新连接计数
            if action == 'connect':
                cache.hincrby(cls.CONNECTIONS_KEY, 'total_connections', 1)
                cache.hincrby(cls.CONNECTIONS_KEY, 'active_connections', 1)
            elif action == 'disconnect':
                cache.hincrby(cls.CONNECTIONS_KEY, 'active_connections', -1)
            
            # 设置过期时间（24小时）
            cache.expire(cls.CONNECTIONS_KEY, 86400)
            
        except Exception as e:
            logger.error(f"记录WebSocket连接失败: {e}")
    
    @classmethod
    def record_message(cls, message_type: str, user_id: int = None, success: bool = True):
        """
        记录WebSocket消息事件
        
        Args:
            message_type: 消息类型
            user_id: 用户ID
            success: 是否成功
        """
        try:
            timestamp = timezone.now().isoformat()
            
            # 记录消息日志
            logger.debug(
                f"WebSocket message: type={message_type}, "
                f"user_id={user_id}, success={success}, time={timestamp}"
            )
            
            # 更新消息计数
            cache.hincrby(cls.MESSAGES_KEY, 'total_messages', 1)
            if success:
                cache.hincrby(cls.MESSAGES_KEY, 'successful_messages', 1)
            else:
                cache.hincrby(cls.MESSAGES_KEY, 'failed_messages', 1)
            
            # 按类型统计
            type_key = f"type_{message_type}"
            cache.hincrby(cls.MESSAGES_KEY, type_key, 1)
            
            # 设置过期时间（24小时）
            cache.expire(cls.MESSAGES_KEY, 86400)
            
        except Exception as e:
            logger.error(f"记录WebSocket消息失败: {e}")

    @classmethod
    def get_active_connections(cls) -> int:
        """
        获取当前活跃连接数
        
        Returns:
            int: 活跃连接数
        """
        try:
            count = cache.hget(cls.CONNECTIONS_KEY, 'active_connections')
            return int(count) if count else 0
        except Exception as e:
            logger.error(f"获取活跃连接数失败: {e}")
            return 0
    
    @classmethod
    def get_stats(cls) -> Dict[str, Any]:
        """
        获取WebSocket统计信息
        
        Returns:
            dict: 统计信息
        """
        try:
            # 连接统计
            total_connections = cache.hget(cls.CONNECTIONS_KEY, 'total_connections') or 0
            active_connections = cache.hget(cls.CONNECTIONS_KEY, 'active_connections') or 0
            
            # 消息统计
            total_messages = cache.hget(cls.MESSAGES_KEY, 'total_messages') or 0
            successful_messages = cache.hget(cls.MESSAGES_KEY, 'successful_messages') or 0
            failed_messages = cache.hget(cls.MESSAGES_KEY, 'failed_messages') or 0
            
            # 计算成功率
            success_rate = 0
            if int(total_messages) > 0:
                success_rate = int(successful_messages) / int(total_messages) * 100
            
            stats = {
                'connections': {
                    'total': int(total_connections),
                    'active': int(active_connections),
                },
                'messages': {
                    'total': int(total_messages),
                    'successful': int(successful_messages),
                    'failed': int(failed_messages),
                    'success_rate_percent': round(success_rate, 2),
                },
                'last_check': timezone.now().isoformat(),
            }
            
            # 缓存统计信息（5分钟）
            cache.set(cls.STATS_KEY, stats, 300)
            
            return stats
            
        except Exception as e:
            logger.error(f"获取WebSocket统计信息失败: {e}")
            # 尝试从缓存获取上次的统计信息
            cached_stats = cache.get(cls.STATS_KEY)
            return cached_stats if cached_stats else {}

    @classmethod
    def get_health_status(cls) -> Dict[str, Any]:
        """
        获取WebSocket健康状态
        
        Returns:
            dict: 健康状态信息
        """
        stats = cls.get_stats()
        
        # 判断健康状态
        warnings = []
        
        # 检查活跃连接数
        active_connections = stats.get('connections', {}).get('active', 0)
        if active_connections > 1000:
            warnings.append(f"活跃连接数过多: {active_connections}")
        
        # 检查消息成功率
        success_rate = stats.get('messages', {}).get('success_rate_percent', 100)
        if success_rate < 95:
            warnings.append(f"消息成功率较低: {success_rate}%")
        
        # 检查失败消息数
        failed_messages = stats.get('messages', {}).get('failed', 0)
        if failed_messages > 100:
            warnings.append(f"失败消息数较多: {failed_messages}")
        
        return {
            'status': 'healthy' if not warnings else 'warning',
            'warnings': warnings,
            'stats': stats,
            'checked_at': timezone.now().isoformat(),
        }
    
    @classmethod
    def reset_stats(cls):
        """重置统计信息"""
        try:
            cache.delete(cls.CONNECTIONS_KEY)
            cache.delete(cls.MESSAGES_KEY)
            cache.delete(cls.STATS_KEY)
            logger.info("WebSocket统计信息已重置")
        except Exception as e:
            logger.error(f"重置WebSocket统计信息失败: {e}")


class SystemMonitor:
    """系统监控类"""
    
    @classmethod
    def get_overall_health(cls) -> Dict[str, Any]:
        """
        获取系统整体健康状态
        
        Returns:
            dict: 整体健康状态
        """
        redis_health = RedisMonitor.get_health_status()
        websocket_health = WebSocketMonitor.get_health_status()
        
        # 判断整体状态
        statuses = [redis_health['status'], websocket_health['status']]
        if 'error' in statuses:
            overall_status = 'error'
        elif 'warning' in statuses:
            overall_status = 'warning'
        else:
            overall_status = 'healthy'
        
        return {
            'status': overall_status,
            'components': {
                'redis': redis_health,
                'websocket': websocket_health,
            },
            'checked_at': timezone.now().isoformat(),
        }
    
    @classmethod
    def get_performance_metrics(cls) -> Dict[str, Any]:
        """
        获取性能指标
        
        Returns:
            dict: 性能指标
        """
        redis_stats = RedisMonitor.get_stats()
        websocket_stats = WebSocketMonitor.get_stats()
        cache_keys = RedisMonitor.get_cache_keys_count()
        
        return {
            'redis': {
                'ops_per_sec': redis_stats.get('ops_per_sec', 0),
                'hit_rate_percent': redis_stats.get('hit_rate_percent', 0),
                'memory_usage_percent': redis_stats.get('memory_usage_percent', 0),
                'cache_keys': cache_keys,
            },
            'websocket': {
                'active_connections': websocket_stats.get('connections', {}).get('active', 0),
                'message_success_rate': websocket_stats.get('messages', {}).get('success_rate_percent', 0),
            },
            'collected_at': timezone.now().isoformat(),
        }
