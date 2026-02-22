"""
WebSocket consumers for realtime communication.
"""

import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from apps.users.jwt_utils import JWTUtils


class BaseConsumer(AsyncWebsocketConsumer):
    """Base WebSocket consumer with authentication"""
    
    async def connect(self):
        """Handle WebSocket connection"""
        # Get token from query string
        query_string = self.scope.get('query_string', b'').decode()
        token = None
        
        for param in query_string.split('&'):
            if param.startswith('token='):
                token = param.split('=')[1]
                break
        
        # Authenticate user
        if token:
            user = await self.authenticate(token)
            if user:
                self.user = user
                await self.accept()
                await self.on_authenticated()
                return
        
        # Reject connection if authentication fails
        await self.close()
    
    async def disconnect(self, close_code):
        """Handle WebSocket disconnection"""
        await self.on_disconnect()
    
    async def receive(self, text_data):
        """Handle incoming WebSocket message"""
        try:
            data = json.loads(text_data)
            await self.handle_message(data)
        except json.JSONDecodeError:
            await self.send_error('Invalid JSON format')
    
    async def send_message(self, message_type, data):
        """Send message to WebSocket"""
        await self.send(text_data=json.dumps({
            'type': message_type,
            'data': data
        }))
    
    async def send_error(self, message):
        """Send error message"""
        await self.send_message('error', {'message': message})
    
    @database_sync_to_async
    def authenticate(self, token):
        """Authenticate user with JWT token"""
        try:
            payload = JWTUtils.verify_token(token)
            from apps.users.models import User
            return User.objects.get(id=payload['user_id'])
        except Exception:
            return None
    
    async def on_authenticated(self):
        """Called after successful authentication"""
        pass
    
    async def on_disconnect(self):
        """Called on disconnection"""
        pass
    
    async def handle_message(self, data):
        """Handle incoming message"""
        pass


class NotificationConsumer(BaseConsumer):
    """WebSocket consumer for user notifications"""
    
    async def on_authenticated(self):
        """Join user notification channel"""
        self.group_name = f"user.{self.user.id}"
        
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )
        
        # Send connection success message
        await self.send_message('connection.success', {
            'user_id': self.user.id,
            'username': self.user.username
        })
    
    async def on_disconnect(self):
        """Leave user notification channel"""
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(
                self.group_name,
                self.channel_name
            )
    
    async def handle_message(self, data):
        """Handle incoming message"""
        message_type = data.get('type')
        
        if message_type == 'notification.mark_read':
            await self.mark_notification_read(data.get('notification_id'))
    
    async def notification_new(self, event):
        """Handle new notification event"""
        await self.send_message('notification.new', event['data'])
    
    async def notification_count(self, event):
        """Handle notification count update event"""
        await self.send_message('notification.count', event['data'])
    
    @database_sync_to_async
    def mark_notification_read(self, notification_id):
        """Mark notification as read"""
        if not notification_id:
            return

        from apps.notifications.models import Notification
        from django.utils import timezone
        Notification.objects.filter(
            id=notification_id,
            recipient=self.user,
            status='unread'
        ).update(
            status='read',
            read_at=timezone.now()
        )


class ContentConsumer(BaseConsumer):
    """WebSocket consumer for content interactions"""
    
    async def on_authenticated(self):
        """Join content channel"""
        content_type = self.scope['url_route']['kwargs']['content_type']
        content_id = self.scope['url_route']['kwargs']['content_id']
        
        self.group_name = f"content.{content_type}.{content_id}"
        
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )
        
        # Send connection success message
        await self.send_message('connection.success', {
            'content_type': content_type,
            'content_id': content_id
        })
    
    async def on_disconnect(self):
        """Leave content channel"""
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(
                self.group_name,
                self.channel_name
            )
    
    async def interaction_like(self, event):
        """Handle like interaction event"""
        await self.send_message('interaction.like', event['data'])
    
    async def interaction_comment(self, event):
        """Handle comment interaction event"""
        await self.send_message('interaction.comment', event['data'])
    
    async def interaction_view(self, event):
        """Handle view interaction event"""
        await self.send_message('interaction.view', event['data'])


class AdminMonitoringConsumer(BaseConsumer):
    """WebSocket consumer for admin monitoring"""
    
    async def on_authenticated(self):
        """Check if user is admin and join monitoring channel"""
        # 检查用户是否是管理员
        if self.user.role != 'admin':
            await self.send_error('Admin access required')
            await self.close()
            return
        
        # 加入管理员监控频道
        self.group_name = "admin.monitoring"
        
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )
        
        # 发送连接成功消息
        await self.send_message('connection.success', {
            'user_id': self.user.id,
            'username': self.user.username,
            'is_admin': True
        })
        
        # 发送初始系统状态
        await self.send_system_status()
    
    async def on_disconnect(self):
        """Leave admin monitoring channel"""
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(
                self.group_name,
                self.channel_name
            )
    
    async def send_system_status(self):
        """Send current system status"""
        # 这里可以集成实际的系统监控数据
        # 目前发送模拟数据以保持兼容性
        await self.send_message('admin.system_status', {
            'database': 'healthy',
            'redis': 'healthy',
            'websocket': 'healthy',
            'celery': 'healthy'
        })
        
        await self.send_message('admin.performance_metrics', {
            'cpu': 25.5,
            'memory': 45.2,
            'disk': 67.8,
            'network_in': 1024,
            'network_out': 2048
        })
        
        await self.send_message('admin.connection_stats', {
            'websocket': 42,
            'database': 15,
            'redis': 8
        })
        
        await self.send_message('admin.user_stats', {
            'total': 1250,
            'online': 89,
            'new_today': 23
        })
        
        await self.send_message('admin.cache_stats', {
            'hit_rate': 94.5,
            'total_keys': 15678,
            'memory_usage': 256.7
        })
    
    async def admin_system_status(self, event):
        """Handle system status update event"""
        await self.send_message('admin.system_status', event['data'])
    
    async def admin_performance_metrics(self, event):
        """Handle performance metrics update event"""
        await self.send_message('admin.performance_metrics', event['data'])
    
    async def admin_connection_stats(self, event):
        """Handle connection stats update event"""
        await self.send_message('admin.connection_stats', event['data'])
    
    async def admin_user_stats(self, event):
        """Handle user stats update event"""
        await self.send_message('admin.user_stats', event['data'])
    
    async def admin_cache_stats(self, event):
        """Handle cache stats update event"""
        await self.send_message('admin.cache_stats', event['data'])
    
    async def admin_moderation_alert(self, event):
        """Handle moderation alert event"""
        await self.send_message('admin.moderation_alert', event['data'])
