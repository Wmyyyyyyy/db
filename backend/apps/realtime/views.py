"""
Realtime application views.

This module contains API views for realtime functionality monitoring and management.
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser
from apps.common.response_utils import APIResponse
from django.core.cache import cache


@api_view(['GET'])
@permission_classes([IsAdminUser])
def redis_health_check(request):
    """
    Redis 健康检查接口
    
    检查 Redis 连接状态和基本功能
    """
    try:
        # 测试写入
        cache.set('health_check', 'ok', 10)
        
        # 测试读取
        result = cache.get('health_check')
        
        if result == 'ok':
            return APIResponse.success(data={
                'status': 'healthy',
                'message': 'Redis 连接正常'
            })
        else:
            return APIResponse.error(
                message='Redis 读取测试失败',
                code=500
            )
    except Exception as e:
        return APIResponse.error(
            message=f'Redis 连接失败: {str(e)}',
            code=500
        )


@api_view(['GET'])
@permission_classes([IsAdminUser])
def redis_stats(request):
    """
    获取 Redis 统计信息
    
    返回 Redis 的使用情况和性能指标
    """
    try:
        # 获取 Redis 客户端
        redis_client = cache.client.get_client()
        
        # 获取 Redis 信息
        info = redis_client.info()
        
        stats = {
            'used_memory': info.get('used_memory_human'),
            'used_memory_peak': info.get('used_memory_peak_human'),
            'connected_clients': info.get('connected_clients'),
            'total_commands_processed': info.get('total_commands_processed'),
            'keyspace_hits': info.get('keyspace_hits', 0),
            'keyspace_misses': info.get('keyspace_misses', 0),
            'uptime_in_seconds': info.get('uptime_in_seconds'),
            'uptime_in_days': info.get('uptime_in_days'),
        }
        
        # 计算命中率
        hits = stats['keyspace_hits']
        misses = stats['keyspace_misses']
        total = hits + misses
        
        if total > 0:
            stats['hit_rate'] = f"{(hits / total * 100):.2f}%"
        else:
            stats['hit_rate'] = "N/A"
        
        return APIResponse.success(data=stats)
        
    except Exception as e:
        return APIResponse.error(
            message=f'获取 Redis 统计信息失败: {str(e)}',
            code=500
        )


@api_view(['POST'])
@permission_classes([IsAdminUser])
def clear_cache(request):
    """
    清除缓存
    
    清除指定模式的缓存或全部缓存
    """
    try:
        pattern = request.data.get('pattern', None)
        
        if pattern:
            # 清除匹配模式的缓存
            redis_client = cache.client.get_client()
            keys = redis_client.keys(pattern)
            
            if keys:
                redis_client.delete(*keys)
                count = len(keys)
            else:
                count = 0
            
            return APIResponse.success(
                data={'cleared_count': count},
                message=f'已清除 {count} 个缓存键'
            )
        else:
            # 清除所有缓存
            cache.clear()
            return APIResponse.success(
                message='已清除所有缓存'
            )
            
    except Exception as e:
        return APIResponse.error(
            message=f'清除缓存失败: {str(e)}',
            code=500
        )


@api_view(['GET'])
@permission_classes([IsAdminUser])
def monitoring_overview(request):
    """
    监控概览接口
    
    返回系统整体健康状态和性能指标
    """
    try:
        from .monitoring import SystemMonitor
        
        health = SystemMonitor.get_overall_health()
        metrics = SystemMonitor.get_performance_metrics()
        
        return APIResponse.success(data={
            'health': health,
            'metrics': metrics,
        })
        
    except Exception as e:
        return APIResponse.error(
            message=f'获取监控概览失败: {str(e)}',
            code=500
        )


@api_view(['GET'])
@permission_classes([IsAdminUser])
def redis_monitoring(request):
    """
    Redis监控接口
    
    返回Redis详细监控信息
    """
    try:
        from .monitoring import RedisMonitor
        
        health = RedisMonitor.get_health_status()
        info = RedisMonitor.get_info()
        cache_keys = RedisMonitor.get_cache_keys_count()
        
        return APIResponse.success(data={
            'health': health,
            'info': info,
            'cache_keys': cache_keys,
        })
        
    except Exception as e:
        return APIResponse.error(
            message=f'获取Redis监控信息失败: {str(e)}',
            code=500
        )


@api_view(['GET'])
@permission_classes([IsAdminUser])
def websocket_monitoring(request):
    """
    WebSocket监控接口
    
    返回WebSocket详细监控信息
    """
    try:
        from .monitoring import WebSocketMonitor
        
        health = WebSocketMonitor.get_health_status()
        
        return APIResponse.success(data={
            'health': health,
        })
        
    except Exception as e:
        return APIResponse.error(
            message=f'获取WebSocket监控信息失败: {str(e)}',
            code=500
        )


@api_view(['POST'])
@permission_classes([IsAdminUser])
def reset_websocket_stats(request):
    """
    重置WebSocket统计信息
    
    清除WebSocket连接和消息统计数据
    """
    try:
        from .monitoring import WebSocketMonitor
        
        WebSocketMonitor.reset_stats()
        
        return APIResponse.success(message='WebSocket统计信息已重置')
        
    except Exception as e:
        return APIResponse.error(
            message=f'重置WebSocket统计信息失败: {str(e)}',
            code=500
        )
