"""
Redis 和 WebSocket 监控模块

提供 Redis 缓存和 WebSocket 连接的监控功能，包括：
- Redis 连接状态监控
- Redis 性能指标收集
- WebSocket 连接数监控
- WebSocket 消息统计
- 系统健康检查
"""

import json
import logging
import time
from typing import Dict, Any, Optional
from django.core.cache import cache
from django.utils import timezone
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync

logger = logging.getLogger(__name__)


class RedisMonitor:
    """Redis 监控类"""
    
    # 监控指标缓存键
    STATS_KEY = "monitoring:redis:stats"
    HEALTH_CHECK_KEY = "monitoring:redis:health"
    
    @classmethod
    def check_connection(cls) -> bool:
        """
        检查 Redis 连接状态
        
        Returns:
            bool: 连接是否正常
        """
        try:
            redis_client = cache.client.get_client()
            test_key = cls.HEALTH_CHECK_KEY
            test_value = f"ok_{int(time.time())}"
            
            redis_client.setex(test_key, 10, test_value)
            result = redis_client.get(test_key)
            
            is_healthy = (result and result.decode() == test_value)
            
            if is_healthy:
                logger.debug("Redis 连接正常")
            else:
                logger.warning("Redis 连接异常：测试值不匹配")
            
            return is_healthy
            
        except Exception as e:
            logger.error(f"Redis 连接检查失败：{e}")
            return False

    @classmethod
    def get_info(cls) -> Dict[str, Any]:
        """
        获取 Redis 服务器信息
        
        Returns:
            dict: Redis 服务器信息
        """
        try:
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
            logger.error(f"获取 Redis 信息失败：{e}")
            return {}

    @classmethod
    def get_stats(cls) -> Dict[str, Any]:
        """
        获取 Redis 统计信息
        
        Returns:
            dict: 统计信息
        """
        try:
            redis_client = cache.client.get_client()
            info = redis_client.info()
            
            hits = info.get('keyspace_hits', 0)
            misses = info.get('keyspace_misses', 0)
            total = hits + misses
            hit_rate = (hits / total * 100) if total > 0 else 0
            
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
            
            redis_client.setex(cls.STATS_KEY, 300, json.dumps(stats))
            
            return stats
            
        except Exception as e:
            logger.error(f"获取 Redis 统计信息失败：{e}")
            redis_client = cache.client.get_client()
            cached_stats = redis_client.get(cls.STATS_KEY)
            if cached_stats:
                cached_stats = json.loads(cached_stats)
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
            
            info = redis_client.info('keyspace')
            db_info = info.get('db0', {})
            counts['total'] = db_info.get('keys', 0) if isinstance(db_info, dict) else 0
            
            return counts
            
        except Exception as e:
            logger.error(f"获取缓存键数量失败：{e}")
            return {}
    
    @classmethod
    def get_health_status(cls) -> Dict[str, Any]:
        """
        获取 Redis 健康状态
        
        Returns:
            dict: 健康状态信息
        """
        is_healthy = cls.check_connection()
        stats = cls.get_stats()
        
        warnings = []
        
        hit_rate = stats.get('hit_rate_percent', 0)
        if hit_rate < 70:
            warnings.append(f"缓存命中率较低：{hit_rate}%")
        
        memory_usage = stats.get('memory_usage_percent', 0)
        if memory_usage > 80:
            warnings.append(f"内存使用率过高：{memory_usage}%")
        
        connected_clients = stats.get('connected_clients', 0)
        if connected_clients > 100:
            warnings.append(f"连接数较多：{connected_clients}")
        
        return {
            'status': 'healthy' if is_healthy and not warnings else 'warning' if is_healthy else 'error',
            'is_connected': is_healthy,
            'warnings': warnings,
            'stats': stats,
            'checked_at': timezone.now().isoformat(),
        }


class WebSocketMonitor:
    """WebSocket 监控类"""
    
    CONNECTIONS_KEY = "monitoring:websocket:connections"
    MESSAGES_KEY = "monitoring:websocket:messages"
    STATS_KEY = "monitoring:websocket:stats"

    @classmethod
    def record_connection(cls, user_id: int, action: str, channel_name: str = None):
        """
        记录 WebSocket 连接事件
        
        Args:
            user_id: 用户 ID
            action: 动作（connect/disconnect）
            channel_name: 频道名称
        """
        try:
            redis_client = cache.client.get_client()
            timestamp = timezone.now().isoformat()
            
            logger.info(
                f"WebSocket {action}: user_id={user_id}, "
                f"channel={channel_name}, time={timestamp}"
            )
            
            if action == 'connect':
                redis_client.hincrby(cls.CONNECTIONS_KEY, 'total_connections', 1)
                redis_client.hincrby(cls.CONNECTIONS_KEY, 'active_connections', 1)
            elif action == 'disconnect':
                redis_client.hincrby(cls.CONNECTIONS_KEY, 'active_connections', -1)
            
            redis_client.expire(cls.CONNECTIONS_KEY, 86400)
            
        except Exception as e:
            logger.error(f"记录 WebSocket 连接失败：{e}")
    
    @classmethod
    def record_message(cls, message_type: str, user_id: int = None, success: bool = True):
        """
        记录 WebSocket 消息事件
        
        Args:
            message_type: 消息类型
            user_id: 用户 ID
            success: 是否成功
        """
        try:
            redis_client = cache.client.get_client()
            timestamp = timezone.now().isoformat()
            
            logger.debug(
                f"WebSocket message: type={message_type}, "
                f"user_id={user_id}, success={success}, time={timestamp}"
            )
            
            redis_client.hincrby(cls.MESSAGES_KEY, 'total_messages', 1)
            if success:
                redis_client.hincrby(cls.MESSAGES_KEY, 'successful_messages', 1)
            else:
                redis_client.hincrby(cls.MESSAGES_KEY, 'failed_messages', 1)
            
            type_key = f"type_{message_type}"
            redis_client.hincrby(cls.MESSAGES_KEY, type_key, 1)
            
            redis_client.expire(cls.MESSAGES_KEY, 86400)
            
        except Exception as e:
            logger.error(f"记录 WebSocket 消息失败：{e}")

    @classmethod
    def get_active_connections(cls) -> int:
        """
        获取当前活跃连接数
        
        Returns:
            int: 活跃连接数
        """
        try:
            redis_client = cache.client.get_client()
            count = redis_client.hget(cls.CONNECTIONS_KEY, 'active_connections')
            return int(count) if count else 0
        except Exception as e:
            logger.error(f"获取活跃连接数失败：{e}")
            return 0
    
    @classmethod
    def get_stats(cls) -> Dict[str, Any]:
        """
        获取 WebSocket 统计信息
        
        Returns:
            dict: 统计信息
        """
        try:
            redis_client = cache.client.get_client()
            
            total_connections = redis_client.hget(cls.CONNECTIONS_KEY, 'total_connections') or 0
            active_connections = redis_client.hget(cls.CONNECTIONS_KEY, 'active_connections') or 0
            
            total_messages = redis_client.hget(cls.MESSAGES_KEY, 'total_messages') or 0
            successful_messages = redis_client.hget(cls.MESSAGES_KEY, 'successful_messages') or 0
            failed_messages = redis_client.hget(cls.MESSAGES_KEY, 'failed_messages') or 0
            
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
            
            redis_client.setex(cls.STATS_KEY, 300, json.dumps(stats))
            
            return stats
            
        except Exception as e:
            logger.error(f"获取 WebSocket 统计信息失败：{e}")
            redis_client = cache.client.get_client()
            cached_stats = redis_client.get(cls.STATS_KEY)
            if cached_stats:
                return json.loads(cached_stats)
            return {}

    @classmethod
    def get_health_status(cls) -> Dict[str, Any]:
        """
        获取 WebSocket 健康状态
        
        Returns:
            dict: 健康状态信息
        """
        stats = cls.get_stats()
        
        warnings = []
        
        active_connections = stats.get('connections', {}).get('active', 0)
        if active_connections > 1000:
            warnings.append(f"活跃连接数过多：{active_connections}")
        
        success_rate = stats.get('messages', {}).get('success_rate_percent', 100)
        if success_rate < 95:
            warnings.append(f"消息成功率较低：{success_rate}%")
        
        failed_messages = stats.get('messages', {}).get('failed', 0)
        if failed_messages > 100:
            warnings.append(f"失败消息数较多：{failed_messages}")
        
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
            redis_client = cache.client.get_client()
            redis_client.delete(cls.CONNECTIONS_KEY)
            redis_client.delete(cls.MESSAGES_KEY)
            redis_client.delete(cls.STATS_KEY)
            logger.info("WebSocket 统计信息已重置")
        except Exception as e:
            logger.error(f"重置 WebSocket 统计信息失败：{e}")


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
