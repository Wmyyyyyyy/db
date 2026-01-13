from django.db import models
from django.utils import timezone


class Tag(models.Model):
    """标签模型"""
    
    name = models.CharField(max_length=50, unique=True, db_index=True, verbose_name='标签名称')
    usage_count = models.IntegerField(default=0, db_index=True, verbose_name='使用次数')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='创建时间')
    
    class Meta:
        db_table = 'tags'
        verbose_name = '标签'
        verbose_name_plural = '标签'
        ordering = ['-usage_count', 'name']
    
    def __str__(self):
        return self.name


class BlogPostTag(models.Model):
    """博客文章标签关联模型"""
    
    blog_post = models.ForeignKey('blogs.BlogPost', on_delete=models.CASCADE, related_name='tags', db_index=True, verbose_name='博客文章')
    tag = models.ForeignKey(Tag, on_delete=models.CASCADE, related_name='blog_posts', db_index=True, verbose_name='标签')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='创建时间')
    
    class Meta:
        db_table = 'blog_post_tags'
        verbose_name = '博客文章标签'
        verbose_name_plural = '博客文章标签'
        unique_together = [['blog_post', 'tag']]
        indexes = [
            models.Index(fields=['blog_post']),
            models.Index(fields=['tag']),
        ]
    
    def __str__(self):
        return f'{self.blog_post.title} - {self.tag.name}'


class QuestionTag(models.Model):
    """问题标签关联模型"""
    
    question = models.ForeignKey('qa.Question', on_delete=models.CASCADE, related_name='tags', db_index=True, verbose_name='问题')
    tag = models.ForeignKey(Tag, on_delete=models.CASCADE, related_name='questions', db_index=True, verbose_name='标签')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='创建时间')
    
    class Meta:
        db_table = 'question_tags'
        verbose_name = '问题标签'
        verbose_name_plural = '问题标签'
        unique_together = [['question', 'tag']]
        indexes = [
            models.Index(fields=['question']),
            models.Index(fields=['tag']),
        ]
    
    def __str__(self):
        return f'{self.question.title} - {self.tag.name}'
