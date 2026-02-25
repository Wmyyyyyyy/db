"""
WebSocket consumers for realtime communication.
"""

import asyncio
import json
from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncWebsocketConsumer
from django.http import parse_cookie
from django.utils import timezone

from apps.realtime.snapshot import build_monitoring_snapshot
from apps.users.jwt_utils import JWTUtils


class BaseConsumer(AsyncWebsocketConsumer):
    """Base WebSocket consumer with JWT query-token authentication."""

    async def connect(self):
        """Handle WebSocket connection."""
        query_string = self.scope.get("query_string", b"").decode()
        token = parse_qs(query_string).get("token", [None])[0]
        user = None

        if token:
            user = await self.authenticate(token)

        if not user:
            user = await self.authenticate_from_cookie()

        # Cookie session fallback (AuthMiddlewareStack).
        if not user:
            scope_user = self.scope.get("user")
            if scope_user and getattr(scope_user, "is_authenticated", False):
                user = scope_user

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

    @database_sync_to_async
    def authenticate_from_cookie(self):
        """Authenticate user with admin JWT cookie."""
        try:
            headers = dict(self.scope.get("headers", []))
            cookie_header = headers.get(b"cookie", b"").decode()
            if not cookie_header:
                return None

            cookies = parse_cookie(cookie_header)
            token = cookies.get("admin_token")
            if not token:
                return None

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

    SNAPSHOT_INTERVAL_SECONDS = 10

    async def on_authenticated(self):
        if self.user.role != "admin":
            await self.send_error("Admin access required")
            await self.close(code=4403)
            return

        self.group_name = "admin.monitoring"
        self._network_state = None
        self._periodic_task = None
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
        self._periodic_task = asyncio.create_task(self._run_periodic_snapshot())

    async def on_disconnect(self):
        if getattr(self, "_periodic_task", None):
            self._periodic_task.cancel()
            try:
                await self._periodic_task
            except asyncio.CancelledError:
                pass
            self._periodic_task = None

        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def handle_message(self, data):
        message_type = data.get("type")

        if message_type == "ping":
            return

        if message_type in {"admin.refresh_cache_stats", "admin.refresh_monitoring"}:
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
        await self.send_message("admin.system_info", snapshot["system_info"])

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

    async def admin_system_info(self, event):
        await self.send_message("admin.system_info", event["data"])

    async def admin_user_activity(self, event):
        await self.send_message("admin.user_activity", event["data"])

    async def admin_moderation_alert(self, event):
        await self.send_message("admin.moderation_alert", event["data"])

    async def _run_periodic_snapshot(self):
        try:
            while True:
                await asyncio.sleep(self.SNAPSHOT_INTERVAL_SECONDS)
                await self.send_system_status()
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            await self.send_error(f"Monitoring loop stopped: {exc}")

    @database_sync_to_async
    def get_monitoring_snapshot(self):
        snapshot, next_network_state = build_monitoring_snapshot(
            previous_network=self._network_state,
        )
        self._network_state = next_network_state
        return snapshot
