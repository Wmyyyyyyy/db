"""
用户会话管理模型
"""

from django.db import models
from django.utils import timezone


class UserSession(models.Model):
    """
    用户会话模型
    用于管理用户在不同设备上的登录会话
    """
    
    DEVICE_TYPE_CHOICES = [
        ('web', 'Web客户端'),
        ('admin', '管理后台'),
        ('miniprogram', '微信小程序'),
    ]
    
    user = models.ForeignKey(
        'users.User',
        on_delete=models.CASCADE,
        related_name='sessions',
        verbose_name='用户'
    )
    device_type = models.CharField(
        max_length=20,
        choices=DEVICE_TYPE_CHOICES,
        verbose_name='设备类型'
    )
    device_id = models.CharField(
        max_length=100,
        blank=True,
        verbose_name='设备ID'
    )
    token_jti = models.CharField(
        max_length=100,
        unique=True,
        verbose_name='Token唯一标识'
    )
    ip_address = models.GenericIPAddressField(
        verbose_name='IP地址'
    )
    user_agent = models.TextField(
        blank=True,
        verbose_name='User Agent'
    )
    last_active = models.DateTimeField(
        auto_now=True,
        verbose_name='最后活跃时间'
    )
    created_at = models.DateTimeField(
        default=timezone.now,
        verbose_name='创建时间'
    )
    is_active = models.BooleanField(
        default=True,
        verbose_name='是否活跃'
    )
    
    class Meta:
        db_table = 'user_sessions'
        verbose_name = '用户会话'
        verbose_name_plural = '用户会话'
        ordering = ['-last_active']
        indexes = [
            models.Index(fields=['user', 'is_active']),
            models.Index(fields=['token_jti']),
            models.Index(fields=['device_type', 'is_active']),
        ]
    
    def __str__(self):
        return f'{self.user.username} - {self.device_type} - {self.ip_address}'
    
    def get_device_name(self):
        """获取设备名称"""
        device_names = {
            'web': 'Web浏览器',
            'admin': '管理后台',
            'miniprogram': '微信小程序'
        }
        return device_names.get(self.device_type, '未知设备')
