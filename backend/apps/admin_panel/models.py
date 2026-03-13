from django.db import models
from django.utils import timezone


class Report(models.Model):
    """举报模型"""
    
    CONTENT_TYPE_CHOICES = [
        ('blog', '博客'),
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
        verbose_name = '公告'
        verbose_name_plural = '公告'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status', 'start_time', 'end_time']),
        ]
    
    def __str__(self):
        return self.title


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


class SensitiveWordCategory(models.Model):
    """敏感词分类模型"""
    
    TYPE_CHOICES = [
        ('politics', '政治敏感'),
        ('pornography', '色情低俗'),
        ('violence', '暴力恐怖'),
        ('gambling', '赌博诈骗'),
        ('drugs', '毒品相关'),
        ('advertising', '广告营销'),
        ('insult', '侮辱谩骂'),
        ('privacy', '隐私信息'),
        ('other', '其他类型'),
    ]
    
    name = models.CharField(max_length=50, unique=True, verbose_name='分类名称')
    code = models.CharField(max_length=30, unique=True, verbose_name='分类代码')
    type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='other', verbose_name='分类类型')
    description = models.TextField(blank=True, null=True, verbose_name='分类描述')
    priority = models.IntegerField(default=0, verbose_name='优先级（数字越大优先级越高）')
    is_active = models.BooleanField(default=True, db_index=True, verbose_name='是否启用')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='创建时间')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新时间')
    
    class Meta:
        db_table = 'sensitive_word_categories'
        verbose_name = '敏感词分类'
        verbose_name_plural = '敏感词分类'
        ordering = ['-priority', 'name']
    
    def __str__(self):
        return self.name


class SensitiveWord(models.Model):
    """敏感词模型"""
    
    LEVEL_CHOICES = [
        ('low', '低风险'),
        ('medium', '中风险'),
        ('high', '高风险'),
        ('critical', '严重'),
    ]
    
    STATUS_CHOICES = [
        ('active', '启用'),
        ('inactive', '禁用'),
    ]
    
    ACTION_CHOICES = [
        ('none', '按风险等级处理'),
        ('replace', '替换处理'),
        ('auto_replace', '自动替换为****'),
        ('block', '直接拦截'),
        ('ai_verify', 'AI辅助验证'),
    ]
    
    word = models.CharField(max_length=100, unique=True, db_index=True, verbose_name='敏感词')
    category = models.ForeignKey(
        SensitiveWordCategory,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='words',
        verbose_name='所属分类'
    )
    level = models.CharField(max_length=20, choices=LEVEL_CHOICES, default='medium', verbose_name='风险等级')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active', db_index=True, verbose_name='状态')
    action = models.CharField(max_length=20, choices=ACTION_CHOICES, default='none', verbose_name='处理方式')
    replace_word = models.CharField(max_length=100, blank=True, null=True, verbose_name='替换词')
    description = models.TextField(blank=True, null=True, verbose_name='备注说明')
    source = models.CharField(max_length=100, blank=True, null=True, verbose_name='来源')
    hit_count = models.IntegerField(default=0, verbose_name='命中次数')
    last_hit_at = models.DateTimeField(null=True, blank=True, verbose_name='最后命中时间')
    created_by = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_sensitive_words',
        verbose_name='创建者'
    )
    created_at = models.DateTimeField(default=timezone.now, db_index=True, verbose_name='创建时间')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新时间')
    
    class Meta:
        db_table = 'sensitive_words'
        verbose_name = '敏感词'
        verbose_name_plural = '敏感词'
        ordering = ['-level', 'word']
        indexes = [
            models.Index(fields=['status', 'word']),
            models.Index(fields=['category', 'status']),
            models.Index(fields=['level', 'status']),
        ]
    
    def __str__(self):
        return f'{self.word} ({self.get_level_display()})'
    
    def increment_hit_count(self):
        """增加命中次数"""
        self.hit_count += 1
        self.last_hit_at = timezone.now()
        self.save(update_fields=['hit_count', 'last_hit_at'])


class SensitiveWordWhitelist(models.Model):
    """敏感词白名单模型"""
    
    word = models.CharField(max_length=100, unique=True, db_index=True, verbose_name='白名单词汇')
    description = models.TextField(blank=True, null=True, verbose_name='说明')
    created_by = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_whitelist_words',
        verbose_name='创建者'
    )
    created_at = models.DateTimeField(default=timezone.now, verbose_name='创建时间')
    
    class Meta:
        db_table = 'sensitive_word_whitelist'
        verbose_name = '敏感词白名单'
        verbose_name_plural = '敏感词白名单'
        ordering = ['word']
    
    def __str__(self):
        return self.word


class TextModerationLog(models.Model):
    """文本审查日志模型"""
    
    RESULT_CHOICES = [
        ('approved', '通过'),
        ('rejected', '拒绝'),
        ('reviewing', '待审核'),
    ]
    
    content_type = models.CharField(max_length=50, verbose_name='内容类型')
    content_id = models.BigIntegerField(null=True, blank=True, verbose_name='内容ID')
    content_preview = models.CharField(max_length=200, blank=True, null=True, verbose_name='内容预览')
    user = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='moderation_logs',
        verbose_name='用户'
    )
    moderator = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='moderated_logs',
        verbose_name='审核人'
    )
    ip_address = models.CharField(max_length=50, blank=True, null=True, verbose_name='IP地址')
    result = models.CharField(max_length=20, choices=RESULT_CHOICES, default='approved', verbose_name='审查结果')
    risk_level = models.CharField(max_length=20, default='LOW', verbose_name='风险等级')
    safety_score = models.IntegerField(default=100, verbose_name='安全评分')
    detected_words = models.JSONField(default=list, blank=True, verbose_name='检测到的敏感词')
    violations = models.JSONField(default=list, blank=True, verbose_name='违规项')
    reason = models.TextField(blank=True, null=True, verbose_name='拒绝理由')
    created_at = models.DateTimeField(default=timezone.now, db_index=True, verbose_name='创建时间')
    
    class Meta:
        db_table = 'text_moderation_logs'
        verbose_name = '文本审查日志'
        verbose_name_plural = '文本审查日志'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'created_at']),
            models.Index(fields=['result', 'created_at']),
            models.Index(fields=['risk_level', 'created_at']),
        ]
    
    def __str__(self):
        return f'{self.content_type} - {self.get_result_display()}'


class ContentReplacementLog(models.Model):
    """内容替换日志模型"""

    FEEDBACK_CHOICES = [
        ('none', '无反馈'),
        ('agree', '认可替换'),
        ('disagree', '不认可替换'),
        ('report', '举报误判'),
    ]

    content_type = models.CharField(max_length=50, verbose_name='内容类型')
    content_id = models.BigIntegerField(verbose_name='内容ID')
    original_content = models.TextField(verbose_name='原始内容')
    replaced_content = models.TextField(verbose_name='替换后内容')
    replaced_words = models.JSONField(default=list, verbose_name='被替换的敏感词列表')
    risk_level = models.CharField(max_length=20, verbose_name='风险等级')
    user = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='content_replacement_logs',
        verbose_name='用户'
    )
    ip_address = models.GenericIPAddressField(null=True, blank=True, verbose_name='IP地址')
    user_feedback = models.CharField(
        max_length=20,
        choices=FEEDBACK_CHOICES,
        default='none',
        verbose_name='用户反馈'
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True, verbose_name='创建时间')

    class Meta:
        db_table = 'content_replacement_logs'
        verbose_name = '内容替换日志'
        verbose_name_plural = '内容替换日志'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'created_at']),
            models.Index(fields=['content_type', 'content_id']),
            models.Index(fields=['user_feedback', 'created_at']),
            models.Index(fields=['risk_level', 'created_at']),
        ]

    def __str__(self):
        return f'{self.content_type} #{self.content_id} - {self.risk_level}'


class SensitiveWordAppeal(models.Model):
    """敏感词申诉模型"""

    STATUS_CHOICES = [
        ('pending', '待处理'),
        ('reviewing', '处理中'),
        ('approved', '通过'),
        ('rejected', '驳回'),
        ('withdrawn', '已撤回'),
    ]

    replacement_log = models.ForeignKey(
        ContentReplacementLog,
        on_delete=models.CASCADE,
        related_name='appeals',
        verbose_name='替换日志'
    )
    user = models.ForeignKey(
        'users.User',
        on_delete=models.CASCADE,
        related_name='sensitive_word_appeals',
        verbose_name='申诉用户'
    )
    appeal_reason = models.TextField(verbose_name='申诉理由')
    original_word = models.CharField(max_length=100, verbose_name='被替换的原始词')
    suggested_word = models.CharField(max_length=100, blank=True, verbose_name='建议替换词')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending', db_index=True, verbose_name='状态')
    reviewed_by = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='reviewed_sensitive_word_appeals',
        verbose_name='审核人'
    )
    review_note = models.TextField(blank=True, verbose_name='审核意见')
    reviewed_at = models.DateTimeField(null=True, blank=True, verbose_name='审核时间')
    created_at = models.DateTimeField(auto_now_add=True, db_index=True, verbose_name='创建时间')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新时间')

    class Meta:
        db_table = 'sensitive_word_appeals'
        verbose_name = '敏感词申诉'
        verbose_name_plural = '敏感词申诉'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'status']),
            models.Index(fields=['status', 'created_at']),
            models.Index(fields=['reviewed_by', 'reviewed_at']),
        ]

    def __str__(self):
        return f'申诉 #{self.id} - {self.get_status_display()}'


class SensitiveWordStatistics(models.Model):
    """敏感词统计模型"""

    date = models.DateField(verbose_name='统计日期')
    word = models.CharField(max_length=100, verbose_name='敏感词')
    category = models.CharField(max_length=50, verbose_name='分类')
    hit_count = models.IntegerField(default=0, verbose_name='命中次数')
    replace_count = models.IntegerField(default=0, verbose_name='替换次数')
    block_count = models.IntegerField(default=0, verbose_name='拦截次数')
    appeal_count = models.IntegerField(default=0, verbose_name='申诉次数')
    appeal_approved_count = models.IntegerField(default=0, verbose_name='申诉通过次数')
    false_positive_count = models.IntegerField(default=0, verbose_name='误判次数')

    class Meta:
        db_table = 'sensitive_word_statistics'
        verbose_name = '敏感词统计'
        verbose_name_plural = '敏感词统计'
        unique_together = ['date', 'word']
        ordering = ['-date', '-hit_count']
        indexes = [
            models.Index(fields=['date', 'category']),
            models.Index(fields=['hit_count', 'date']),
        ]

    def __str__(self):
        return f'{self.word} - {self.date}'


class AIVerificationCache(models.Model):
    """AI验证结果缓存"""

    content_hash = models.CharField(max_length=64, unique=True, verbose_name='内容哈希')
    verification_result = models.JSONField(verbose_name='验证结果')
    confidence_score = models.FloatField(verbose_name='置信度分数')
    created_at = models.DateTimeField(auto_now_add=True, db_index=True, verbose_name='创建时间')
    expires_at = models.DateTimeField(null=True, blank=True, verbose_name='过期时间')

    class Meta:
        db_table = 'ai_verification_cache'
        verbose_name = 'AI验证缓存'
        verbose_name_plural = 'AI验证缓存'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['created_at']),
            models.Index(fields=['expires_at']),
        ]

    def __str__(self):
        return f'{self.content_hash[:16]}... - {self.confidence_score:.2f}'

    def is_expired(self):
        """检查缓存是否过期"""
        if self.expires_at is None:
            return False
        from django.utils import timezone
        return timezone.now() > self.expires_at

    @classmethod
    def create_with_expiry(cls, content_hash, verification_result, confidence_score, expiry_hours=24):
        """创建带过期时间的缓存"""
        from django.utils import timezone
        from datetime import timedelta

        expires_at = timezone.now() + timedelta(hours=expiry_hours)
        return cls.objects.create(
            content_hash=content_hash,
            verification_result=verification_result,
            confidence_score=confidence_score,
            expires_at=expires_at
        )


class Backup(models.Model):
    """备份记录模型"""
    
    STATUS_CHOICES = [
        ('pending', '待处理'),
        ('running', '进行中'),
        ('completed', '已完成'),
        ('failed', '失败'),
    ]
    
    TYPE_CHOICES = [
        ('full', '完整备份'),
        ('database', '仅数据库'),
        ('media', '仅媒体文件'),
    ]
    
    file_name = models.CharField(max_length=255, db_index=True, verbose_name='文件名')
    file_path = models.CharField(max_length=500, verbose_name='文件路径')
    file_size = models.BigIntegerField(null=True, blank=True, verbose_name='文件大小(字节)')
    backup_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='full', verbose_name='备份类型')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending', db_index=True, verbose_name='状态')
    error_message = models.TextField(blank=True, null=True, verbose_name='错误信息')
    description = models.CharField(max_length=500, blank=True, null=True, verbose_name='描述')
    checksum = models.CharField(max_length=64, blank=True, null=True, verbose_name='文件校验码(SHA256)')
    
    created_by = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='backups',
        verbose_name='创建者'
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True, verbose_name='创建时间')
    completed_at = models.DateTimeField(null=True, blank=True, verbose_name='完成时间')
    
    class Meta:
        db_table = 'backups'
        verbose_name = '备份记录'
        verbose_name_plural = '备份记录'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status', 'created_at']),
            models.Index(fields=['backup_type', 'created_at']),
        ]
    
    def __str__(self):
        return f'{self.file_name} - {self.get_status_display()}'
    
    def get_file_size_display(self):
        """获取格式化的文件大小"""
        if not self.file_size:
            return '-'
        for unit in ['B', 'KB', 'MB', 'GB', 'TB']:
            if self.file_size < 1024.0:
                return f'{self.file_size:.2f} {unit}'
            self.file_size /= 1024.0
        return f'{self.file_size:.2f} PB'
