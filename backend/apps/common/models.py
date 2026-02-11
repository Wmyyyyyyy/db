"""
公共模型
"""

from django.db import models
from django.conf import settings
from django.utils import timezone
import uuid
import os


def upload_to_images(instance, filename):
    """图片上传路径生成器"""
    ext = filename.split('.')[-1]
    filename = f"{uuid.uuid4()}.{ext}"
    return os.path.join('images', filename)


class Tag(models.Model):
    """标签模型"""

    name = models.CharField(max_length=50, unique=True,
                            db_index=True, verbose_name='标签名称')
    usage_count = models.IntegerField(
        default=0, db_index=True, verbose_name='使用次数')
    created_at = models.DateTimeField(
        default=timezone.now, verbose_name='创建时间')

    class Meta:
        db_table = 'tags'
        verbose_name = '标签'
        verbose_name_plural = '标签'
        ordering = ['-usage_count', 'name']

    def __str__(self):
        return self.name


class BlogPostTag(models.Model):
    """博客文章标签关联模型"""

    blog_post = models.ForeignKey(
        'blogs.BlogPost', on_delete=models.CASCADE, related_name='tags', verbose_name='博客文章')
    tag = models.ForeignKey(Tag, on_delete=models.CASCADE,
                            related_name='blog_posts', verbose_name='标签')
    created_at = models.DateTimeField(
        default=timezone.now, verbose_name='创建时间')

    class Meta:
        db_table = 'blog_post_tags'
        verbose_name = '博客文章标签'
        verbose_name_plural = '博客文章标签'
        unique_together = [('blog_post', 'tag')]
        indexes = [
            models.Index(fields=['blog_post']),
            models.Index(fields=['tag']),
        ]

    def __str__(self):
        return f"{self.blog_post.title} - {self.tag.name}"


class CompressedImage(models.Model):
    """压缩图片模型"""

    # 图片类型选择
    IMAGE_TYPES = [
        ('avatar', '头像'),
        ('cover', '封面'),
        ('content', '内容图片'),
        ('general', '通用图片'),
    ]

    # 压缩状态
    STATUS_CHOICES = [
        ('pending', '待处理'),
        ('processing', '处理中'),
        ('completed', '已完成'),
        ('failed', '处理失败'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    # 基本信息
    name = models.CharField(max_length=255, verbose_name='图片名称')
    image_type = models.CharField(
        max_length=20, choices=IMAGE_TYPES, default='general', verbose_name='图片类型')

    # 原始图片
    original_image = models.ImageField(
        upload_to=upload_to_images, verbose_name='原始图片')
    original_size = models.IntegerField(default=0, verbose_name='原始文件大小(字节)')
    original_width = models.IntegerField(default=0, verbose_name='原始宽度')
    original_height = models.IntegerField(default=0, verbose_name='原始高度')
    original_format = models.CharField(
        max_length=10, default='', verbose_name='原始格式')

    # 压缩后图片
    compressed_image = models.ImageField(
        upload_to=upload_to_images, null=True, blank=True, verbose_name='压缩图片')
    compressed_size = models.IntegerField(
        default=0, verbose_name='压缩后文件大小(字节)')
    compression_ratio = models.FloatField(default=0, verbose_name='压缩比例')

    # 多尺寸图片 (JSON存储路径)
    size_variants = models.JSONField(default=dict, verbose_name='多尺寸图片')

    # 处理状态
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default='pending', verbose_name='处理状态')
    error_message = models.TextField(blank=True, verbose_name='错误信息')

    # 元数据
    uploader = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, verbose_name='上传者')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='创建时间')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新时间')

    class Meta:
        db_table = 'compressed_images'
        verbose_name = '压缩图片'
        verbose_name_plural = '压缩图片'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['image_type', 'status']),
            models.Index(fields=['uploader', '-created_at']),
        ]

    def __str__(self):
        return f"{self.name} ({self.get_image_type_display()})"

    @property
    def compression_percentage(self):
        """压缩百分比"""
        if self.original_size > 0 and self.compressed_size > 0:
            return round((1 - self.compressed_size / self.original_size) * 100, 2)
        return 0

    @property
    def original_size_mb(self):
        """原始文件大小(MB)"""
        return round(self.original_size / (1024 * 1024), 2)

    @property
    def compressed_size_mb(self):
        """压缩后文件大小(MB)"""
        return round(self.compressed_size / (1024 * 1024), 2)

    def get_size_variant_url(self, size_name):
        """获取指定尺寸的图片URL"""
        if size_name in self.size_variants:
            return self.size_variants[size_name]
        return None

    def get_best_image_url(self, preferred_size=None):
        """获取最佳图片URL"""
        # 优先返回指定尺寸
        if preferred_size and preferred_size in self.size_variants:
            return self.size_variants[preferred_size]

        # 返回压缩图片
        if self.compressed_image:
            return self.compressed_image.url

        # 返回原始图片
        return self.original_image.url if self.original_image else None


class ImageCompressionSettings(models.Model):
    """图片压缩设置"""

    name = models.CharField(max_length=100, unique=True, verbose_name='设置名称')

    # 压缩参数
    quality = models.IntegerField(default=80, verbose_name='压缩质量(1-100)')
    format = models.CharField(
        max_length=10, default='WEBP', verbose_name='输出格式')
    max_width = models.IntegerField(default=1200, verbose_name='最大宽度')
    max_height = models.IntegerField(default=1200, verbose_name='最大高度')

    # 是否生成多尺寸
    generate_sizes = models.BooleanField(default=True, verbose_name='生成多尺寸')
    size_config = models.JSONField(default=dict, verbose_name='尺寸配置')

    # 应用范围
    image_types = models.JSONField(default=list, verbose_name='适用图片类型')

    # 状态
    is_active = models.BooleanField(default=True, verbose_name='是否启用')
    is_default = models.BooleanField(default=False, verbose_name='是否默认')

    created_at = models.DateTimeField(auto_now_add=True, verbose_name='创建时间')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新时间')

    class Meta:
        db_table = 'image_compression_settings'
        verbose_name = '图片压缩设置'
        verbose_name_plural = '图片压缩设置'
        ordering = ['-is_default', 'name']

    def __str__(self):
        return f"{self.name} (质量:{self.quality}%)"

    def save(self, *args, **kwargs):
        # 确保只有一个默认设置
        if self.is_default:
            ImageCompressionSettings.objects.filter(
                is_default=True).update(is_default=False)
        super().save(*args, **kwargs)


class SearchHistory(models.Model):
    """搜索历史"""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
                             related_name='search_history', verbose_name='用户')
    keyword = models.CharField(
        max_length=100, db_index=True, verbose_name='搜索关键词')
    search_type = models.CharField(
        max_length=20, default='all', verbose_name='搜索类型')
    search_time = models.DateTimeField(
        auto_now_add=True, db_index=True, verbose_name='搜索时间')

    class Meta:
        db_table = 'search_history'
        verbose_name = '搜索历史'
        verbose_name_plural = '搜索历史'
        ordering = ['-search_time']
        indexes = [
            models.Index(fields=['user', '-search_time']),
            models.Index(fields=['keyword']),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.keyword}"


class HotKeyword(models.Model):
    """热门搜索词"""

    TREND_CHOICES = [
        ('up', '上升'),
        ('down', '下降'),
        ('stable', '稳定'),
    ]

    keyword = models.CharField(
        max_length=100, unique=True, db_index=True, verbose_name='关键词')
    count = models.IntegerField(default=0, db_index=True, verbose_name='搜索次数')
    trend = models.CharField(
        max_length=10, choices=TREND_CHOICES, default='stable', verbose_name='趋势')
    last_updated = models.DateTimeField(auto_now=True, verbose_name='最后更新时间')

    class Meta:
        db_table = 'hot_keywords'
        verbose_name = '热门搜索词'
        verbose_name_plural = '热门搜索词'
        ordering = ['-count']
        indexes = [
            models.Index(fields=['-count']),
        ]

    def __str__(self):
        return f"{self.keyword} ({self.count}次)"


class EmailVerificationCode(models.Model):
    """
    邮箱验证码模型
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(verbose_name='邮箱')
    code = models.CharField(max_length=6, verbose_name='验证码')
    purpose = models.CharField(
        max_length=20,
        choices=[
            ('register', '注册'),
            ('reset_password', '重置密码'),
            ('change_email', '更改邮箱'),
        ],
        verbose_name='用途'
    )
    is_used = models.BooleanField(default=False, verbose_name='是否已使用')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='创建时间')
    expires_at = models.DateTimeField(verbose_name='过期时间')

    class Meta:
        db_table = 'email_verification_codes'
        verbose_name = '邮箱验证码'
        verbose_name_plural = '邮箱验证码'

    def __str__(self):
        return f"{self.email} - {self.code}"

    @classmethod
    def generate_code(cls, length=6):
        """
        生成指定长度的数字验证码
        """
        import random
        return ''.join([str(random.randint(0, 9)) for _ in range(length)])

    @classmethod
    def create_code(cls, email, purpose):
        """
        创建验证码
        """
        code = cls.generate_code()

        # 计算过期时间，默认10分钟
        from django.utils import timezone
        expires_at = timezone.now() + timezone.timedelta(minutes=getattr(settings,
                                                                         'EMAIL_VERIFICATION_CODE_EXPIRY', 10))

        verification_code = cls.objects.create(
            email=email,
            code=code,
            purpose=purpose,
            expires_at=expires_at
        )
        return verification_code

    def is_expired(self):
        """
        检查验证码是否过期
        """
        from django.utils import timezone
        return timezone.now() > self.expires_at

    def is_valid(self):
        """
        检查验证码是否有效（未过期且未使用）
        """
        return not self.is_used and not self.is_expired()

    @classmethod
    def verify_code(cls, email, code, purpose):
        """
        验证验证码
        """
        try:
            verification_code = cls.objects.get(
                email=email,
                code=code,
                purpose=purpose
            )

            if verification_code.is_valid():
                verification_code.is_used = True
                verification_code.save()
                return True
            return False
        except cls.DoesNotExist:
            return False
