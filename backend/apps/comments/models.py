from django.db import models
from django.utils import timezone


class Comment(models.Model):
    """评论模型"""
    
    CONTENT_TYPE_CHOICES = [
        ('blog', '博客'),
        ('question', '问题'),
        ('answer', '答案'),
    ]
    
    STATUS_CHOICES = [
        ('active', '正常'),
        ('pending_review', '待审核'),
        ('deleted', '已删除'),
    ]
    
    author = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='comments', db_index=True, verbose_name='作者')
    content_type = models.CharField(max_length=20, choices=CONTENT_TYPE_CHOICES, verbose_name='内容类型')
    content_id = models.BigIntegerField(verbose_name='内容ID')
    parent = models.ForeignKey('self', on_delete=models.CASCADE, null=True, blank=True, related_name='replies', db_index=True, verbose_name='父评论')
    reply_to = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='direct_replies', verbose_name='回复给')
    content = models.TextField(verbose_name='评论内容')
    like_count = models.IntegerField(default=0, verbose_name='点赞数')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active', verbose_name='状态')
    created_at = models.DateTimeField(default=timezone.now, db_index=True, verbose_name='创建时间')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新时间')
    
    class Meta:
        db_table = 'comments'
        verbose_name = '评论'
        verbose_name_plural = '评论'
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['content_type', 'content_id', 'status']),
            models.Index(fields=['author', 'status']),
            models.Index(fields=['parent']),
            models.Index(fields=['reply_to']),
        ]
    
    def __str__(self):
        return f'Comment by {self.author.username}'
