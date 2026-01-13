from django.db import models
from django.utils import timezone


class Question(models.Model):
    """问题模型"""
    
    STATUS_CHOICES = [
        ('active', '正常'),
        ('deleted', '已删除'),
    ]
    
    author = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='questions', db_index=True, verbose_name='作者')
    title = models.CharField(max_length=200, verbose_name='标题')
    content_markdown = models.TextField(verbose_name='Markdown内容')
    content_html = models.TextField(verbose_name='HTML内容')
    answer_count = models.IntegerField(default=0, verbose_name='回答数')
    view_count = models.IntegerField(default=0, verbose_name='浏览量')
    collection_count = models.IntegerField(default=0, verbose_name='收藏数')
    has_accepted_answer = models.BooleanField(default=False, verbose_name='是否有已采纳答案')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active', db_index=True, verbose_name='状态')
    created_at = models.DateTimeField(default=timezone.now, db_index=True, verbose_name='创建时间')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新时间')
    
    class Meta:
        db_table = 'questions'
        verbose_name = '问题'
        verbose_name_plural = '问题'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['author', 'status']),
            models.Index(fields=['has_accepted_answer', 'status']),
        ]
    
    def __str__(self):
        return self.title


class Answer(models.Model):
    """答案模型"""
    
    STATUS_CHOICES = [
        ('active', '正常'),
        ('deleted', '已删除'),
    ]
    
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name='answers', db_index=True, verbose_name='问题')
    author = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='answers', db_index=True, verbose_name='作者')
    content_markdown = models.TextField(verbose_name='Markdown内容')
    content_html = models.TextField(verbose_name='HTML内容')
    is_accepted = models.BooleanField(default=False, db_index=True, verbose_name='是否被采纳')
    comment_count = models.IntegerField(default=0, verbose_name='评论数')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active', verbose_name='状态')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='创建时间')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新时间')
    
    class Meta:
        db_table = 'answers'
        verbose_name = '答案'
        verbose_name_plural = '答案'
        ordering = ['-is_accepted', '-created_at']
        indexes = [
            models.Index(fields=['question', 'status']),
            models.Index(fields=['author', 'status']),
        ]
    
    def __str__(self):
        return f'Answer to: {self.question.title}'
