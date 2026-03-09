from django.db import models
from django.utils import timezone


class Column(models.Model):
    """专栏模型"""

    STATUS_CHOICES = [
        ('active', '正常'),
        ('deleted', '已删除'),
    ]

    author = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='columns', db_index=True, verbose_name='作者', null=True, blank=True)
    name = models.CharField(max_length=100, verbose_name='专栏名称')
    description = models.TextField(blank=True, null=True, verbose_name='专栏描述')
    cover_image = models.CharField(max_length=255, blank=True, null=True, verbose_name='封面图')
    post_count = models.IntegerField(default=0, verbose_name='文章数')
    subscriber_count = models.IntegerField(default=0, db_index=True, verbose_name='订阅数')
    is_recommended = models.BooleanField(default=False, db_index=True, verbose_name='是否推荐')
    is_system = models.BooleanField(default=False, db_index=True, verbose_name='是否系统专栏')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active', verbose_name='状态')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='创建时间')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新时间')

    # 新增统计字段
    view_count = models.IntegerField(default=0, verbose_name='浏览量')
    total_likes = models.IntegerField(default=0, verbose_name='总点赞数')
    total_comments = models.IntegerField(default=0, verbose_name='总评论数')
    last_activity_at = models.DateTimeField(null=True, blank=True, verbose_name='最后活跃时间')
    quality_score = models.FloatField(default=0.0, verbose_name='内容质量分')
    
    class Meta:
        db_table = 'columns'
        verbose_name = '专栏'
        verbose_name_plural = '专栏'
        ordering = ['-is_system', '-subscriber_count', '-created_at']
        indexes = [
            models.Index(fields=['author', 'status']),
            models.Index(fields=['is_recommended', 'status']),
            models.Index(fields=['is_system', 'status']),
            models.Index(fields=['view_count']),
            models.Index(fields=['quality_score']),
            models.Index(fields=['last_activity_at']),
        ]
    
    def __str__(self):
        return f"{'[系统]' if self.is_system else ''}{self.name}"
