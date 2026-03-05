from rest_framework import serializers
from .models import Collection, Follow, ColumnSubscription, Like, Blacklist
from apps.blogs.models import BlogPost
from apps.comments.models import Comment
from apps.dynamics.models import Dynamic
from .exceptions import (
    DuplicateInteractionError,
    ContentNotFoundError,
    SelfInteractionError,
    BlockedUserError,
    InvalidInteractionTypeAPIException
)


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

        # 验证内容类型（支持 blog、dynamic 和 column）
        if content_type not in ['blog', 'dynamic', 'column']:
            raise InvalidInteractionTypeAPIException(detail=f'不支持的内容类型：{content_type}')

        # 验证内容是否存在
        if content_type == 'blog':
            if not BlogPost.objects.filter(id=content_id, status='published').exists():
                raise ContentNotFoundError('博客文章不存在或未发布')
        elif content_type == 'dynamic':
            if not Dynamic.objects.filter(id=content_id).exists():
                raise ContentNotFoundError('动态不存在')
        elif content_type == 'column':
            from apps.columns.models import Column
            if not Column.objects.filter(id=content_id, status='active').exists():
                raise ContentNotFoundError('专栏不存在或未激活')

        return attrs
    
    def validate_duplicate(self, user, content_type, content_id):
        """检查是否已收藏"""
        if Collection.objects.filter(
            user=user,
            content_type=content_type,
            content_id=content_id
        ).exists():
            raise DuplicateInteractionError('已经收藏过该内容')


class CollectionDetailSerializer(serializers.ModelSerializer):
    """收藏详情序列化器（包含内容信息）"""
    content = serializers.SerializerMethodField()
    
    class Meta:
        model = Collection
        fields = ['id', 'content_type', 'content_id', 'content', 'created_at']
    
    def get_content(self, obj):
        """获取收藏的内容详情"""
        # 从上下文中获取批量数据
        blog_map = self.context.get('blog_map', {})
        dynamic_map = self.context.get('dynamic_map', {})
        column_map = self.context.get('column_map', {})

        if obj.content_type == 'blog':
            blog = blog_map.get(obj.content_id)
            if blog:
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
            return None
        elif obj.content_type == 'dynamic':
            dynamic = dynamic_map.get(obj.content_id)
            if dynamic:
                return {
                    'id': dynamic.id,
                    'content': dynamic.content,
                    'author': {
                        'id': dynamic.user.id,
                        'username': dynamic.user.username,
                        'avatar_url': dynamic.user.avatar_url,
                    },
                    'created_at': dynamic.created_at,
                }
            return None
        elif obj.content_type == 'column':
            column = column_map.get(obj.content_id)
            if column:
                return {
                    'id': column.id,
                    'name': column.name,
                    'description': column.description,
                    'cover_image': column.cover_image,
                    'author': {
                        'id': column.owner.id,
                        'username': column.owner.username,
                        'avatar_url': column.owner.avatar_url,
                    },
                    'article_count': column.article_count,
                    'follower_count': column.follower_count,
                    'created_at': column.created_at,
                }
            return None
        return None


class FollowSerializer(serializers.ModelSerializer):
    """关注序列化器"""
    following_id = serializers.IntegerField(write_only=True)
    following = serializers.SerializerMethodField(read_only=True)
    is_mutual = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Follow
        fields = ['id', 'following_id', 'following', 'is_mutual', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_following(self, obj):
        """获取被关注用户信息"""
        return {
            'id': obj.following.id,
            'username': obj.following.username,
            'nickname': obj.following.nickname,
            'avatar_url': obj.following.avatar_url,
        }

    def get_is_mutual(self, obj):
        """检查是否互相关注"""
        mutual_follows = self.context.get('mutual_follows')
        if mutual_follows is not None:
            return obj.following_id in mutual_follows
            
        return Follow.objects.filter(
            follower=obj.following,
            following=obj.follower
        ).exists()

    def validate_following_id(self, value):
        """验证被关注用户是否存在"""
        from apps.users.models import User

        if not User.objects.filter(id=value, status='active').exists():
            raise ContentNotFoundError('用户不存在或已被禁用')

        return value

    def validate(self, attrs):
        """验证关注关系"""
        following_id = attrs.get('following_id')
        request = self.context.get('request')

        if not request or not request.user:
            raise serializers.ValidationError('用户未认证')

        # 不能关注自己
        if following_id == request.user.id:
            raise SelfInteractionError('不能关注自己')

        # 检查是否已关注
        if Follow.objects.filter(
            follower=request.user,
            following_id=following_id
        ).exists():
            raise DuplicateInteractionError('已经关注过该用户')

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
        
        # 验证内容类型（只支持 blog、comment、dynamic）
        if content_type not in ['blog', 'comment', 'dynamic']:
            raise InvalidInteractionTypeAPIException(detail=f'不支持的内容类型：{content_type}')
        
        # 验证内容是否存在
        if content_type == 'blog':
            if not BlogPost.objects.filter(id=content_id, status='published').exists():
                raise ContentNotFoundError('博客文章不存在或未发布')
        elif content_type == 'comment':
            if not Comment.objects.filter(id=content_id, status='active').exists():
                raise ContentNotFoundError('评论不存在')
        elif content_type == 'dynamic':
            if not Dynamic.objects.filter(id=content_id).exists():
                raise ContentNotFoundError('动态不存在')
        
        return attrs
    
    def validate_duplicate(self, user, content_type, content_id):
        """检查是否已点赞"""
        if Like.objects.filter(
            user=user,
            content_type=content_type,
            content_id=content_id
        ).exists():
            raise DuplicateInteractionError('已经点赞过该内容')


class BlacklistSerializer(serializers.ModelSerializer):
    """黑名单序列化器"""

    class Meta:
        model = Blacklist
        fields = ['id', 'block_type', 'target_id', 'target_content', 'reason', 'created_at']
        read_only_fields = ['id', 'created_at']

    def validate(self, attrs):
        """验证黑名单项"""
        block_type = attrs.get('block_type')
        target_id = attrs.get('target_id')
        target_content = attrs.get('target_content')
        request = self.context.get('request')

        if not request or not request.user:
            raise serializers.ValidationError('用户未认证')

        # 验证屏蔽类型
        if block_type not in ['user', 'content', 'keyword']:
            raise serializers.ValidationError({'block_type': '不支持的屏蔽类型'})

        # 根据屏蔽类型验证目标
        if block_type == 'user':
            if not target_id:
                raise serializers.ValidationError({'target_id': '用户屏蔽需要目标用户ID'})
            from apps.users.models import User
            if not User.objects.filter(id=target_id, status='active').exists():
                raise serializers.ValidationError({'target_id': '用户不存在或已被禁用'})
            # 不能屏蔽自己
            if target_id == request.user.id:
                raise serializers.ValidationError({'target_id': '不能屏蔽自己'})

        elif block_type == 'content':
            if not target_id:
                raise serializers.ValidationError({'target_id': '内容屏蔽需要内容ID'})

        elif block_type == 'keyword':
            if not target_content:
                raise serializers.ValidationError({'target_content': '关键词屏蔽需要关键词内容'})
            if len(target_content) < 1 or len(target_content) > 100:
                raise serializers.ValidationError({'target_content': '关键词长度必须在1-100个字符之间'})

        # 检查是否已屏蔽
        if Blacklist.objects.filter(
            user=request.user,
            block_type=block_type,
            target_id=target_id
        ).exists():
            raise serializers.ValidationError('已经屏蔽过该目标')

        return attrs
