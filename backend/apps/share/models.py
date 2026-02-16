from django.db import models
from apps.users.models import User


class ShareRecord(models.Model):
    """分享记录"""
    
    CONTENT_TYPES = [
        ('blog', '博客'),
        ('question', '问答'),
        ('column', '专栏'),
        ('user', '用户'),
    ]
    
    PLATFORM_CHOICES = [
        ('wechat', '微信'),
        ('weibo', '微博'),
        ('qq', 'QQ'),
        ('link', '链接'),
    ]
    
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='share_records',
        verbose_name='分享用户'
    )
    content_type = models.CharField(
        max_length=20,
        choices=CONTENT_TYPES,
        verbose_name='内容类型'
    )
    content_id = models.IntegerField(verbose_name='内容ID')
    platform = models.CharField(
        max_length=20,
        choices=PLATFORM_CHOICES,
        verbose_name='分享平台'
    )
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='分享时间')
    
    class Meta:
        db_table = 'share_records'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['content_type', 'content_id']),
            models.Index(fields=['user', '-created_at']),
        ]
        verbose_name = '分享记录'
        verbose_name_plural = '分享记录'
    
    def __str__(self):
        return f'{self.user.username} - {self.content_type}:{self.content_id}'
