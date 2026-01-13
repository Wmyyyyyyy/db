"""
登录日志模型
轻量化设计，只记录核心信息
"""
from django.db import models
from django.utils import timezone


class LoginLog(models.Model):
    """登录日志"""
    
    # 登录状态
    STATUS_SUCCESS = 'success'
    STATUS_FAILED = 'failed'
    
    STATUS_CHOICES = [
        (STATUS_SUCCESS, '成功'),
        (STATUS_FAILED, '失败'),
    ]
    
    # 核心字段
    username = models.CharField('用户名', max_length=150, db_index=True)
    ip_address = models.GenericIPAddressField('IP地址', db_index=True)
    status = models.CharField('登录状态', max_length=10, choices=STATUS_CHOICES, db_index=True)
    error_reason = models.CharField('失败原因', max_length=200, blank=True, default='')
    login_time = models.DateTimeField('登录时间', default=timezone.now, db_index=True)
    
    class Meta:
        db_table = 'login_logs'
        ordering = ['-login_time']
        indexes = [
            models.Index(fields=['-login_time']),
            models.Index(fields=['username', '-login_time']),
            models.Index(fields=['ip_address', '-login_time']),
            models.Index(fields=['status', '-login_time']),
        ]
        verbose_name = '登录日志'
        verbose_name_plural = '登录日志'
    
    def __str__(self):
        return f'{self.username} - {self.ip_address} - {self.status} - {self.login_time}'
