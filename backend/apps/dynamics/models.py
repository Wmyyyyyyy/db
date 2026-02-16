from django.db import models
from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType
from apps.users.models import User


class Dynamic(models.Model):
    """动态模型"""
    
    TYPE_CHOICES = [
        ('blog', '发布博客'),
        ('question', '提出问题'),
        ('answer', '回答问题'),
        ('comment', '发表评论'),
        ('like', '点赞'),
        ('collect', '收藏'),
        ('follow', '关注'),
        ('column_subscribe', '订阅专栏'),
        ('status', '发布状态'),
    ]
    
    VISIBILITY_CHOICES = [
        ('public', '公开'),
        ('followers', '仅关注者'),
        ('private', '私密'),
    ]
    
    STATUS_CHOICES = [
        ('active', '正常'),
        ('pending_review', '待审核'),
        ('deleted', '已删除'),
    ]
    
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='dynamics')
    type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    content = models.TextField(blank=True)
    images = models.JSONField(default=list, blank=True)
    
    # 关联对象（使用GenericForeignKey支持多种类型）
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE, null=True, blank=True)
    object_id = models.PositiveIntegerField(null=True, blank=True)
    content_object = GenericForeignKey('content_type', 'object_id')
    
    # 统计
    like_count = models.IntegerField(default=0)
    comment_count = models.IntegerField(default=0)
    
    # 可见性
    visibility = models.CharField(max_length=10, choices=VISIBILITY_CHOICES, default='public')
    
    # 状态
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active', db_index=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'dynamics'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', '-created_at']),
            models.Index(fields=['type', '-created_at']),
            models.Index(fields=['content_type', 'object_id']),
        ]
    
    def __str__(self):
        return f"{self.user.username} - {self.get_type_display()}"


class DynamicComment(models.Model):
    """动态评论"""
    
    STATUS_CHOICES = [
        ('active', '正常'),
        ('pending_review', '待审核'),
        ('deleted', '已删除'),
    ]
    
    dynamic = models.ForeignKey(Dynamic, on_delete=models.CASCADE, related_name='comments')
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    content = models.TextField()
    parent = models.ForeignKey('self', on_delete=models.CASCADE, null=True, blank=True, related_name='replies')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active', db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'dynamic_comments'
        ordering = ['created_at']
    
    def __str__(self):
        return f"{self.user.username} commented on dynamic {self.dynamic.id}"


class DynamicLike(models.Model):
    """动态点赞"""
    dynamic = models.ForeignKey(Dynamic, on_delete=models.CASCADE, related_name='likes')
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'dynamic_likes'
        unique_together = ['dynamic', 'user']
        indexes = [
            models.Index(fields=['dynamic', 'user']),
        ]
    
    def __str__(self):
        return f"{self.user.username} liked dynamic {self.dynamic.id}"
