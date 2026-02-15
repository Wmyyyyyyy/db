from django.db import models
from apps.users.models import User


class Notification(models.Model):
    """通知模型"""
    
    NOTIFICATION_TYPES = [
        ('like', '点赞'),
        ('comment', '评论'),
        ('reply', '回复'),
        ('answer', '回答'),
        ('follow', '关注'),
        ('subscribe', '订阅更新'),
        ('system', '系统通知'),
        ('audit', '审核通知'),
    ]
    
    STATUS_CHOICES = [
        ('unread', '未读'),
        ('read', '已读'),
        ('archived', '已归档'),
    ]
    
    PRIORITY_CHOICES = [
        ('low', '低'),
        ('normal', '普通'),
        ('high', '高'),
    ]
    
    recipient = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='notifications',
        verbose_name='接收者'
    )
    sender = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='sent_notifications',
        verbose_name='发送者'
    )
    notification_type = models.CharField(
        max_length=20,
        choices=NOTIFICATION_TYPES,
        verbose_name='通知类型'
    )
    title = models.CharField(max_length=200, verbose_name='标题')
    content = models.TextField(verbose_name='内容')
    link = models.CharField(max_length=500, blank=True, verbose_name='链接')
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='unread',
        verbose_name='状态'
    )
    priority = models.CharField(
        max_length=20,
        choices=PRIORITY_CHOICES,
        default='normal',
        verbose_name='优先级'
    )
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='创建时间')
    read_at = models.DateTimeField(null=True, blank=True, verbose_name='阅读时间')
    
    class Meta:
        db_table = 'notifications'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['recipient', 'status']),
            models.Index(fields=['recipient', '-created_at']),
            models.Index(fields=['recipient', 'status', '-created_at']),
            models.Index(fields=['recipient', 'notification_type', 'status']),
            models.Index(fields=['recipient', 'created_at']),
        ]
        verbose_name = '通知'
        verbose_name_plural = '通知'
    
    def __str__(self):
        return f'{self.recipient.username} - {self.title}'
