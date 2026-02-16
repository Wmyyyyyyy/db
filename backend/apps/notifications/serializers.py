from rest_framework import serializers
from .models import Notification
from apps.users.serializers import UserBasicSerializer


class NotificationSerializer(serializers.ModelSerializer):
    """通知序列化器"""
    sender = UserBasicSerializer(read_only=True)
    
    class Meta:
        model = Notification
        fields = [
            'id', 'notification_type', 'title', 'content', 'link',
            'status', 'priority', 'sender', 'created_at', 'read_at'
        ]
        read_only_fields = ['id', 'created_at', 'read_at']


class NotificationCreateSerializer(serializers.ModelSerializer):
    """创建通知序列化器"""
    
    class Meta:
        model = Notification
        fields = [
            'recipient', 'sender', 'notification_type', 'title',
            'content', 'link', 'priority'
        ]
