from django.db import models
from django.utils import timezone


class BlogPost(models.Model):
    """博客文章模型"""
    
    STATUS_CHOICES = [
        ('draft', '草稿'),
        ('pending_review', '待审核'),
        ('published', '已发布'),
        ('deleted', '已删除'),
    ]
    
    author = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='blog_posts', db_index=True, verbose_name='作者')
    column = models.ForeignKey('columns.Column', on_delete=models.SET_NULL, null=True, blank=True, related_name='blog_posts', db_index=True, verbose_name='专栏')
    title = models.CharField(max_length=200, verbose_name='标题')
    summary = models.TextField(blank=True, null=True, verbose_name='摘要')
    content_markdown = models.TextField(verbose_name='Markdown内容')
    content_html = models.TextField(verbose_name='HTML内容')
    cover_image = models.CharField(max_length=255, blank=True, null=True, verbose_name='封面图')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft', db_index=True, verbose_name='状态')
    view_count = models.IntegerField(default=0, db_index=True, verbose_name='浏览量')
    comment_count = models.IntegerField(default=0, verbose_name='评论数')
    collection_count = models.IntegerField(default=0, verbose_name='收藏数')
    like_count = models.IntegerField(default=0, verbose_name='点赞数')
    published_at = models.DateTimeField(null=True, blank=True, db_index=True, verbose_name='发布时间')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='创建时间')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新时间')
    
    class Meta:
        db_table = 'blog_posts'
        verbose_name = '博客文章'
        verbose_name_plural = '博客文章'
        ordering = ['-published_at', '-created_at']
        indexes = [
            models.Index(fields=['author', 'status']),
            models.Index(fields=['column', 'status']),
        ]
    
    def __str__(self):
        return self.title
