"""
评论相关序列化器
"""

from rest_framework import serializers
from .models import Comment
from apps.users.serializers import UserPublicSerializer
from apps.blogs.models import BlogPost


class CommentCreateSerializer(serializers.Serializer):
    """创建评论序列化器"""
    
    content_type = serializers.ChoiceField(
        choices=['blog'],
        required=True,
        error_messages={
            'required': '内容类型不能为空',
            'invalid_choice': '内容类型必须是blog'
        }
    )
    content_id = serializers.IntegerField(
        required=True,
        min_value=1,
        error_messages={
            'required': '内容ID不能为空',
            'min_value': '内容ID必须大于0'
        }
    )
    parent_id = serializers.IntegerField(
        required=False,
        allow_null=True,
        min_value=1,
        error_messages={
            'min_value': '父评论ID必须大于0'
        }
    )
    reply_to_id = serializers.IntegerField(
        required=False,
        allow_null=True,
        min_value=1,
        error_messages={
            'min_value': '回复目标ID必须大于0'
        }
    )
    content = serializers.CharField(
        required=True,
        max_length=1000,
        error_messages={
            'required': '评论内容不能为空',
            'max_length': '评论内容不能超过1000个字符'
        }
    )
    
    def validate_content(self, value):
        """验证评论内容"""
        # 清理空白字符
        value = value.strip()
        
        if not value:
            raise serializers.ValidationError('评论内容不能为空')
        
        # 检查是否包含空字符
        if '\x00' in value:
            raise serializers.ValidationError('评论内容不能包含空字符')
        
        return value
    
    def validate(self, attrs):
        """验证内容是否存在"""
        content_type = attrs['content_type']
        content_id = attrs['content_id']
        
        # 验证目标内容是否存在（只支持blog）
        if content_type == 'blog':
            if not BlogPost.objects.filter(id=content_id, status='published').exists():
                raise serializers.ValidationError({'content_id': '博客文章不存在或未发布'})
        
        # 验证父评论是否存在（如果提供了parent_id）
        parent_id = attrs.get('parent_id')
        if parent_id:
            try:
                parent_comment = Comment.objects.get(id=parent_id, status='active')
                # 验证父评论是否属于同一个内容
                if parent_comment.content_type != content_type or parent_comment.content_id != content_id:
                    raise serializers.ValidationError({'parent_id': '父评论不属于当前内容'})
            except Comment.DoesNotExist:
                raise serializers.ValidationError({'parent_id': '父评论不存在'})
        
        # 验证回复目标是否存在（如果提供了reply_to_id）
        reply_to_id = attrs.get('reply_to_id')
        if reply_to_id:
            try:
                reply_to_comment = Comment.objects.get(id=reply_to_id, status='active')
                # 验证回复目标是否属于同一个内容
                if reply_to_comment.content_type != content_type or reply_to_comment.content_id != content_id:
                    raise serializers.ValidationError({'reply_to_id': '回复目标不属于当前内容'})
            except Comment.DoesNotExist:
                raise serializers.ValidationError({'reply_to_id': '回复目标不存在'})
        
        return attrs


class CommentSerializer(serializers.ModelSerializer):
    """评论序列化器"""
    
    author = UserPublicSerializer(read_only=True)
    reply_to = serializers.SerializerMethodField()
    replies = serializers.SerializerMethodField()
    like_count = serializers.IntegerField(read_only=True)
    is_liked = serializers.SerializerMethodField()
    
    class Meta:
        model = Comment
        fields = ['id', 'author', 'content_type', 'content_id', 'parent_id', 'reply_to', 'content', 'like_count', 'is_liked', 'status', 'created_at', 'replies']
        read_only_fields = ['id', 'author', 'like_count', 'status', 'created_at']
    
    def get_reply_to(self, obj):
        """获取回复目标用户信息"""
        if obj.reply_to and obj.reply_to.status == 'active':
            return {
                'id': obj.reply_to.author.id,
                'username': obj.reply_to.author.username,
                'nickname': obj.reply_to.author.nickname
            }
        return None
    
    def get_is_liked(self, obj):
        """获取当前用户是否已点赞"""
        try:
            liked_comment_ids = self.context.get('liked_comment_ids')
            if liked_comment_ids is not None:
                return obj.id in liked_comment_ids

            request = self.context.get('request')
            if not request:
                return False
            
            user = getattr(request, 'user', None)
            if not user:
                return False
            
            # 检查是否是匿名用户或未认证用户
            if not hasattr(user, 'is_authenticated'):
                return False
            
            if not user.is_authenticated:
                return False
            
            from apps.interactions.models import Like
            return Like.objects.filter(
                user=user,
                content_type='comment',
                content_id=obj.id
            ).exists()
        except Exception as e:
            # 记录错误但不中断序列化
            print(f'Error in get_is_liked: {e}')
            return False
    
    def get_replies(self, obj):
        """获取回复列表（返回所有子回复）"""
        if self.context.get('include_replies', False):
            prefetched_replies = None
            prefetched_cache = getattr(obj, '_prefetched_objects_cache', {})
            if 'replies' in prefetched_cache:
                prefetched_replies = [
                    reply for reply in prefetched_cache['replies'] if reply.status == 'active'
                ]
                prefetched_replies.sort(key=lambda reply: reply.created_at)

            replies = prefetched_replies
            if replies is None:
                replies = obj.replies.filter(status='active').order_by('created_at')

            return CommentSerializer(
                replies,
                many=True,
                context={
                    'include_replies': True,
                    'request': self.context.get('request'),
                    'liked_comment_ids': self.context.get('liked_comment_ids'),
                }
            ).data
        return []


class CommentListSerializer(serializers.ModelSerializer):
    """评论列表序列化器（包含作者信息）"""
    
    author = UserPublicSerializer(read_only=True)
    
    class Meta:
        model = Comment
        fields = ['id', 'author', 'content_type', 'content_id', 'parent_id', 'content', 'created_at']
        read_only_fields = fields
