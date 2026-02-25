"""
Realtime application views.

This module contains API views for realtime functionality monitoring and management.
"""

from django.core.cache import cache
from rest_framework.decorators import api_view, permission_classes

from apps.common.permissions import IsAdminUser
from apps.common.response_utils import APIResponse

from .snapshot import build_monitoring_snapshot


def _scan_keys(redis_client, pattern: str):
    """Collect keys by SCAN to avoid blocking Redis with KEYS."""
    cursor = 0
    matched = []

    while True:
        cursor, keys = redis_client.scan(cursor=cursor, match=pattern, count=500)
        matched.extend(keys)
        if cursor == 0:
            break

    return matched


@api_view(["GET"])
@permission_classes([IsAdminUser])
def redis_health_check(request):
    """Redis health check endpoint."""
    try:
        cache.set("health_check", "ok", 10)
        result = cache.get("health_check")

        if result == "ok":
            return APIResponse.success(
                data={
                    "status": "healthy",
                    "message": "Redis connection is healthy",
                }
            )

        return APIResponse.error(
            message="Redis read/write check failed",
            code=500,
        )
    except Exception as e:
        return APIResponse.error(
            message=f"Redis health check failed: {str(e)}",
            code=500,
        )


@api_view(["GET"])
@permission_classes([IsAdminUser])
def redis_stats(request):
    """Return Redis stats."""
    try:
        redis_client = cache.client.get_client()
        info = redis_client.info()

        stats = {
            "used_memory": info.get("used_memory_human"),
            "used_memory_peak": info.get("used_memory_peak_human"),
            "connected_clients": info.get("connected_clients"),
            "total_commands_processed": info.get("total_commands_processed"),
            "keyspace_hits": info.get("keyspace_hits", 0),
            "keyspace_misses": info.get("keyspace_misses", 0),
            "uptime_in_seconds": info.get("uptime_in_seconds"),
            "uptime_in_days": info.get("uptime_in_days"),
        }

        hits = stats["keyspace_hits"]
        misses = stats["keyspace_misses"]
        total = hits + misses

        if total > 0:
            stats["hit_rate"] = f"{(hits / total * 100):.2f}%"
        else:
            stats["hit_rate"] = "N/A"

        return APIResponse.success(data=stats)
    except Exception as e:
        return APIResponse.error(
            message=f"Failed to fetch Redis stats: {str(e)}",
            code=500,
        )


@api_view(["POST"])
@permission_classes([IsAdminUser])
def clear_cache(request):
    """Clear cache by pattern or clear all cache."""
    try:
        pattern = request.data.get("pattern")

        if pattern:
            redis_client = cache.client.get_client()
            keys = _scan_keys(redis_client, pattern)

            if keys:
                redis_client.delete(*keys)

            count = len(keys)
            return APIResponse.success(
                data={"cleared_count": count},
                message=f"Cleared {count} cache keys",
            )

        cache.clear()
        return APIResponse.success(message="Cleared all cache")
    except Exception as e:
        return APIResponse.error(
            message=f"Failed to clear cache: {str(e)}",
            code=500,
        )


@api_view(["GET"])
@permission_classes([IsAdminUser])
def monitoring_overview(request):
    """Return system health and high-level performance metrics."""
    try:
        from .monitoring import SystemMonitor

        health = SystemMonitor.get_overall_health()
        metrics = SystemMonitor.get_performance_metrics()

        return APIResponse.success(
            data={
                "health": health,
                "metrics": metrics,
            }
        )
    except Exception as e:
        return APIResponse.error(
            message=f"Failed to fetch monitoring overview: {str(e)}",
            code=500,
        )


@api_view(["GET"])
@permission_classes([IsAdminUser])
def monitoring_snapshot(request):
    """Return full monitoring snapshot for HTTP bootstrap/fallback."""
    try:
        snapshot, _ = build_monitoring_snapshot()
        return APIResponse.success(data=snapshot)
    except Exception as e:
        return APIResponse.error(
            message=f"Failed to fetch monitoring snapshot: {str(e)}",
            code=500,
        )


@api_view(["GET"])
@permission_classes([IsAdminUser])
def redis_monitoring(request):
    """Return Redis monitoring details."""
    try:
        from .monitoring import RedisMonitor

        health = RedisMonitor.get_health_status()
        info = RedisMonitor.get_info()
        cache_keys = RedisMonitor.get_cache_keys_count()

        return APIResponse.success(
            data={
                "health": health,
                "info": info,
                "cache_keys": cache_keys,
            }
        )
    except Exception as e:
        return APIResponse.error(
            message=f"Failed to fetch Redis monitoring info: {str(e)}",
            code=500,
        )


@api_view(["GET"])
@permission_classes([IsAdminUser])
def websocket_monitoring(request):
    """Return WebSocket monitoring details."""
    try:
        from .monitoring import WebSocketMonitor

        health = WebSocketMonitor.get_health_status()

        return APIResponse.success(
            data={
                "health": health,
            }
        )
    except Exception as e:
        return APIResponse.error(
            message=f"Failed to fetch WebSocket monitoring info: {str(e)}",
            code=500,
        )


@api_view(["POST"])
@permission_classes([IsAdminUser])
def reset_websocket_stats(request):
    """Reset WebSocket monitoring stats."""
    try:
        from .monitoring import WebSocketMonitor

        WebSocketMonitor.reset_stats()

        return APIResponse.success(message="WebSocket stats reset")
    except Exception as e:
        return APIResponse.error(
            message=f"Failed to reset WebSocket stats: {str(e)}",
            code=500,
        )