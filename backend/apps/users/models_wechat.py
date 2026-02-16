"""
微信用户绑定模型
"""
from django.db import models
from django.utils import timezone


class WechatUser(models.Model):
    """微信用户绑定"""
    
    PLATFORM_CHOICES = [
        ('miniprogram', '小程序'),
        ('official', '公众号'),
        ('open', '开放平台'),
    ]
    
    user = models.ForeignKey(
        'users.User',
        on_delete=models.CASCADE,
        related_name='wechat_bindings',
        verbose_name='关联用户'
    )
    platform = models.CharField(
        max_length=20,
        choices=PLATFORM_CHOICES,
        default='miniprogram',
        verbose_name='平台类型'
    )
    openid = models.CharField(
        max_length=100,
        unique=True,
        db_index=True,
        verbose_name='OpenID'
    )
    unionid = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        db_index=True,
        verbose_name='UnionID'
    )
    session_key = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        verbose_name='会话密钥'
    )
    nickname = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        verbose_name='微信昵称'
    )
    avatar_url = models.CharField(
        max_length=500,
        blank=True,
        null=True,
        verbose_name='微信头像'
    )
    created_at = models.DateTimeField(
        default=timezone.now,
        verbose_name='绑定时间'
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        verbose_name='更新时间'
    )
    
    class Meta:
        db_table = 'wechat_users'
        verbose_name = '微信用户绑定'
        verbose_name_plural = '微信用户绑定'
        unique_together = [['user', 'platform']]
        indexes = [
            models.Index(fields=['openid']),
            models.Index(fields=['unionid']),
            models.Index(fields=['user', 'platform']),
        ]
    
    def __str__(self):
        return f'{self.user.username} - {self.platform} - {self.openid}'
