from rest_framework import serializers
from .models import Collection, Follow, ColumnSubscription, Like
from apps.blogs.models import BlogPost
from apps.qa.models import Question, Answer
from apps.comments.models import Comment
from apps.dynamics.models import Dynamic


class CollectionSerializer(serializers.ModelSerializer):
    """收藏序列化器"""
    
    class Meta:
        model = Collection
        fields = ['id', 'content_type', 'content_id', 'created_at']
        read_only_fields = ['id', 'created_at']
    
    def validate(self, attrs):
        """验证收藏内容是否存在"""
        content_type = attrs.get('content_type')
        content_id = attrs.get('content_id')
        
        # 验证内容类型
        if content_type not in ['blog', 'question']:
            raise serializers.ValidationError({'content_type': '不支持的内容类型'})
        
        # 验证内容是否存在
        if content_type == 'blog':
            if not BlogPost.objects.filter(id=content_id, status='published').exists():
                raise serializers.ValidationError({'content_id': '博客文章不存在或未发布'})
        elif content_type == 'question':
            if not Question.objects.filter(id=content_id, status='active').exists():
                raise serializers.ValidationError({'content_id': '问题不存在'})
        
        return attrs
    
    def validate_duplicate(self, user, content_type, content_id):
        """检查是否已收藏"""
        if Collection.objects.filter(
            user=user,
            content_type=content_type,
            content_id=content_id
        ).exists():
            raise serializers.ValidationError('已经收藏过该内容')


class CollectionDetailSerializer(serializers.ModelSerializer):
    """收藏详情序列化器（包含内容信息）"""
    content = serializers.SerializerMethodField()
    
    class Meta:
        model = Collection
        fields = ['id', 'content_type', 'content_id', 'content', 'created_at']
    
    def get_content(self, obj):
        """获取收藏的内容详情"""
        if obj.content_type == 'blog':
            try:
                blog = BlogPost.objects.get(id=obj.content_id)
                return {
                    'id': blog.id,
                    'title': blog.title,
                    'summary': blog.summary,
                    'cover_image': blog.cover_image,
                    'author': {
                        'id': blog.author.id,
                        'username': blog.author.username,
                        'avatar_url': blog.author.avatar_url,
                    },
                    'view_count': blog.view_count,
                    'published_at': blog.published_at,
                }
            except BlogPost.DoesNotExist:
                return None
        elif obj.content_type == 'question':
            try:
                question = Question.objects.get(id=obj.content_id)
                return {
                    'id': question.id,
                    'title': question.title,
                    'author': {
                        'id': question.author.id,
                        'username': question.author.username,
                        'avatar_url': question.author.avatar_url,
                    },
                    'answer_count': question.answer_count,
                    'has_accepted_answer': question.has_accepted_answer,
                    'created_at': question.created_at,
                }
            except Question.DoesNotExist:
                return None
        return None


class FollowSerializer(serializers.ModelSerializer):
    """关注序列化器"""
    following_id = serializers.IntegerField(write_only=True)
    following = serializers.SerializerMethodField(read_only=True)
    
    class Meta:
        model = Follow
        fields = ['id', 'following_id', 'following', 'created_at']
        read_only_fields = ['id', 'created_at']
    
    def get_following(self, obj):
        """获取被关注用户信息"""
        return {
            'id': obj.following.id,
            'username': obj.following.username,
            'nickname': obj.following.nickname,
            'avatar_url': obj.following.avatar_url,
        }
    
    def validate_following_id(self, value):
        """验证被关注用户是否存在"""
        from apps.users.models import User
        
        if not User.objects.filter(id=value, status='active').exists():
            raise serializers.ValidationError('用户不存在或已被禁用')
        
        return value
    
    def validate(self, attrs):
        """验证关注关系"""
        following_id = attrs.get('following_id')
        request = self.context.get('request')
        
        if not request or not request.user:
            raise serializers.ValidationError('用户未认证')
        
        # 不能关注自己
        if following_id == request.user.id:
            raise serializers.ValidationError('不能关注自己')
        
        # 检查是否已关注
        if Follow.objects.filter(
            follower=request.user,
            following_id=following_id
        ).exists():
            raise serializers.ValidationError('已经关注过该用户')
        
        return attrs


class ColumnSubscriptionSerializer(serializers.ModelSerializer):
    """专栏订阅序列化器"""
    
    class Meta:
        model = ColumnSubscription
        fields = ['id', 'column', 'created_at']
        read_only_fields = ['id', 'created_at']



class LikeSerializer(serializers.ModelSerializer):
    """点赞序列化器"""
    
    class Meta:
        model = Like
        fields = ['id', 'content_type', 'content_id', 'created_at']
        read_only_fields = ['id', 'created_at']
    
    def validate(self, attrs):
        """验证点赞内容是否存在"""
        content_type = attrs.get('content_type')
        content_id = attrs.get('content_id')
        
        # 验证内容类型
        if content_type not in ['blog', 'question', 'answer', 'comment', 'dynamic']:
            raise serializers.ValidationError({'content_type': '不支持的内容类型'})
        
        # 验证内容是否存在
        if content_type == 'blog':
            if not BlogPost.objects.filter(id=content_id, status='published').exists():
                raise serializers.ValidationError({'content_id': '博客文章不存在或未发布'})
        elif content_type == 'question':
            if not Question.objects.filter(id=content_id, status='active').exists():
                raise serializers.ValidationError({'content_id': '问题不存在'})
        elif content_type == 'answer':
            if not Answer.objects.filter(id=content_id, status='active').exists():
                raise serializers.ValidationError({'content_id': '回答不存在'})
        elif content_type == 'comment':
            if not Comment.objects.filter(id=content_id, status='active').exists():
                raise serializers.ValidationError({'content_id': '评论不存在'})
        elif content_type == 'dynamic':
            if not Dynamic.objects.filter(id=content_id).exists():
                raise serializers.ValidationError({'content_id': '动态不存在'})
        
        return attrs
    
    def validate_duplicate(self, user, content_type, content_id):
        """检查是否已点赞"""
        if Like.objects.filter(
            user=user,
            content_type=content_type,
            content_id=content_id
        ).exists():
            raise serializers.ValidationError('已经点赞过该内容')
