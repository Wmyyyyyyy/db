from django.db import models
from django.utils import timezone


class Report(models.Model):
    """举报模型"""
    
    CONTENT_TYPE_CHOICES = [
        ('blog', '博客'),
        ('question', '问题'),
        ('answer', '答案'),
        ('comment', '评论'),
        ('user', '用户'),
        ('column', '专栏'),
        ('dynamic', '动态'),
    ]
    
    # 举报原因（简化版）
    REASON_CHOICES = [
        ('spam', '垃圾广告'),
        ('inappropriate', '不良信息'),
        ('plagiarism', '抄袭剽窃'),
        ('harassment', '人身攻击'),
        ('false_info', '虚假信息'),
        ('other', '其他'),
    ]
    
    STATUS_CHOICES = [
        ('pending', '待处理'),
        ('reviewing', '处理中'),
        ('resolved', '已处理'),
        ('rejected', '已驳回'),
    ]
    
    # 处理结果
    RESULT_CHOICES = [
        ('delete', '删除内容'),
        ('hide', '隐藏内容'),
        ('warn', '警告作者'),
        ('reject', '驳回举报'),
    ]
    
    # 举报人信息
    reporter = models.ForeignKey(
        'users.User',
        on_delete=models.CASCADE,
        related_name='submitted_reports',
        db_index=True,
        verbose_name='举报者'
    )
    reporter_ip = models.GenericIPAddressField(
        null=True,
        blank=True,
        verbose_name='举报IP'
    )
    
    # 被举报内容
    content_type = models.CharField(
        max_length=20,
        choices=CONTENT_TYPE_CHOICES,
        verbose_name='内容类型'
    )
    content_id = models.BigIntegerField(verbose_name='内容ID')
    content_author = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reported_contents',
        verbose_name='内容作者'
    )
    
    # 举报原因
    reason = models.CharField(
        max_length=50,
        choices=REASON_CHOICES,
        default='other',
        verbose_name='举报原因'
    )
    description = models.TextField(
        blank=True,
        verbose_name='详细说明'
    )
    
    # 处理状态
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending',
        db_index=True,
        verbose_name='状态'
    )
    
    # 处理信息
    handler = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='handled_reports',
        verbose_name='处理人'
    )
    handle_result = models.CharField(
        max_length=20,
        choices=RESULT_CHOICES,
        blank=True,
        verbose_name='处理结果'
    )
    handle_note = models.TextField(
        blank=True,
        verbose_name='处理说明'
    )
    handled_at = models.DateTimeField(
        null=True,
        blank=True,
        verbose_name='处理时间'
    )
    
    # 时间戳
    created_at = models.DateTimeField(
        default=timezone.now,
        db_index=True,
        verbose_name='创建时间'
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        verbose_name='更新时间'
    )
    
    class Meta:
        db_table = 'reports'
        verbose_name = '举报'
        verbose_name_plural = '举报'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['reporter', 'status']),
            models.Index(fields=['content_type', 'content_id']),
            models.Index(fields=['status', 'created_at']),
            models.Index(fields=['handler', 'handled_at']),
        ]
    
    def __str__(self):
        return f'Report {self.id} - {self.content_type} {self.content_id}'
    
    def get_content_title(self):
        """获取被举报内容的标题"""
        try:
            if self.content_type == 'blog':
                from apps.blogs.models import BlogPost
                blog = BlogPost.objects.get(id=self.content_id)
                return blog.title
            elif self.content_type == 'comment':
                from apps.comments.models import Comment
                comment = Comment.objects.get(id=self.content_id)
                return f'评论 #{self.content_id}'
            elif self.content_type == 'user':
                from apps.users.models import User
                user = User.objects.get(id=self.content_id)
                return f'用户 {user.username}'
            elif self.content_type == 'column':
                from apps.columns.models import Column
                column = Column.objects.get(id=self.content_id)
                return column.name
            elif self.content_type == 'dynamic':
                from apps.dynamics.models import Dynamic
                dynamic = Dynamic.objects.get(id=self.content_id)
                return f'动态 #{self.content_id}'
        except Exception:
            return f'{self.get_content_type_display()} #{self.content_id}'
        
        return f'{self.get_content_type_display()} #{self.content_id}'


class Announcement(models.Model):
    """公告模型"""
    
    TYPE_CHOICES = [
        ('notice', '通知'),
        ('warning', '警告'),
        ('important', '重要'),
    ]
    
    STATUS_CHOICES = [
        ('draft', '草稿'),
        ('published', '已发布'),
        ('deleted', '已删除'),
    ]
    
    creator = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='announcements', verbose_name='创建者')
    title = models.CharField(max_length=200, verbose_name='标题')
    content = models.TextField(verbose_name='内容')
    type = models.CharField(max_length=20, choices=TYPE_CHOICES, verbose_name='类型')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft', db_index=True, verbose_name='状态')
    start_time = models.DateTimeField(null=True, blank=True, verbose_name='开始时间')
    end_time = models.DateTimeField(null=True, blank=True, verbose_name='结束时间')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='创建时间')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新时间')
    
    class Meta:
        db_table = 'announcements'


class Feedback(models.Model):
    """反馈建议模型"""
    
    TYPE_CHOICES = [
        ('suggestion', '功能建议'),
        ('bug', '程序错误'),
        ('complaint', '内容投诉'),
        ('other', '其他'),
    ]
    
    STATUS_CHOICES = [
        ('pending', '待处理'),
        ('reviewing', '处理中'),
        ('resolved', '已处理'),
        ('ignored', '已忽略'),
    ]
    
    # 反馈人信息（可选，支持匿名反馈）
    user = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='feedbacks',
        verbose_name='反馈用户'
    )
    email = models.EmailField(blank=True, verbose_name='联系邮箱')
    
    # 反馈内容
    type = models.CharField(
        max_length=20,
        choices=TYPE_CHOICES,
        default='suggestion',
        verbose_name='反馈类型'
    )
    content = models.TextField(verbose_name='详细内容')
    
    # 状态
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending',
        db_index=True,
        verbose_name='处理状态'
    )
    
    # 处理信息
    handler = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='handled_feedbacks',
        verbose_name='处理人'
    )
    handle_note = models.TextField(blank=True, verbose_name='处理说明')
    handled_at = models.DateTimeField(null=True, blank=True, verbose_name='处理时间')
    
    # 时间戳
    created_at = models.DateTimeField(default=timezone.now, db_index=True, verbose_name='创建时间')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新时间')
    
    class Meta:
        db_table = 'feedbacks'
        verbose_name = '反馈建议'
        verbose_name_plural = '反馈建议'
        ordering = ['-created_at']
    
    def __str__(self):
        return f'Feedback {self.id} - {self.get_type_display()}'
        verbose_name = '公告'
        verbose_name_plural = '公告'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status', 'start_time', 'end_time']),
        ]
    
    def __str__(self):
        return self.title


class SystemConfig(models.Model):
    """系统配置模型"""
    
    key = models.CharField(max_length=100, unique=True, db_index=True, verbose_name='配置键')
    value = models.TextField(verbose_name='配置值')
    description = models.TextField(blank=True, null=True, verbose_name='配置描述')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新时间')
    
    class Meta:
        db_table = 'system_configs'
        verbose_name = '系统配置'
        verbose_name_plural = '系统配置'
        ordering = ['key']
    
    def __str__(self):
        return self.key


class OperationLog(models.Model):
    """操作日志模型"""
    
    operator = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='operation_logs', db_index=True, verbose_name='操作者')
    action_type = models.CharField(max_length=50, db_index=True, verbose_name='操作类型')
    target_type = models.CharField(max_length=50, blank=True, null=True, verbose_name='目标类型')
    target_id = models.BigIntegerField(null=True, blank=True, verbose_name='目标ID')
    description = models.TextField(blank=True, null=True, verbose_name='操作描述')
    ip_address = models.CharField(max_length=50, blank=True, null=True, verbose_name='IP地址')
    created_at = models.DateTimeField(default=timezone.now, db_index=True, verbose_name='创建时间')
    
    class Meta:
        db_table = 'operation_logs'
        verbose_name = '操作日志'
        verbose_name_plural = '操作日志'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['operator', 'created_at']),
            models.Index(fields=['action_type', 'created_at']),
        ]
    
    def __str__(self):
        return f'{self.operator.username} - {self.action_type}'
