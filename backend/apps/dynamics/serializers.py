from rest_framework import serializers
from .models import Dynamic, DynamicComment, DynamicLike
from apps.users.serializers import UserBasicSerializer


class DynamicCommentSerializer(serializers.ModelSerializer):
    """动态评论序列化器"""
    user = UserBasicSerializer(read_only=True)
    
    class Meta:
        model = DynamicComment
        fields = ['id', 'user', 'content', 'parent', 'created_at']
        read_only_fields = ['id', 'user', 'created_at']


class DynamicSerializer(serializers.ModelSerializer):
    """动态序列化器"""
    user = serializers.SerializerMethodField()
    comments = DynamicCommentSerializer(many=True, read_only=True)
    is_liked = serializers.SerializerMethodField()
    content_object_data = serializers.SerializerMethodField()
    
    class Meta:
        model = Dynamic
        fields = [
            'id', 'user', 'type', 'content', 'images', 
            'like_count', 'comment_count', 'visibility',
            'is_liked', 'comments', 'content_object_data',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'user', 'like_count', 'comment_count', 'created_at', 'updated_at']
    
    def get_user(self, obj):
        """获取用户信息，包含关注状态"""
        user_data = UserBasicSerializer(obj.user).data
        
        # 添加关注状态
        request = self.context.get('request')
        # 安全地检查用户认证状态
        is_authenticated = (
            request and 
            hasattr(request, 'user') and 
            request.user and 
            request.user.is_authenticated
        )
        
        if is_authenticated:
            from apps.interactions.models import Follow
            user_data['is_following'] = Follow.objects.filter(
                follower=request.user,
                following=obj.user
            ).exists()
        else:
            user_data['is_following'] = False
        
        return user_data
    
    def get_is_liked(self, obj):
        """检查当前用户是否点赞"""
        request = self.context.get('request')
        # 安全地检查用户认证状态
        is_authenticated = (
            request and 
            hasattr(request, 'user') and 
            request.user and 
            request.user.is_authenticated
        )
        
        if is_authenticated:
            return DynamicLike.objects.filter(dynamic=obj, user=request.user).exists()
        return False
    
    def get_content_object_data(self, obj):
        """获取关联对象的数据"""
        if not obj.content_object:
            return None
        
        # 根据类型返回不同的序列化数据
        if obj.type == 'blog':
            from apps.blogs.models import BlogPost
            from apps.blogs.serializers import BlogPostListSerializer
            if isinstance(obj.content_object, BlogPost):
                return BlogPostListSerializer(obj.content_object).data
        elif obj.type == 'question':
            from apps.qa.models import Question
            from apps.qa.serializers import QuestionListSerializer
            if isinstance(obj.content_object, Question):
                return QuestionListSerializer(obj.content_object).data
        elif obj.type == 'answer':
            from apps.qa.models import Answer
            from apps.qa.serializers import AnswerSerializer
            if isinstance(obj.content_object, Answer):
                # 返回回答信息，包含问题标题
                answer_data = AnswerSerializer(obj.content_object).data
                answer_data['question_title'] = obj.content_object.question.title
                return answer_data
        elif obj.type == 'follow':
            from apps.users.models import User
            if isinstance(obj.content_object, User):
                return UserBasicSerializer(obj.content_object).data
        
        return None


class StatusDynamicSerializer(serializers.Serializer):
    """状态动态创建序列化器"""
    content = serializers.CharField(required=True, max_length=500)
    images = serializers.ListField(
        child=serializers.CharField(max_length=500),  # 改为 CharField，支持相对路径
        required=False,
        max_length=9,
        allow_empty=True
    )
    visibility = serializers.ChoiceField(
        choices=['public', 'followers', 'private'],
        default='public'
    )
    
    def validate_images(self, value):
        """验证图片路径"""
        if not value:
            return value
        
        # 验证每个图片路径
        for img_path in value:
            if not img_path:
                continue
            
            # 检查是否是有效的路径格式
            # 支持相对路径（/media/...）和完整URL（http://...）
            if not (img_path.startswith('/') or img_path.startswith('http://') or img_path.startswith('https://')):
                raise serializers.ValidationError(f'无效的图片路径: {img_path}')
        
        return value
    
    def create(self, validated_data):
        return Dynamic.objects.create(**validated_data)
