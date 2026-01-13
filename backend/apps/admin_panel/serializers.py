"""
后台管理序列化器
"""
from rest_framework import serializers
from apps.users.models import User
from apps.users.serializers import UserPublicSerializer
from apps.blogs.models import BlogPost
from apps.qa.models import Question, Answer
from apps.comments.models import Comment
from apps.columns.models import Column
from apps.common.models import Tag, BlogPostTag, QuestionTag
from .models import SystemConfig, Announcement, Report


class AdminUserListSerializer(serializers.ModelSerializer):
    """管理员用户列表序列化器"""
    
    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'nickname', 'role', 'status',
            'created_at', 'updated_at'
        ]


class AdminUserDetailSerializer(serializers.ModelSerializer):
    """管理员用户详情序列化器"""
    
    # 统计信息
    post_count = serializers.SerializerMethodField()
    question_count = serializers.SerializerMethodField()
    answer_count = serializers.SerializerMethodField()
    comment_count = serializers.SerializerMethodField()
    follower_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'nickname', 'bio', 'avatar_url',
            'role', 'status', 'created_at', 'updated_at',
            'post_count', 'question_count', 'answer_count', 'comment_count',
            'follower_count', 'following_count'
        ]
    
    def get_post_count(self, obj):
        """获取用户发布的博客数量"""
        return BlogPost.objects.filter(author=obj, status__in=['published', 'draft']).count()
    
    def get_question_count(self, obj):
        """获取用户提出的问题数量"""
        return Question.objects.filter(author=obj, status='active').count()
    
    def get_answer_count(self, obj):
        """获取用户回答的问题数量"""
        return Answer.objects.filter(author=obj, status='active').count()
    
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


class AdminQuestionListSerializer(serializers.ModelSerializer):
    """管理员问题列表序列化器"""
    
    author_username = serializers.CharField(source='author.username', read_only=True)
    
    class Meta:
        model = Question
        fields = [
            'id', 'title', 'author_username', 'answer_count', 'view_count',
            'collection_count', 'has_accepted_answer', 'status',
            'created_at', 'updated_at'
        ]


class AdminCommentListSerializer(serializers.ModelSerializer):
    """管理员评论列表序列化器"""
    
    author_username = serializers.CharField(source='author.username', read_only=True)
    content_preview = serializers.SerializerMethodField()
    
    class Meta:
        model = Comment
        fields = [
            'id', 'author_username', 'content_type', 'content_id',
            'content_preview', 'status', 'created_at', 'updated_at'
        ]
    
    def get_content_preview(self, obj):
        """获取评论内容预览（前50个字符）"""
        if len(obj.content) > 50:
            return obj.content[:50] + '...'
        return obj.content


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
    question_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Tag
        fields = [
            'id', 'name', 'usage_count', 'blog_count', 'question_count',
            'created_at'
        ]
    
    def get_blog_count(self, obj):
        """获取标签关联的博客数量"""
        return BlogPostTag.objects.filter(tag=obj).count()
    
    def get_question_count(self, obj):
        """获取标签关联的问题数量"""
        return QuestionTag.objects.filter(tag=obj).count()


class AdminTagDetailSerializer(serializers.ModelSerializer):
    """管理员标签详情序列化器"""
    
    blog_count = serializers.SerializerMethodField()
    question_count = serializers.SerializerMethodField()
    recent_blogs = serializers.SerializerMethodField()
    recent_questions = serializers.SerializerMethodField()
    
    class Meta:
        model = Tag
        fields = [
            'id', 'name', 'usage_count', 'blog_count', 'question_count',
            'recent_blogs', 'recent_questions', 'created_at'
        ]
    
    def get_blog_count(self, obj):
        """获取标签关联的博客数量"""
        return BlogPostTag.objects.filter(tag=obj).count()
    
    def get_question_count(self, obj):
        """获取标签关联的问题数量"""
        return QuestionTag.objects.filter(tag=obj).count()
    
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
    
    def get_recent_questions(self, obj):
        """获取最近使用该标签的问题（最多5个）"""
        question_tags = QuestionTag.objects.filter(tag=obj).select_related('question', 'question__author').order_by('-created_at')[:5]
        return [
            {
                'id': qt.question.id,
                'title': qt.question.title,
                'author': qt.question.author.username,
                'created_at': qt.created_at.isoformat()
            }
            for qt in question_tags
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
            elif content_type == 'question':
                from apps.qa.models import Question
                question = Question.objects.get(id=content_id)
                content_author = question.author
            elif content_type == 'answer':
                from apps.qa.models import Answer
                answer = Answer.objects.get(id=content_id)
                content_author = answer.author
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
            elif content_type == 'question':
                from apps.qa.models import Question
                question = Question.objects.get(id=content_id)
                content_author = question.author
            elif content_type == 'answer':
                from apps.qa.models import Answer
                answer = Answer.objects.get(id=content_id)
                content_author = answer.author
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
    reason_display = serializers.CharField(source='get_reason_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    
    class Meta:
        model = Report
        fields = [
            'id', 'reporter', 'content_type', 'content_id', 'content_title',
            'content_author', 'reason', 'reason_display', 'description',
            'status', 'status_display', 'created_at'
        ]
    
    def get_content_title(self, obj):
        """获取内容标题"""
        return obj.get_content_title()


class AdminReportDetailSerializer(serializers.ModelSerializer):
    """管理员举报详情序列化器"""
    
    reporter = UserPublicSerializer(read_only=True)
    content_author = UserPublicSerializer(read_only=True)
    handler = UserPublicSerializer(read_only=True)
    content_title = serializers.SerializerMethodField()
    reason_display = serializers.CharField(source='get_reason_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    handle_result_display = serializers.CharField(source='get_handle_result_display', read_only=True)
    
    class Meta:
        model = Report
        fields = [
            'id', 'reporter', 'reporter_ip', 'content_type', 'content_id',
            'content_title', 'content_author', 'reason', 'reason_display',
            'description', 'status', 'status_display', 'handler', 'handled_at',
            'handle_result', 'handle_result_display', 'handle_note',
            'created_at', 'updated_at'
        ]
    
    def get_content_title(self, obj):
        """获取内容标题"""
        return obj.get_content_title()


class ReportHandleSerializer(serializers.Serializer):
    """处理举报序列化器"""
    
    handle_result = serializers.ChoiceField(
        choices=Report.RESULT_CHOICES,
        required=True
    )
    handle_note = serializers.CharField(
        required=False,
        allow_blank=True
    )
