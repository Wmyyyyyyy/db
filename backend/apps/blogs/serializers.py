"""
博客相关序列化器
"""

from rest_framework import serializers
from .models import BlogPost
from apps.users.serializers import UserPublicSerializer
from apps.common.models import Tag, BlogPostTag
from apps.common.utils import render_markdown


class TagSerializer(serializers.ModelSerializer):
    """标签序列化器"""
    
    class Meta:
        model = Tag
        fields = ['id', 'name', 'usage_count']
        read_only_fields = ['id', 'usage_count']


class BlogPostListSerializer(serializers.ModelSerializer):
    """博客文章列表序列化器"""
    
    author = UserPublicSerializer(read_only=True)
    tags = serializers.SerializerMethodField()
    
    class Meta:
        model = BlogPost
        fields = [
            'id', 'title', 'summary', 'cover_image', 'author', 'tags',
            'view_count', 'comment_count', 'collection_count',
            'published_at', 'created_at'
        ]
        read_only_fields = fields
    
    def get_tags(self, obj):
        """获取博客标签"""
        blog_tags = obj.tags.all()
        if not hasattr(obj, '_prefetched_objects_cache') or 'tags' not in obj._prefetched_objects_cache:
            blog_tags = BlogPostTag.objects.filter(blog_post=obj).select_related('tag')
        return [{'id': bt.tag.id, 'name': bt.tag.name} for bt in blog_tags]


class BlogPostDetailSerializer(serializers.ModelSerializer):
    """博客文章详情序列化器"""
    
    author = UserPublicSerializer(read_only=True)
    tags = serializers.SerializerMethodField()
    column_name = serializers.CharField(source='column.name', read_only=True, allow_null=True)
    is_collected = serializers.SerializerMethodField()
    collection_id = serializers.SerializerMethodField()
    is_liked = serializers.SerializerMethodField()
    like_id = serializers.SerializerMethodField()
    
    class Meta:
        model = BlogPost
        fields = [
            'id', 'title', 'summary', 'content_markdown', 'content_html',
            'cover_image', 'author', 'column', 'column_name', 'tags',
            'view_count', 'comment_count', 'collection_count', 'like_count',
            'is_collected', 'collection_id', 'is_liked', 'like_id',
            'status', 'published_at', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'author', 'view_count', 'comment_count', 'collection_count', 'like_count',
            'published_at', 'created_at', 'updated_at'
        ]
    
    def get_tags(self, obj):
        """获取博客标签"""
        blog_tags = obj.tags.all()
        if not hasattr(obj, '_prefetched_objects_cache') or 'tags' not in obj._prefetched_objects_cache:
            blog_tags = BlogPostTag.objects.filter(blog_post=obj).select_related('tag')
        return [{'id': bt.tag.id, 'name': bt.tag.name} for bt in blog_tags]
    
    def _get_authenticated_user(self):
        """获取已认证用户"""
        request = self.context.get('request')
        if request and hasattr(request, 'user') and request.user and request.user.is_authenticated:
            return request.user
        return None
    
    def get_is_collected(self, obj):
        """获取是否已收藏"""
        user = self._get_authenticated_user()
        if user:
            from apps.interactions.models import Collection
            return Collection.objects.filter(
                user=user,
                content_type='blog',
                content_id=obj.id
            ).exists()
        return False
    
    def get_collection_id(self, obj):
        """获取收藏ID"""
        user = self._get_authenticated_user()
        if user:
            from apps.interactions.models import Collection
            collection = Collection.objects.filter(
                user=user,
                content_type='blog',
                content_id=obj.id
            ).first()
            return collection.id if collection else None
        return None
    
    def get_is_liked(self, obj):
        """获取是否已点赞"""
        user = self._get_authenticated_user()
        if user:
            from apps.interactions.models import Like
            return Like.objects.filter(
                user=user,
                content_type='blog',
                content_id=obj.id
            ).exists()
        return False
    
    def get_like_id(self, obj):
        """获取点赞ID"""
        user = self._get_authenticated_user()
        if user:
            from apps.interactions.models import Like
            like = Like.objects.filter(
                user=user,
                content_type='blog',
                content_id=obj.id
            ).first()
            return like.id if like else None
        return None


class BlogPostCreateSerializer(serializers.ModelSerializer):
    """博客文章创建序列化器"""
    
    tags = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        allow_empty=True,
        help_text='标签列表'
    )
    column_id = serializers.IntegerField(required=False, allow_null=True, write_only=True, help_text='专栏ID')
    
    class Meta:
        model = BlogPost
        fields = [
            'title', 'content_markdown', 'summary', 'cover_image',
            'column', 'column_id', 'tags'
        ]
    
    def validate_title(self, value):
        """验证标题"""
        if not value or not value.strip():
            raise serializers.ValidationError('标题不能为空')
        if len(value) > 200:
            raise serializers.ValidationError('标题长度不能超过200个字符')
        return value.strip()
    
    def validate_content_markdown(self, value):
        """验证Markdown内容"""
        if not value or not value.strip():
            raise serializers.ValidationError('内容不能为空')
        return value
    
    def validate_tags(self, value):
        """验证标签"""
        if value and len(value) > 10:
            raise serializers.ValidationError('标签数量不能超过10个')
        return value
    
    def validate_column(self, value):
        """验证专栏所有权"""
        if value:
            request = self.context.get('request')
            if request and request.user:
                # 检查专栏是否属于当前用户
                if value.author != request.user:
                    raise serializers.ValidationError('只能将博客添加到自己的专栏')
                # 检查专栏状态
                if value.status != 'active':
                    raise serializers.ValidationError('该专栏不可用')
        return value
    
    def validate(self, attrs):
        """验证数据"""
        # 如果提供了 column_id，转换为 column 对象
        column_id = attrs.pop('column_id', None)
        if column_id is not None:
            if column_id:
                from apps.columns.models import Column
                try:
                    column = Column.objects.get(id=column_id)
                    attrs['column'] = column
                except Column.DoesNotExist:
                    raise serializers.ValidationError({'column_id': '专栏不存在'})
            else:
                # column_id 为 null，清除专栏关联
                attrs['column'] = None
        
        return attrs
    
    def create(self, validated_data):
        """创建博客文章"""
        tags_data = validated_data.pop('tags', [])
        
        # 渲染Markdown为HTML并清理
        content_markdown = validated_data['content_markdown']
        content_html = render_markdown(content_markdown)
        validated_data['content_html'] = content_html
        
        # 设置作者
        validated_data['author'] = self.context['request'].user
        
        # 如果没有传入状态，默认设置为草稿
        if 'status' not in validated_data:
            validated_data['status'] = 'draft'
        
        # 创建博客文章
        blog_post = BlogPost.objects.create(**validated_data)
        
        # 处理标签
        if tags_data:
            self._handle_tags(blog_post, tags_data)
        
        return blog_post
    
    def _handle_tags(self, blog_post, tags_data):
        """处理标签"""
        for tag_name in tags_data:
            tag_name = tag_name.strip()
            if not tag_name:
                continue
            
            # 获取或创建标签
            tag, created = Tag.objects.get_or_create(name=tag_name)
            
            # 创建博客文章标签关联
            BlogPostTag.objects.get_or_create(blog_post=blog_post, tag=tag)
            
            # 更新标签使用次数
            if created:
                tag.usage_count = 1
            else:
                tag.usage_count += 1
            tag.save()


class BlogPostUpdateSerializer(serializers.ModelSerializer):
    """博客文章更新序列化器"""
    
    tags = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        allow_empty=True,
        help_text='标签列表'
    )
    column_id = serializers.IntegerField(required=False, allow_null=True, write_only=True, help_text='专栏ID')
    
    class Meta:
        model = BlogPost
        fields = [
            'title', 'content_markdown', 'summary', 'cover_image',
            'column', 'column_id', 'tags'
        ]
    
    def validate_title(self, value):
        """验证标题"""
        if not value or not value.strip():
            raise serializers.ValidationError('标题不能为空')
        if len(value) > 200:
            raise serializers.ValidationError('标题长度不能超过200个字符')
        return value.strip()
    
    def validate_content_markdown(self, value):
        """验证Markdown内容"""
        if not value or not value.strip():
            raise serializers.ValidationError('内容不能为空')
        return value
    
    def validate_tags(self, value):
        """验证标签"""
        if value and len(value) > 10:
            raise serializers.ValidationError('标签数量不能超过10个')
        return value
    
    def validate_column(self, value):
        """验证专栏所有权"""
        if value:
            request = self.context.get('request')
            if request and request.user:
                # 检查专栏状态
                if value.status != 'active':
                    raise serializers.ValidationError('该专栏不可用')
                
                # 系统专栏可以被任何人使用
                if value.is_system:
                    return value
                
                # 普通专栏只能被作者使用
                if value.author != request.user:
                    raise serializers.ValidationError('只能将博客添加到自己的专栏')
        return value
    
    def validate(self, attrs):
        """验证数据"""
        # 如果提供了 column_id，转换为 column 对象
        column_id = attrs.pop('column_id', None)
        if column_id is not None:
            if column_id:
                from apps.columns.models import Column
                try:
                    column = Column.objects.get(id=column_id)
                    attrs['column'] = column
                except Column.DoesNotExist:
                    raise serializers.ValidationError({'column_id': '专栏不存在'})
            else:
                # column_id 为 null，清除专栏关联
                attrs['column'] = None
        
        return attrs
    
    def update(self, instance, validated_data):
        """更新博客文章"""
        tags_data = validated_data.pop('tags', None)
        
        # 如果更新了Markdown内容，重新渲染HTML
        if 'content_markdown' in validated_data:
            content_markdown = validated_data['content_markdown']
            content_html = render_markdown(content_markdown)
            validated_data['content_html'] = content_html
        
        # 更新博客文章
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        
        # 处理标签（如果提供了）
        if tags_data is not None:
            self._update_tags(instance, tags_data)
        
        return instance
    
    def _update_tags(self, blog_post, tags_data):
        """更新标签"""
        # 删除旧标签关联并减少使用计数
        old_tags = BlogPostTag.objects.filter(blog_post=blog_post).select_related('tag')
        for blog_tag in old_tags:
            tag = blog_tag.tag
            tag.usage_count = max(0, tag.usage_count - 1)
            tag.save()
            blog_tag.delete()
        
        # 添加新标签
        for tag_name in tags_data:
            tag_name = tag_name.strip()
            if not tag_name:
                continue
            
            # 获取或创建标签
            tag, created = Tag.objects.get_or_create(name=tag_name)
            
            # 创建博客文章标签关联
            BlogPostTag.objects.get_or_create(blog_post=blog_post, tag=tag)
            
            # 更新标签使用次数
            if created:
                tag.usage_count = 1
            else:
                tag.usage_count += 1
            tag.save()
