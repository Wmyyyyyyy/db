"""
后台管理序列化器
"""
from rest_framework import serializers
from apps.users.models import User
from apps.users.serializers import UserPublicSerializer
from apps.blogs.models import BlogPost
from apps.comments.models import Comment
from apps.columns.models import Column
from apps.common.models import Tag, BlogPostTag
from .models import (
    SystemConfig, Announcement, Report, Feedback,
    SensitiveWord, SensitiveWordCategory, SensitiveWordWhitelist, TextModerationLog,
    ContentReplacementLog, SensitiveWordAppeal, Backup
)


class AdminUserListSerializer(serializers.ModelSerializer):
    """管理员用户列表序列化器"""
    
    class Meta:
        model = User
        fields = [
            'id', 'username', 'real_name', 'email', 'nickname', 'role', 'status',
            'created_at', 'updated_at'
        ]


class AdminUserDetailSerializer(serializers.ModelSerializer):
    """管理员用户详情序列化器"""
    
    # 统计信息
    post_count = serializers.SerializerMethodField()
    comment_count = serializers.SerializerMethodField()
    follower_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = [
            'id', 'username', 'real_name', 'email', 'nickname', 'bio', 'avatar_url',
            'role', 'status', 'created_at', 'updated_at',
            'post_count', 'comment_count',
            'follower_count', 'following_count'
        ]
    
    def get_post_count(self, obj):
        """获取用户发布的博客数量"""
        return BlogPost.objects.filter(author=obj, status__in=['published', 'draft']).count()
    
    def get_comment_count(self, obj):
        """获取用户发表的评论数量"""
        return Comment.objects.filter(author=obj, status='active').count()
    
    def get_follower_count(self, obj):
        """获取用户的粉丝数量"""
        from apps.interactions.models import Follow
        return Follow.objects.filter(following=obj).count()
    
    def get_following_count(self, obj):
        """获取用户关注的人数"""
        from apps.interactions.models import Follow
        return Follow.objects.filter(follower=obj).count()


class AdminLoginSerializer(serializers.Serializer):
    """管理员登录序列化器"""
    
    username = serializers.CharField(
        max_length=50,
        required=True,
        error_messages={
            'required': '用户名不能为空',
            'max_length': '用户名长度不能超过50个字符'
        }
    )
    
    password = serializers.CharField(
        max_length=128,
        required=True,
        error_messages={
            'required': '密码不能为空',
            'max_length': '密码长度不能超过128个字符'
        }
    )
    
    def validate_username(self, value):
        """验证用户名"""
        if not value.strip():
            raise serializers.ValidationError('用户名不能为空')
        return value.strip()
    
    def validate_password(self, value):
        """验证密码"""
        if not value.strip():
            raise serializers.ValidationError('密码不能为空')
        return value.strip()


class AdminBlogListSerializer(serializers.ModelSerializer):
    """管理员博客列表序列化器"""
    
    author_username = serializers.CharField(source='author.username', read_only=True)
    column_name = serializers.CharField(source='column.name', read_only=True)
    
    class Meta:
        model = BlogPost
        fields = [
            'id', 'title', 'author_username', 'column_name', 'status',
            'view_count', 'comment_count', 'collection_count',
            'published_at', 'created_at', 'updated_at'
        ]


class AdminCommentListSerializer(serializers.ModelSerializer):
    """管理员评论列表序列化器"""
    
    author = serializers.SerializerMethodField()
    content = serializers.CharField(read_only=True)
    blog_title = serializers.SerializerMethodField()
    
    class Meta:
        model = Comment
        fields = [
            'id', 'author', 'content_type', 'content_id',
            'content', 'status', 'created_at', 'updated_at',
            'blog_title'
        ]
    
    def get_author(self, obj):
        """获取作者信息"""
        if obj.author:
            return {
                'id': obj.author.id,
                'username': obj.author.username,
                'email': obj.author.email
            }
        return None
    
    def get_blog_title(self, obj):
        """获取博客标题"""
        if obj.content_type == 'blog':
            blog_titles = self.context.get('blog_titles', {})
            if obj.content_id in blog_titles:
                return blog_titles[obj.content_id]
            try:
                blog = BlogPost.objects.only('title').get(id=obj.content_id)
                return blog.title
            except BlogPost.DoesNotExist:
                return None
        return None


class AdminColumnListSerializer(serializers.ModelSerializer):
    """管理员专栏列表序列化器"""
    
    author_username = serializers.CharField(source='author.username', read_only=True)
    
    class Meta:
        model = Column
        fields = [
            'id', 'name', 'author_username', 'post_count', 'subscriber_count',
            'is_recommended', 'status', 'created_at', 'updated_at'
        ]


class AdminTagListSerializer(serializers.ModelSerializer):
    """管理员标签列表序列化器"""
    
    blog_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Tag
        fields = [
            'id', 'name', 'usage_count', 'blog_count',
            'created_at'
        ]
    
    def get_blog_count(self, obj):
        """获取标签关联的博客数量"""
        return BlogPostTag.objects.filter(tag=obj).count()


class AdminTagDetailSerializer(serializers.ModelSerializer):
    """管理员标签详情序列化器"""
    
    blog_count = serializers.SerializerMethodField()
    recent_blogs = serializers.SerializerMethodField()
    
    class Meta:
        model = Tag
        fields = [
            'id', 'name', 'usage_count', 'blog_count',
            'recent_blogs', 'created_at'
        ]
    
    def get_blog_count(self, obj):
        """获取标签关联的博客数量"""
        return BlogPostTag.objects.filter(tag=obj).count()
    
    def get_recent_blogs(self, obj):
        """获取最近使用该标签的博客（最多5个）"""
        blog_tags = BlogPostTag.objects.filter(tag=obj).select_related('blog_post', 'blog_post__author').order_by('-created_at')[:5]
        return [
            {
                'id': bt.blog_post.id,
                'title': bt.blog_post.title,
                'author': bt.blog_post.author.username,
                'created_at': bt.created_at.isoformat()
            }
            for bt in blog_tags
        ]


class AdminTagCreateSerializer(serializers.ModelSerializer):
    """管理员创建标签序列化器"""
    
    class Meta:
        model = Tag
        fields = ['name']
    
    def validate_name(self, value):
        """验证标签名称"""
        if not value.strip():
            raise serializers.ValidationError('标签名称不能为空')
        
        # 检查长度
        if len(value.strip()) > 50:
            raise serializers.ValidationError('标签名称长度不能超过50个字符')
        
        # 检查是否已存在
        if Tag.objects.filter(name=value.strip()).exists():
            raise serializers.ValidationError('该标签已存在')
        
        return value.strip()


class AdminTagUpdateSerializer(serializers.ModelSerializer):
    """管理员更新标签序列化器"""
    
    class Meta:
        model = Tag
        fields = ['name']
    
    def validate_name(self, value):
        """验证标签名称"""
        if not value.strip():
            raise serializers.ValidationError('标签名称不能为空')
        
        # 检查长度
        if len(value.strip()) > 50:
            raise serializers.ValidationError('标签名称长度不能超过50个字符')
        
        # 检查是否已存在（排除当前标签）
        tag_id = self.instance.id if self.instance else None
        if Tag.objects.filter(name=value.strip()).exclude(id=tag_id).exists():
            raise serializers.ValidationError('该标签已存在')
        
        return value.strip()


class AdminTagMergeSerializer(serializers.Serializer):
    """管理员标签合并序列化器"""
    
    target_tag_id = serializers.IntegerField(
        required=True,
        error_messages={
            'required': '目标标签ID不能为空',
            'invalid': '目标标签ID必须是整数'
        }
    )
    
    def validate_target_tag_id(self, value):
        """验证目标标签ID"""
        try:
            target_tag = Tag.objects.get(id=value)
        except Tag.DoesNotExist:
            raise serializers.ValidationError('目标标签不存在')
        
        # 检查是否是同一个标签
        source_tag_id = self.context.get('source_tag_id')
        if source_tag_id and value == source_tag_id:
            raise serializers.ValidationError('不能将标签合并到自己')
        
        return value


class FeedbackCreateSerializer(serializers.ModelSerializer):
    """创建反馈序列化器"""
    
    class Meta:
        model = Feedback
        fields = ['type', 'content', 'email']
    
    def validate_content(self, value):
        """验证反馈内容"""
        if not value.strip():
            raise serializers.ValidationError('反馈内容不能为空')
        if len(value.strip()) < 5:
            raise serializers.ValidationError('反馈内容太短，请详细描述您的问题')
        return value.strip()


class AdminFeedbackListSerializer(serializers.ModelSerializer):
    """管理员反馈列表序列化器"""
    
    user_nickname = serializers.CharField(source='user.nickname', read_only=True)
    user_username = serializers.CharField(source='user.username', read_only=True)
    
    class Meta:
        model = Feedback
        fields = [
            'id', 'type', 'content', 'user_nickname', 'user_username',
            'email', 'status', 'created_at'
        ]


class AdminFeedbackDetailSerializer(serializers.ModelSerializer):
    """管理员反馈详情序列化器"""
    
    user = UserPublicSerializer(read_only=True)
    handler_name = serializers.CharField(source='handler.username', read_only=True)
    
    class Meta:
        model = Feedback
        fields = [
            'id', 'type', 'content', 'user', 'email',
            'status', 'handler_name', 'handle_note',
            'handled_at', 'created_at', 'updated_at'
        ]


class AdminSystemConfigSerializer(serializers.ModelSerializer):
    """管理员系统配置序列化器"""
    
    class Meta:
        model = SystemConfig
        fields = ['key', 'value', 'description', 'updated_at']
        read_only_fields = ['updated_at']


class AdminSystemConfigUpdateSerializer(serializers.Serializer):
    """管理员系统配置更新序列化器"""
    
    configs = serializers.DictField(
        child=serializers.CharField(allow_blank=True),
        required=True,
        error_messages={
            'required': '配置数据不能为空',
            'invalid': '配置数据格式不正确'
        }
    )
    
    def validate_configs(self, value):
        """验证配置数据"""
        if not isinstance(value, dict):
            raise serializers.ValidationError('配置数据必须是字典格式')
        
        # 定义允许的配置键和验证规则
        allowed_configs = {
            'site_name': {'max_length': 100, 'required': True, 'description': '网站名称'},
            'site_description': {'max_length': 500, 'required': False, 'description': '网站描述'},
            'contact_email': {'max_length': 100, 'required': False, 'description': '联系邮箱'},
            'allow_registration': {'choices': ['true', 'false'], 'required': True, 'description': '是否允许用户注册'},
            'content_review_mode': {'choices': ['auto', 'manual'], 'required': True, 'description': '内容审核模式'},
            'max_upload_size': {'type': 'int', 'min_value': 1024, 'max_value': 50*1024*1024, 'required': True, 'description': '最大上传文件大小（字节）'},
            'allowed_file_types': {'max_length': 200, 'required': True, 'description': '允许的文件类型（逗号分隔）'},
            'password_min_length': {'type': 'int', 'min_value': 4, 'max_value': 32, 'required': False, 'description': '密码最小长度'},
            'password_max_length': {'type': 'int', 'min_value': 8, 'max_value': 128, 'required': False, 'description': '密码最大长度'},
            'password_require_letter': {'choices': ['true', 'false'], 'required': False, 'description': '密码是否需要字母'},
            'password_require_number': {'choices': ['true', 'false'], 'required': False, 'description': '密码是否需要数字'},
            'password_require_symbol': {'choices': ['true', 'false'], 'required': False, 'description': '密码是否需要符号'},
            'password_min_types': {'type': 'int', 'min_value': 1, 'max_value': 3, 'required': False, 'description': '密码最少需要包含的字符类型数量'},
        }
        
        validated_configs = {}
        
        for key, val in value.items():
            if key not in allowed_configs:
                raise serializers.ValidationError(f'不支持的配置项: {key}')
            
            config_rule = allowed_configs[key]
            
            # 检查必填项
            if config_rule.get('required', False) and not val:
                raise serializers.ValidationError(f'配置项 {key} 不能为空')
            
            # 检查长度限制
            if 'max_length' in config_rule and len(str(val)) > config_rule['max_length']:
                raise serializers.ValidationError(f'配置项 {key} 长度不能超过 {config_rule["max_length"]} 个字符')
            
            # 检查选择项
            if 'choices' in config_rule and val not in config_rule['choices']:
                raise serializers.ValidationError(f'配置项 {key} 的值必须是 {config_rule["choices"]} 中的一个')
            
            # 检查整数类型
            if config_rule.get('type') == 'int':
                try:
                    int_val = int(val)
                    if 'min_value' in config_rule and int_val < config_rule['min_value']:
                        raise serializers.ValidationError(f'配置项 {key} 的值不能小于 {config_rule["min_value"]}')
                    if 'max_value' in config_rule and int_val > config_rule['max_value']:
                        raise serializers.ValidationError(f'配置项 {key} 的值不能大于 {config_rule["max_value"]}')
                    validated_configs[key] = str(int_val)
                except ValueError:
                    raise serializers.ValidationError(f'配置项 {key} 必须是整数')
            else:
                validated_configs[key] = str(val)
        
        return validated_configs


class AdminAnnouncementListSerializer(serializers.ModelSerializer):
    """管理员公告列表序列化器"""
    
    creator_username = serializers.CharField(source='creator.username', read_only=True)
    
    class Meta:
        model = Announcement
        fields = [
            'id', 'title', 'type', 'status', 'creator_username',
            'start_time', 'end_time', 'created_at', 'updated_at'
        ]


class AdminAnnouncementDetailSerializer(serializers.ModelSerializer):
    """管理员公告详情序列化器"""
    
    creator_username = serializers.CharField(source='creator.username', read_only=True)
    
    class Meta:
        model = Announcement
        fields = [
            'id', 'title', 'content', 'type', 'status', 'creator_username',
            'start_time', 'end_time', 'created_at', 'updated_at'
        ]


class AdminAnnouncementCreateSerializer(serializers.ModelSerializer):
    """管理员创建公告序列化器"""
    
    class Meta:
        model = Announcement
        fields = ['title', 'content', 'type', 'start_time', 'end_time']
    
    def validate_title(self, value):
        """验证标题"""
        if not value.strip():
            raise serializers.ValidationError('标题不能为空')
        
        if len(value.strip()) > 200:
            raise serializers.ValidationError('标题长度不能超过200个字符')
        
        return value.strip()
    
    def validate_content(self, value):
        """验证内容"""
        if not value.strip():
            raise serializers.ValidationError('内容不能为空')
        
        return value.strip()
    
    def validate(self, attrs):
        """验证时间范围"""
        start_time = attrs.get('start_time')
        end_time = attrs.get('end_time')
        
        if start_time and end_time:
            if start_time >= end_time:
                raise serializers.ValidationError('开始时间必须早于结束时间')
        
        return attrs


class AdminAnnouncementUpdateSerializer(serializers.ModelSerializer):
    """管理员更新公告序列化器"""
    
    class Meta:
        model = Announcement
        fields = ['title', 'content', 'type', 'start_time', 'end_time']
    
    def validate_title(self, value):
        """验证标题"""
        if not value.strip():
            raise serializers.ValidationError('标题不能为空')
        
        if len(value.strip()) > 200:
            raise serializers.ValidationError('标题长度不能超过200个字符')
        
        return value.strip()
    
    def validate_content(self, value):
        """验证内容"""
        if not value.strip():
            raise serializers.ValidationError('内容不能为空')
        
        return value.strip()
    
    def validate(self, attrs):
        """验证时间范围"""
        start_time = attrs.get('start_time')
        end_time = attrs.get('end_time')
        
        if start_time and end_time:
            if start_time >= end_time:
                raise serializers.ValidationError('开始时间必须早于结束时间')
        
        return attrs


class PublicAnnouncementSerializer(serializers.ModelSerializer):
    """公开公告序列化器（用于前端显示）"""
    
    class Meta:
        model = Announcement
        fields = ['id', 'title', 'content', 'type', 'start_time', 'end_time', 'created_at']



class ReportCreateSerializer(serializers.ModelSerializer):
    """用户提交举报序列化器"""
    
    class Meta:
        model = Report
        fields = ['content_type', 'content_id', 'reason', 'description']
    
    def validate_content_id(self, value):
        """验证content_id"""
        if not value or value <= 0:
            raise serializers.ValidationError('内容ID无效')
        return value
    
    def validate(self, data):
        """验证数据"""
        user = self.context['request'].user
        content_type = data['content_type']
        content_id = data['content_id']
        
        # 检查内容是否存在并获取作者
        content_author = None
        try:
            if content_type == 'blog':
                from apps.blogs.models import BlogPost
                blog = BlogPost.objects.get(id=content_id)
                content_author = blog.author
            elif content_type == 'comment':
                from apps.comments.models import Comment
                comment = Comment.objects.get(id=content_id)
                content_author = comment.author
            elif content_type == 'user':
                from apps.users.models import User
                content_author = User.objects.get(id=content_id)
            elif content_type == 'column':
                from apps.columns.models import Column
                column = Column.objects.get(id=content_id)
                content_author = column.author
            elif content_type == 'dynamic':
                from apps.dynamics.models import Dynamic
                dynamic = Dynamic.objects.get(id=content_id)
                content_author = dynamic.author
        except Exception:
            raise serializers.ValidationError('被举报的内容不存在')
        
        # 检查是否举报自己的内容
        if content_author and content_author.id == user.id:
            raise serializers.ValidationError('不能举报自己的内容')
        
        # 检查是否已经举报过
        existing_report = Report.objects.filter(
            reporter=user,
            content_type=content_type,
            content_id=content_id
        ).first()
        
        if existing_report:
            raise serializers.ValidationError('您已经举报过该内容')
        
        return data
    
    def create(self, validated_data):
        """创建举报"""
        request = self.context['request']
        
        # 获取内容作者
        content_author = None
        content_type = validated_data['content_type']
        content_id = validated_data['content_id']
        
        try:
            if content_type == 'blog':
                from apps.blogs.models import BlogPost
                blog = BlogPost.objects.get(id=content_id)
                content_author = blog.author
            elif content_type == 'comment':
                from apps.comments.models import Comment
                comment = Comment.objects.get(id=content_id)
                content_author = comment.author
            elif content_type == 'user':
                from apps.users.models import User
                content_author = User.objects.get(id=content_id)
            elif content_type == 'column':
                from apps.columns.models import Column
                column = Column.objects.get(id=content_id)
                content_author = column.author
            elif content_type == 'dynamic':
                from apps.dynamics.models import Dynamic
                dynamic = Dynamic.objects.get(id=content_id)
                content_author = dynamic.author
        except Exception:
            pass
        
        # 获取客户端IP
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        
        # 创建举报
        report = Report.objects.create(
            reporter=request.user,
            reporter_ip=ip,
            content_author=content_author,
            **validated_data
        )
        
        return report


class AdminReportListSerializer(serializers.ModelSerializer):
    """管理员举报列表序列化器"""
    
    reporter = UserPublicSerializer(read_only=True)
    content_author = UserPublicSerializer(read_only=True)
    content_title = serializers.SerializerMethodField()
    content_type_display = serializers.CharField(source='get_content_type_display', read_only=True)
    reason_display = serializers.CharField(source='get_reason_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    
    class Meta:
        model = Report
        fields = [
            'id', 'reporter', 'content_type', 'content_id', 'content_title',
            'content_type_display', 'content_author', 'reason', 'reason_display', 'description',
            'status', 'status_display', 'created_at'
        ]
    
    def get_content_title(self, obj):
        """优先使用视图层批量预取的标题映射，避免 N+1 查询"""
        content_title_map = self.context.get('content_title_map') or {}
        key = (obj.content_type, obj.content_id)
        if key in content_title_map:
            return content_title_map[key]
        return obj.get_content_title()


class AdminReportDetailSerializer(serializers.ModelSerializer):
    """管理员举报详情序列化器"""
    
    reporter = UserPublicSerializer(read_only=True)
    content_author = UserPublicSerializer(read_only=True)
    handler = UserPublicSerializer(read_only=True)
    content_title = serializers.SerializerMethodField()
    content_type_display = serializers.CharField(source='get_content_type_display', read_only=True)
    reason_display = serializers.CharField(source='get_reason_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    handle_result_display = serializers.CharField(source='get_handle_result_display', read_only=True)
    
    class Meta:
        model = Report
        fields = [
            'id', 'reporter', 'reporter_ip', 'content_type', 'content_id',
            'content_title', 'content_type_display', 'content_author', 'reason', 'reason_display',
            'description', 'status', 'status_display', 'handler', 'handled_at',
            'handle_result', 'handle_result_display', 'handle_note',
            'created_at', 'updated_at'
        ]
    
    def get_content_title(self, obj):
        """获取内容标题"""
        return obj.get_content_title()


class ReportHandleSerializer(serializers.Serializer):
    """处理举报序列化器"""
    
    handle_result = serializers.CharField(required=True)
    handle_note = serializers.CharField(
        required=False,
        allow_blank=True
    )

    def validate_handle_result(self, value):
        # 兼容历史客户端传入的旧枚举值
        alias_map = {
            'approved': 'delete',
            'deleted': 'delete',
            'rejected': 'reject',
            'ignored': 'reject',
            'ignore': 'reject',
        }
        normalized = alias_map.get(str(value).strip(), str(value).strip())
        valid_values = {choice for choice, _ in Report.RESULT_CHOICES}
        if normalized not in valid_values:
            raise serializers.ValidationError('无效的处理结果')
        return normalized


class SensitiveWordCategorySerializer(serializers.ModelSerializer):
    """敏感词分类序列化器"""
    
    word_count = serializers.SerializerMethodField()
    type_display = serializers.CharField(source='get_type_display', read_only=True)
    
    class Meta:
        model = SensitiveWordCategory
        fields = [
            'id', 'name', 'code', 'type', 'type_display', 'description',
            'priority', 'is_active', 'word_count', 'created_at', 'updated_at'
        ]
    
    def get_word_count(self, obj):
        return obj.words.filter(status='active').count()


class SensitiveWordCategoryCreateSerializer(serializers.ModelSerializer):
    """创建敏感词分类序列化器"""
    
    class Meta:
        model = SensitiveWordCategory
        fields = ['name', 'code', 'type', 'description', 'priority', 'is_active']
    
    def validate_name(self, value):
        if not value.strip():
            raise serializers.ValidationError('分类名称不能为空')
        return value.strip()
    
    def validate_code(self, value):
        if not value.strip():
            raise serializers.ValidationError('分类代码不能为空')
        if not value.replace('_', '').isalnum():
            raise serializers.ValidationError('分类代码只能包含字母、数字和下划线')
        return value.strip().lower()


class SensitiveWordSerializer(serializers.ModelSerializer):
    """敏感词序列化器"""
    
    category_name = serializers.CharField(source='category.name', read_only=True)
    level_display = serializers.CharField(source='get_level_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    action_display = serializers.CharField(source='get_action_display', read_only=True)
    created_by_name = serializers.CharField(source='created_by.username', read_only=True)
    
    class Meta:
        model = SensitiveWord
        fields = [
            'id', 'word', 'category', 'category_name', 'level', 'level_display',
            'status', 'status_display', 'action', 'action_display', 'replace_word',
            'description', 'source', 'hit_count', 'last_hit_at',
            'created_by', 'created_by_name', 'created_at', 'updated_at'
        ]


class SensitiveWordCreateSerializer(serializers.ModelSerializer):
    """创建敏感词序列化器"""
    
    class Meta:
        model = SensitiveWord
        fields = [
            'word', 'category', 'level', 'status', 'action',
            'replace_word', 'description', 'source'
        ]
    
    def validate_word(self, value):
        if not value.strip():
            raise serializers.ValidationError('敏感词不能为空')
        if len(value.strip()) > 100:
            raise serializers.ValidationError('敏感词长度不能超过100个字符')
        return value.strip()
    
    def validate(self, attrs):
        action = attrs.get('action', 'replace')
        replace_word = attrs.get('replace_word')
        
        if action == 'replace' and not replace_word:
            attrs['replace_word'] = '*' * len(attrs.get('word', ''))
        
        return attrs


class SensitiveWordUpdateSerializer(serializers.ModelSerializer):
    """更新敏感词序列化器"""
    
    class Meta:
        model = SensitiveWord
        fields = [
            'category', 'level', 'status', 'action',
            'replace_word', 'description', 'source'
        ]


class SensitiveWordBatchImportSerializer(serializers.Serializer):
    """批量导入敏感词序列化器"""
    
    words = serializers.ListField(
        child=serializers.CharField(max_length=100),
        required=True,
        min_length=1
    )
    category_id = serializers.IntegerField(required=False, allow_null=True)
    level = serializers.ChoiceField(
        choices=['low', 'medium', 'high', 'critical'],
        default='medium'
    )
    action = serializers.ChoiceField(
        choices=['block', 'replace', 'review', 'warn'],
        default='replace'
    )
    source = serializers.CharField(max_length=100, required=False, allow_blank=True)
    
    def validate_words(self, value):
        if not value:
            raise serializers.ValidationError('敏感词列表不能为空')
        
        cleaned_words = []
        for word in value:
            word = word.strip()
            if word and len(word) <= 100:
                cleaned_words.append(word)
        
        if not cleaned_words:
            raise serializers.ValidationError('没有有效的敏感词')
        
        return cleaned_words
    
    def validate_category_id(self, value):
        if value is None:
            return None
        
        try:
            SensitiveWordCategory.objects.get(id=value)
        except SensitiveWordCategory.DoesNotExist:
            raise serializers.ValidationError('分类不存在')
        
        return value


class SensitiveWordWhitelistSerializer(serializers.ModelSerializer):
    """敏感词白名单序列化器"""
    
    created_by_name = serializers.CharField(source='created_by.username', read_only=True)
    
    class Meta:
        model = SensitiveWordWhitelist
        fields = ['id', 'word', 'description', 'created_by', 'created_by_name', 'created_at']


class SensitiveWordWhitelistCreateSerializer(serializers.ModelSerializer):
    """创建敏感词白名单序列化器"""
    
    class Meta:
        model = SensitiveWordWhitelist
        fields = ['word', 'description']
    
    def validate_word(self, value):
        if not value.strip():
            raise serializers.ValidationError('白名单词汇不能为空')
        return value.strip()


class SensitiveWordTestSerializer(serializers.Serializer):
    """敏感词测试序列化器"""
    
    text = serializers.CharField(
        max_length=5000,
        required=True,
        error_messages={
            'required': '测试文本不能为空',
            'max_length': '测试文本长度不能超过5000个字符'
        }
    )


class TextModerationLogSerializer(serializers.ModelSerializer):
    """文本审查日志序列化器"""
    
    user_name = serializers.CharField(source='user.username', read_only=True)
    moderator_name = serializers.CharField(source='moderator.username', read_only=True, allow_null=True)
    result_display = serializers.CharField(source='get_result_display', read_only=True)
    
    class Meta:
        model = TextModerationLog
        fields = [
            'id', 'content_type', 'content_id', 'content_preview',
            'user', 'user_name', 'moderator', 'moderator_name',
            'ip_address', 'result', 'result_display',
            'risk_level', 'safety_score', 'detected_words', 'violations',
            'reason', 'created_at'
        ]


class BackupSerializer(serializers.ModelSerializer):
    """备份列表序列化器"""
    
    created_by_username = serializers.CharField(source='created_by.username', read_only=True, allow_null=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    backup_type_display = serializers.CharField(source='get_backup_type_display', read_only=True)
    file_size_display = serializers.SerializerMethodField()
    
    class Meta:
        model = Backup
        fields = [
            'id', 'file_name', 'file_size', 'file_size_display',
            'backup_type', 'backup_type_display', 'status', 'status_display',
            'description', 'checksum', 'created_by', 'created_by_username',
            'created_at', 'completed_at'
        ]
        read_only_fields = ['created_at', 'completed_at']
    
    def get_file_size_display(self, obj):
        """获取格式化的文件大小"""
        if not obj.file_size:
            return '-'
        size = obj.file_size
        for unit in ['B', 'KB', 'MB', 'GB', 'TB']:
            if size < 1024.0:
                return f'{size:.2f} {unit}'
            size /= 1024.0
        return f'{size:.2f} PB'


class BackupDetailSerializer(BackupSerializer):
    """备份详情序列化器"""
    
    error_message = serializers.CharField(read_only=True)
    
    class Meta(BackupSerializer.Meta):
        fields = BackupSerializer.Meta.fields + ['error_message', 'file_path']


class BackupCreateSerializer(serializers.Serializer):
    """创建备份序列化器"""
    
    backup_type = serializers.ChoiceField(
        choices=['full', 'database', 'media'],
        default='full',
        help_text='备份类型：full=完整备份, database=仅数据库, media=仅媒体文件'
    )
    description = serializers.CharField(
        max_length=500,
        required=False,
        allow_blank=True,
        help_text='备份描述'
    )


class BackupStatsSerializer(serializers.Serializer):
    """备份统计序列化器"""
    
    total_backups = serializers.IntegerField()
    total_size = serializers.IntegerField()
    total_size_display = serializers.SerializerMethodField()
    last_backup_time = serializers.DateTimeField(allow_null=True)
    last_backup_id = serializers.IntegerField(allow_null=True)
    
    def get_total_size_display(self, obj):
        """获取格式化的总大小"""
        size = obj.get('total_size', 0)
        for unit in ['B', 'KB', 'MB', 'GB', 'TB']:
            if size < 1024.0:
                return f'{size:.2f} {unit}'
            size /= 1024.0
        return f'{size:.2f} PB'


class ContentReplacementLogSerializer(serializers.ModelSerializer):
    """内容替换日志序列化器"""

    user_name = serializers.CharField(source='user.username', read_only=True, allow_null=True)
    status_display = serializers.SerializerMethodField()

    class Meta:
        model = ContentReplacementLog
        fields = [
            'id', 'content_type', 'content_id', 'original_content',
            'replaced_content', 'replaced_words', 'risk_level',
            'user', 'user_name', 'ip_address', 'created_at', 'status_display'
        ]
        read_only_fields = ['created_at']

    def get_status_display(self, obj):
        """获取状态显示文本"""
        # 可以根据风险等级返回不同的状态
        risk_level = obj.risk_level or 'LOW'
        risk_map = {
            'LOW': '低风险替换',
            'MEDIUM': '中风险替换',
            'HIGH': '高风险替换',
            'CRITICAL': '严重风险替换'
        }
        return risk_map.get(risk_level, '未知风险')


class SensitiveWordAppealListSerializer(serializers.ModelSerializer):
    """敏感词申诉列表序列化器"""

    user_name = serializers.CharField(source='user.username', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    reviewed_by_name = serializers.CharField(source='reviewed_by.username', read_only=True, allow_null=True)
    content_type = serializers.CharField(source='replacement_log.content_type', read_only=True)
    content_id = serializers.IntegerField(source='replacement_log.content_id', read_only=True)

    class Meta:
        model = SensitiveWordAppeal
        fields = [
            'id', 'user', 'user_name', 'original_word', 'suggested_word',
            'appeal_reason', 'status', 'status_display', 'reviewed_by',
            'reviewed_by_name', 'review_note', 'reviewed_at', 'created_at',
            'updated_at', 'content_type', 'content_id'
        ]
        read_only_fields = ['created_at', 'updated_at']


class SensitiveWordAppealDetailSerializer(SensitiveWordAppealListSerializer):
    """敏感词申诉详情序列化器"""

    replacement_log = ContentReplacementLogSerializer(read_only=True)

    class Meta(SensitiveWordAppealListSerializer.Meta):
        fields = SensitiveWordAppealListSerializer.Meta.fields + [
            'replacement_log', 'appeal_reason', 'review_note'
        ]


class SensitiveWordAppealCreateSerializer(serializers.ModelSerializer):
    """敏感词申诉创建序列化器"""

    class Meta:
        model = SensitiveWordAppeal
        fields = [
            'replacement_log', 'appeal_reason', 'original_word', 'suggested_word'
        ]
        extra_kwargs = {
            'suggested_word': {'required': False, 'allow_blank': True}
        }

    def validate(self, data):
        """验证申诉数据"""
        replacement_log = data.get('replacement_log')
        user = self.context['request'].user

        # 检查用户是否有权申诉此日志
        if replacement_log.user != user:
            raise serializers.ValidationError("您只能申诉自己的内容替换记录")

        # 检查是否已经存在未处理的申诉
        existing_appeal = SensitiveWordAppeal.objects.filter(
            replacement_log=replacement_log,
            status__in=['pending', 'reviewing']
        ).exists()

        if existing_appeal:
            raise serializers.ValidationError("该替换记录已有未处理的申诉")

        return data


class SensitiveWordAppealReviewSerializer(serializers.ModelSerializer):
    """敏感词申诉审核序列化器"""

    class Meta:
        model = SensitiveWordAppeal
        fields = ['status', 'review_note']

    def validate(self, data):
        """验证审核数据"""
        status = data.get('status')
        review_note = data.get('review_note', '')

        if status in ['approved', 'rejected'] and not review_note.strip():
            raise serializers.ValidationError("审核通过或驳回时必须填写审核意见")

        return data
