"""
专栏信号处理器
"""

from django.db.models.signals import post_save, post_delete, pre_save
from django.dispatch import receiver
from apps.blogs.models import BlogPost
from .models import Column


@receiver(post_save, sender=BlogPost)
def update_column_post_count_on_save(sender, instance, created, **kwargs):
    """
    博客保存时更新专栏文章数
    """
    if instance.column:
        # 计算该专栏已发布的文章数
        published_count = BlogPost.objects.filter(
            column=instance.column,
            status='published'
        ).count()
        
        # 更新专栏的文章数
        Column.objects.filter(id=instance.column.id).update(
            post_count=published_count
        )


@receiver(post_delete, sender=BlogPost)
def update_column_post_count_on_delete(sender, instance, **kwargs):
    """
    博客删除时更新专栏文章数
    """
    if instance.column:
        # 计算该专栏已发布的文章数
        published_count = BlogPost.objects.filter(
            column=instance.column,
            status='published'
        ).count()
        
        # 更新专栏的文章数
        Column.objects.filter(id=instance.column.id).update(
            post_count=published_count
        )


@receiver(pre_save, sender=BlogPost)
def update_old_column_post_count(sender, instance, **kwargs):
    """
    博客更新专栏时，更新旧专栏的文章数
    """
    if instance.pk:  # 只在更新时执行
        try:
            old_instance = BlogPost.objects.get(pk=instance.pk)
            # 如果专栏发生变化
            if old_instance.column != instance.column and old_instance.column:
                # 更新旧专栏的文章数
                published_count = BlogPost.objects.filter(
                    column=old_instance.column,
                    status='published'
                ).exclude(pk=instance.pk).count()
                
                Column.objects.filter(id=old_instance.column.id).update(
                    post_count=published_count
                )
        except BlogPost.DoesNotExist:
            pass
