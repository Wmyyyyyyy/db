from django.db import models
from django.utils import timezone


class Collection(models.Model):
    """收藏模型"""
    
    CONTENT_TYPE_CHOICES = [
        ('blog', '博客'),
        ('dynamic', '动态'),
        ('column', '专栏'),
    ]
    
    user = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='collections', db_index=True, verbose_name='用户')
    content_type = models.CharField(max_length=20, choices=CONTENT_TYPE_CHOICES, verbose_name='内容类型')
    content_id = models.BigIntegerField(verbose_name='内容ID')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='创建时间')
    
    class Meta:
        db_table = 'collections'
        verbose_name = '收藏'
        verbose_name_plural = '收藏'
        ordering = ['-created_at']
        unique_together = [['user', 'content_type', 'content_id']]
        indexes = [
            models.Index(fields=['user', 'content_type']),
            models.Index(fields=['content_type', 'content_id']),
        ]
    
    def __str__(self):
        return f'{self.user.username} collected {self.content_type} {self.content_id}'


class Follow(models.Model):
    """关注模型"""
    
    follower = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='following', db_index=True, verbose_name='关注者')
    following = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='followers', db_index=True, verbose_name='被关注者')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='创建时间')
    
    class Meta:
        db_table = 'follows'
        verbose_name = '关注'
        verbose_name_plural = '关注'
        ordering = ['-created_at']
        unique_together = [['follower', 'following']]
        indexes = [
            models.Index(fields=['follower']),
            models.Index(fields=['following']),
        ]
    
    def __str__(self):
        return f'{self.follower.username} follows {self.following.username}'


class ColumnSubscription(models.Model):
    """专栏订阅模型"""
    
    user = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='column_subscriptions', db_index=True, verbose_name='用户')
    column = models.ForeignKey('columns.Column', on_delete=models.CASCADE, related_name='subscriptions', db_index=True, verbose_name='专栏')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='创建时间')
    
    class Meta:
        db_table = 'column_subscriptions'
        verbose_name = '专栏订阅'
        verbose_name_plural = '专栏订阅'
        ordering = ['-created_at']
        unique_together = [['user', 'column']]
        indexes = [
            models.Index(fields=['user']),
            models.Index(fields=['column']),
        ]
    
    def __str__(self):
        return f'{self.user.username} subscribed to {self.column.name}'


class Like(models.Model):
    """点赞模型"""
    
    CONTENT_TYPE_CHOICES = [
        ('blog', '博客'),
        ('comment', '评论'),
        ('dynamic', '动态'),
    ]
    
    user = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='likes', db_index=True, verbose_name='用户')
    content_type = models.CharField(max_length=20, choices=CONTENT_TYPE_CHOICES, verbose_name='内容类型')
    content_id = models.BigIntegerField(verbose_name='内容ID')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='创建时间')
    
    class Meta:
        db_table = 'likes'
        verbose_name = '点赞'
        verbose_name_plural = '点赞'
        ordering = ['-created_at']
        unique_together = [['user', 'content_type', 'content_id']]
        indexes = [
            models.Index(fields=['user', 'content_type']),
            models.Index(fields=['content_type', 'content_id']),
            models.Index(fields=['user', '-created_at']),
        ]
    
    def __str__(self):
        return f'{self.user.username} liked {self.content_type} {self.content_id}'


class Blacklist(models.Model):
    """黑名单模型"""

    BLOCK_TYPE_CHOICES = [
        ('user', '用户'),
        ('content', '内容'),
        ('keyword', '关键词'),
    ]

    user = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='blacklisted_items', db_index=True, verbose_name='用户')
    block_type = models.CharField(max_length=20, choices=BLOCK_TYPE_CHOICES, verbose_name='屏蔽类型')
    target_id = models.BigIntegerField(verbose_name='目标ID', null=True, blank=True)
    target_content = models.TextField(verbose_name='目标内容', null=True, blank=True)
    reason = models.CharField(max_length=200, verbose_name='屏蔽原因', null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now, verbose_name='创建时间')

    class Meta:
        db_table = 'blacklists'
        verbose_name = '黑名单'
        verbose_name_plural = '黑名单'
        ordering = ['-created_at']
        unique_together = [['user', 'block_type', 'target_id']]
        indexes = [
            models.Index(fields=['user', 'block_type']),
            models.Index(fields=['block_type', 'target_id']),
        ]

    def __str__(self):
        return f'{self.user.username} blocked {self.block_type} {self.target_id or self.target_content}'
