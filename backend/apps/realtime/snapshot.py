"""Builders for admin monitoring snapshot payloads."""

import os
import time
from datetime import timedelta
from typing import Any, Dict, Optional, Tuple

from django.conf import settings
from django.utils import timezone
from django import get_version as get_django_version

from apps.realtime.monitoring import RedisMonitor, WebSocketMonitor
from apps.users.models import User
from apps.users.models_session import UserSession


def _get_runtime_mode() -> str:
    return "Development" if settings.DEBUG else "Production"


def _get_deployment_env() -> str:
    configured = os.getenv("DEPLOYMENT_ENV")
    if configured:
        return configured
    if os.getenv("KUBERNETES_SERVICE_HOST"):
        return "Kubernetes"
    if os.getenv("DOCKER_CONTAINER") == "true":
        return "Docker"
    return "Server"


def _disk_usage_path() -> str:
    if os.name == "nt":
        system_drive = os.environ.get("SystemDrive", "C:")
        return f"{system_drive}\\"
    return "/"


def _safe_int(value: Any, default: int = 0) -> int:
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def _safe_float(value: Any, default: float = 0.0) -> float:
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def build_monitoring_snapshot(
    previous_network: Optional[Dict[str, float]] = None,
) -> Tuple[Dict[str, Any], Dict[str, float]]:
    """Build monitoring snapshot and return next network baseline state."""

    now = timezone.now()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)

    total_users = User.objects.filter(status="active").count()
    online_users = (
        UserSession.objects.filter(
            is_active=True,
            last_active__gte=now - timedelta(minutes=15),
        )
        .values("user_id")
        .distinct()
        .count()
    )
    new_users_today = User.objects.filter(created_at__gte=today_start).count()

    redis_health = RedisMonitor.get_health_status()
    redis_stats = RedisMonitor.get_stats()
    redis_info = RedisMonitor.get_info()
    cache_keys = RedisMonitor.get_cache_keys_count()

    websocket_connections = WebSocketMonitor.get_active_connections()

    redis_memory = redis_info.get("memory", {})
    redis_server = redis_info.get("server", {})
    redis_raw_stats = redis_info.get("stats", {})

    used_memory = _safe_int(redis_memory.get("used_memory"))
    peak_memory = _safe_int(redis_memory.get("used_memory_peak"))
    hit_rate = _safe_float(redis_stats.get("hit_rate_percent"))
    total_keys = _safe_int(cache_keys.get("total"))
    connected_clients = _safe_int(redis_stats.get("connected_clients"))

    redis_status = redis_health.get("status", "error")
    if redis_status not in {"healthy", "warning", "error"}:
        redis_status = "error"

    cpu_usage = 0.0
    memory_usage = 0.0
    disk_usage = 0.0
    network_in_total = 0
    network_out_total = 0
    network_collected_at = time.time()

    try:
        import psutil  # type: ignore

        cpu_usage = _safe_float(psutil.cpu_percent(interval=None))
        memory_usage = _safe_float(psutil.virtual_memory().percent)
        disk_usage = _safe_float(psutil.disk_usage(_disk_usage_path()).percent)
        net_io = psutil.net_io_counters()
        network_in_total = _safe_int(getattr(net_io, "bytes_recv", 0))
        network_out_total = _safe_int(getattr(net_io, "bytes_sent", 0))
    except Exception:
        # Keep zero values when psutil is unavailable.
        pass

    network_in_rate = 0
    network_out_rate = 0
    if previous_network:
        prev_ts = _safe_float(previous_network.get("timestamp"))
        delta_seconds = max(network_collected_at - prev_ts, 0.0)
        if delta_seconds > 0:
            prev_in = _safe_int(previous_network.get("in_total"))
            prev_out = _safe_int(previous_network.get("out_total"))
            network_in_rate = max(
                int((network_in_total - prev_in) / delta_seconds),
                0,
            )
            network_out_rate = max(
                int((network_out_total - prev_out) / delta_seconds),
                0,
            )

    next_network_state = {
        "in_total": float(network_in_total),
        "out_total": float(network_out_total),
        "timestamp": network_collected_at,
    }

    cache_distribution = {
        "like": _safe_int(cache_keys.get("likes")),
        "hot": _safe_int(cache_keys.get("hot_content")),
        "session": _safe_int(cache_keys.get("sessions")),
        "search": _safe_int(cache_keys.get("search")),
    }
    cache_distribution["other"] = max(
        total_keys
        - cache_distribution["like"]
        - cache_distribution["hot"]
        - cache_distribution["session"]
        - cache_distribution["search"],
        0,
    )
    cache_distribution["total"] = total_keys

    system_status = {
        "database": "healthy",
        "redis": redis_status,
        "websocket": "healthy",
        "celery": "healthy",
    }

    performance_metrics = {
        "cpu": round(cpu_usage, 2),
        "memory": round(memory_usage, 2),
        "disk": round(disk_usage, 2),
        "network_in": network_in_rate,
        "network_out": network_out_rate,
        "network_in_total": network_in_total,
        "network_out_total": network_out_total,
    }

    connection_stats = {
        "websocket": websocket_connections,
        "database": 1,
        "redis": connected_clients,
        "active_requests": 0,
    }

    user_stats = {
        "total_users": total_users,
        "online_users": online_users,
        "active_users": online_users,
        "new_users_today": new_users_today,
        "total": total_users,
        "online": online_users,
        "new_today": new_users_today,
    }

    cache_stats = {
        "hit_rate": round(hit_rate, 2),
        "total_keys": total_keys,
        "memory_usage": round(used_memory / 1024 / 1024, 2),
        "avg_response_time": 0,
        "expired_keys": _safe_int(redis_raw_stats.get("expired_keys")),
        "connected": redis_status != "error",
        "version": redis_server.get("redis_version") or "",
        "uptime": f"{_safe_int(redis_server.get('uptime_in_days'))}d",
        "used_memory": used_memory,
        "peak_memory": peak_memory,
    }

    redis_status_payload = {
        "connected": redis_status != "error",
        "version": redis_server.get("redis_version") or "",
        "uptime": f"{_safe_int(redis_server.get('uptime_in_days'))}d",
        "used_memory": used_memory,
        "peak_memory": peak_memory,
    }

    system_info = {
        "backend_engine": f"Django {get_django_version()} / DRF",
        "runtime_mode": _get_runtime_mode(),
        "deployment_env": _get_deployment_env(),
        "backend_version": os.getenv("BACKEND_VERSION", "1.0.0"),
    }

    snapshot = {
        "system_status": system_status,
        "performance_metrics": performance_metrics,
        "connection_stats": connection_stats,
        "user_stats": user_stats,
        "cache_stats": cache_stats,
        "redis_status": redis_status_payload,
        "cache_distribution": cache_distribution,
        "hot_keys": {"keys": []},
        "system_info": system_info,
    }

    return snapshot, next_network_state
