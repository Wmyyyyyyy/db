from .models_login_log import LoginLog
from django.db import models
from django.utils import timezone


class User(models.Model):
    """用户模型"""

    ROLE_CHOICES = [
        ('user', '普通用户'),
        ('admin', '管理员'),
    ]

    STATUS_CHOICES = [
        ('active', '正常'),
        ('disabled', '禁用'),
        ('deleted', '已删除'),
    ]

    username = models.CharField(
        max_length=50, unique=True, db_index=True, verbose_name='用户名')
    email = models.EmailField(unique=True, db_index=True, verbose_name='邮箱')
    password_hash = models.CharField(max_length=255, verbose_name='密码哈希')
    real_name = models.CharField(
        max_length=100, blank=True, null=True, verbose_name='真实姓名')
    nickname = models.CharField(
        max_length=50, blank=True, null=True, verbose_name='昵称')
    bio = models.TextField(blank=True, null=True, verbose_name='个人简介')
    avatar_url = models.CharField(
        max_length=255, blank=True, null=True, verbose_name='头像URL')
    role = models.CharField(
        max_length=20, choices=ROLE_CHOICES, default='user', verbose_name='角色')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES,
                              default='active', db_index=True, verbose_name='状态')
    created_at = models.DateTimeField(
        default=timezone.now, db_index=True, verbose_name='创建时间')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新时间')

    # 添加Django认证系统所需的字段定义
    USERNAME_FIELD = 'username'  # 指定用于登录的字段
    REQUIRED_FIELDS = ['email']  # 创建超级用户时需要的字段

    class Meta:
        db_table = 'users'
        verbose_name = '用户'
        verbose_name_plural = '用户'
        ordering = ['-created_at']

    def __str__(self):
        return self.username

    @property
    def is_authenticated(self):
        """
        用户是否已认证
        始终返回True，因为这是一个真实的用户对象
        """
        return True

    @property
    def is_anonymous(self):
        """
        用户是否匿名
        始终返回False，因为这是一个真实的用户对象
        """
        return False

    @property
    def is_staff(self):
        """Django-compatible admin flag used by permission checks."""
        return self.role == 'admin' and self.status == 'active'

    @property
    def is_superuser(self):
        """Django-compatible superuser flag."""
        return self.role == 'admin' and self.status == 'active'

    def has_perm(self, perm, obj=None):
        """Minimal permission API compatibility for Django/DRF."""
        return self.is_superuser

    def has_module_perms(self, app_label):
        """Minimal module permission API compatibility."""
        return self.is_superuser


# 导入登录日志模型
