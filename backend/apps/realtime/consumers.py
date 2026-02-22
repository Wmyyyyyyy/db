"""
WebSocket consumers for realtime communication.
"""

import json
from datetime import timedelta
from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncWebsocketConsumer
from django.utils import timezone

from apps.users.jwt_utils import JWTUtils


class BaseConsumer(AsyncWebsocketConsumer):
    """Base WebSocket consumer with JWT query-token authentication."""

    async def connect(self):
        """Handle WebSocket connection."""
        query_string = self.scope.get("query_string", b"").decode()
        token = parse_qs(query_string).get("token", [None])[0]

        if token:
            user = await self.authenticate(token)
            if user:
                self.user = user
                await self.accept()
                await self.on_authenticated()
                return

        # Authentication failed.
        await self.close(code=4401)

    async def disconnect(self, close_code):
        """Handle WebSocket disconnection."""
        await self.on_disconnect()

    async def receive(self, text_data):
        """Handle incoming WebSocket message."""
        try:
            data = json.loads(text_data)
            await self.handle_message(data)
        except json.JSONDecodeError:
            await self.send_error("Invalid JSON format")

    async def send_message(self, message_type, data):
        """Send message to WebSocket client."""
        await self.send(
            text_data=json.dumps(
                {
                    "type": message_type,
                    "data": data,
                }
            )
        )

    async def send_error(self, message):
        """Send structured error message."""
        await self.send_message("error", {"message": message})

    @database_sync_to_async
    def authenticate(self, token):
        """Authenticate user with JWT token."""
        try:
            payload = JWTUtils.verify_token(token)
            from apps.users.models import User

            return User.objects.get(id=payload["user_id"])
        except Exception:
            return None

    async def on_authenticated(self):
        """Hook called after successful authentication."""

    async def on_disconnect(self):
        """Hook called on disconnect."""

    async def handle_message(self, data):
        """Hook to process incoming messages."""


class NotificationConsumer(BaseConsumer):
    """WebSocket consumer for user notifications."""

    async def on_authenticated(self):
        self.group_name = f"user.{self.user.id}"
        await self.channel_layer.group_add(self.group_name, self.channel_name)

        await self.send_message(
            "connection.success",
            {
                "user_id": self.user.id,
                "username": self.user.username,
            },
        )

    async def on_disconnect(self):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def handle_message(self, data):
        message_type = data.get("type")
        if message_type == "notification.mark_read":
            await self.mark_notification_read(data.get("notification_id"))

    async def notification_new(self, event):
        await self.send_message("notification.new", event["data"])

    async def notification_count(self, event):
        await self.send_message("notification.count", event["data"])

    async def admin_moderation_alert(self, event):
        await self.send_message("admin.moderation_alert", event["data"])

    @database_sync_to_async
    def mark_notification_read(self, notification_id):
        if not notification_id:
            return

        from apps.notifications.models import Notification

        Notification.objects.filter(
            id=notification_id,
            recipient=self.user,
            status="unread",
        ).update(
            status="read",
            read_at=timezone.now(),
        )


class ContentConsumer(BaseConsumer):
    """WebSocket consumer for content interactions."""

    async def on_authenticated(self):
        content_type = self.scope["url_route"]["kwargs"]["content_type"]
        content_id = self.scope["url_route"]["kwargs"]["content_id"]

        self.group_name = f"content.{content_type}.{content_id}"
        await self.channel_layer.group_add(self.group_name, self.channel_name)

        await self.send_message(
            "connection.success",
            {
                "content_type": content_type,
                "content_id": content_id,
            },
        )

    async def on_disconnect(self):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def interaction_like(self, event):
        await self.send_message("interaction.like", event["data"])

    async def interaction_comment(self, event):
        await self.send_message("interaction.comment", event["data"])

    async def interaction_view(self, event):
        await self.send_message("interaction.view", event["data"])


class AdminMonitoringConsumer(BaseConsumer):
    """WebSocket consumer for admin monitoring."""

    async def on_authenticated(self):
        if self.user.role != "admin":
            await self.send_error("Admin access required")
            await self.close(code=4403)
            return

        self.group_name = "admin.monitoring"
        await self.channel_layer.group_add(self.group_name, self.channel_name)

        await self.send_message(
            "connection.success",
            {
                "user_id": self.user.id,
                "username": self.user.username,
                "is_admin": True,
            },
        )

        await self.send_system_status()

    async def on_disconnect(self):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def handle_message(self, data):
        message_type = data.get("type")

        if message_type == "ping":
            return

        if message_type == "admin.refresh_cache_stats":
            await self.send_system_status()
            return

        await self.send_error(f"Unsupported message type: {message_type}")

    async def send_system_status(self):
        snapshot = await self.get_monitoring_snapshot()

        await self.send_message("admin.system_status", snapshot["system_status"])
        await self.send_message("admin.performance_metrics", snapshot["performance_metrics"])
        await self.send_message("admin.connection_stats", snapshot["connection_stats"])
        await self.send_message("admin.user_stats", snapshot["user_stats"])
        await self.send_message("admin.cache_stats", snapshot["cache_stats"])
        await self.send_message("admin.redis_status", snapshot["redis_status"])
        await self.send_message("admin.cache_distribution", snapshot["cache_distribution"])
        await self.send_message("admin.hot_keys", snapshot["hot_keys"])

    async def admin_system_status(self, event):
        await self.send_message("admin.system_status", event["data"])

    async def admin_performance_metrics(self, event):
        await self.send_message("admin.performance_metrics", event["data"])

    async def admin_connection_stats(self, event):
        await self.send_message("admin.connection_stats", event["data"])

    async def admin_user_stats(self, event):
        await self.send_message("admin.user_stats", event["data"])

    async def admin_cache_stats(self, event):
        await self.send_message("admin.cache_stats", event["data"])

    async def admin_redis_status(self, event):
        await self.send_message("admin.redis_status", event["data"])

    async def admin_cache_distribution(self, event):
        await self.send_message("admin.cache_distribution", event["data"])

    async def admin_hot_keys(self, event):
        await self.send_message("admin.hot_keys", event["data"])

    async def admin_user_activity(self, event):
        await self.send_message("admin.user_activity", event["data"])

    async def admin_moderation_alert(self, event):
        await self.send_message("admin.moderation_alert", event["data"])

    @database_sync_to_async
    def get_monitoring_snapshot(self):
        from apps.realtime.monitoring import RedisMonitor, WebSocketMonitor
        from apps.users.models import User
        from apps.users.models_session import UserSession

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

        used_memory = int(redis_memory.get("used_memory") or 0)
        peak_memory = int(redis_memory.get("used_memory_peak") or 0)
        hit_rate = float(redis_stats.get("hit_rate_percent") or 0)
        total_keys = int(cache_keys.get("total") or 0)
        connected_clients = int(redis_stats.get("connected_clients") or 0)

        redis_status = redis_health.get("status", "error")
        if redis_status not in {"healthy", "warning", "error"}:
            redis_status = "error"

        cpu_usage = 0.0
        memory_usage = 0.0
        disk_usage = 0.0
        network_in = 0
        network_out = 0

        try:
            import psutil  # type: ignore

            cpu_usage = float(psutil.cpu_percent(interval=None))
            memory_usage = float(psutil.virtual_memory().percent)
            disk_usage = float(psutil.disk_usage("/").percent)
            net_io = psutil.net_io_counters()
            network_in = int(net_io.bytes_recv)
            network_out = int(net_io.bytes_sent)
        except Exception:
            # Keep zero values when psutil is unavailable.
            pass

        cache_distribution = {
            "like": int(cache_keys.get("likes") or 0),
            "hot": int(cache_keys.get("hot_content") or 0),
            "session": int(cache_keys.get("sessions") or 0),
            "search": int(cache_keys.get("search") or 0),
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
            "network_in": network_in,
            "network_out": network_out,
        }

        connection_stats = {
            "websocket": websocket_connections,
            "database": 1,
            "redis": connected_clients,
            "active_requests": 0,
        }

        user_stats = {
            # New fields for admin-client monitoring cards.
            "total_users": total_users,
            "online_users": online_users,
            "active_users": online_users,
            "new_users_today": new_users_today,
            # Compatibility fields for existing consumers.
            "total": total_users,
            "online": online_users,
            "new_today": new_users_today,
        }

        cache_stats = {
            "hit_rate": round(hit_rate, 2),
            "total_keys": total_keys,
            "memory_usage": round(used_memory / 1024 / 1024, 2),
            "avg_response_time": 0,
            "expired_keys": int(redis_raw_stats.get("expired_keys") or 0),
            # Compatibility fields for admin redis card.
            "connected": redis_status != "error",
            "version": redis_server.get("redis_version") or "",
            "uptime": f"{int(redis_server.get('uptime_in_days') or 0)}d",
            "used_memory": used_memory,
            "peak_memory": peak_memory,
        }

        redis_status_payload = {
            "connected": redis_status != "error",
            "version": redis_server.get("redis_version") or "",
            "uptime": f"{int(redis_server.get('uptime_in_days') or 0)}d",
            "used_memory": used_memory,
            "peak_memory": peak_memory,
        }

        return {
            "system_status": system_status,
            "performance_metrics": performance_metrics,
            "connection_stats": connection_stats,
            "user_stats": user_stats,
            "cache_stats": cache_stats,
            "redis_status": redis_status_payload,
            "cache_distribution": cache_distribution,
            "hot_keys": {"keys": []},
        }
