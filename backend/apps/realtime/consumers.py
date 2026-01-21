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
        self.channel_name = f"user.{self.user.id}"
        
        await self.channel_layer.group_add(
            self.channel_name,
            self.channel_name
        )
        
        # Send connection success message
        await self.send_message('connection.success', {
            'user_id': self.user.id,
            'username': self.user.username
        })
    
    async def on_disconnect(self):
        """Leave user notification channel"""
        if hasattr(self, 'channel_name'):
            await self.channel_layer.group_discard(
                self.channel_name,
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
        from apps.notifications.models import Notification
        Notification.objects.filter(
            id=notification_id,
            recipient=self.user
        ).update(is_read=True)


class ContentConsumer(BaseConsumer):
    """WebSocket consumer for content interactions"""
    
    async def on_authenticated(self):
        """Join content channel"""
        content_type = self.scope['url_route']['kwargs']['content_type']
        content_id = self.scope['url_route']['kwargs']['content_id']
        
        self.channel_name = f"content.{content_type}.{content_id}"
        
        await self.channel_layer.group_add(
            self.channel_name,
            self.channel_name
        )
        
        # Send connection success message
        await self.send_message('connection.success', {
            'content_type': content_type,
            'content_id': content_id
        })
    
    async def on_disconnect(self):
        """Leave content channel"""
        if hasattr(self, 'channel_name'):
            await self.channel_layer.group_discard(
                self.channel_name,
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
