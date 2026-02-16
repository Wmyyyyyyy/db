from django.db import models
from django.utils import timezone


class Collection(models.Model):
    """收藏模型"""
    
    CONTENT_TYPE_CHOICES = [
        ('blog', '博客'),
        ('question', '问题'),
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
        ('question', '问题'),
        ('answer', '回答'),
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
        ]
    
    def __str__(self):
        return f'{self.user.username} liked {self.content_type} {self.content_id}'
