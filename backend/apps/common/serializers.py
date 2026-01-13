from rest_framework import serializers
from .models import Tag
from apps.blogs.models import BlogPost
from apps.qa.models import Question
from apps.users.models import User


class TagSerializer(serializers.ModelSerializer):
    """标签序列化器"""
    
    class Meta:
        model = Tag
        fields = ['id', 'name', 'usage_count', 'created_at']


class SearchResultSerializer(serializers.Serializer):
    """搜索结果序列化器"""
    
    id = serializers.IntegerField()
    type = serializers.CharField()  # 'blog', 'question', 'user'
    title = serializers.CharField()
    summary = serializers.CharField(allow_blank=True, allow_null=True)
    author = serializers.CharField(allow_blank=True, allow_null=True)
    created_at = serializers.DateTimeField()
    url = serializers.CharField()
    
    # 博客特有字段
    view_count = serializers.IntegerField(required=False)
    comment_count = serializers.IntegerField(required=False)
    collection_count = serializers.IntegerField(required=False)
    
    # 问题特有字段
    answer_count = serializers.IntegerField(required=False)
    has_accepted_answer = serializers.BooleanField(required=False)
    
    # 用户特有字段
    nickname = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    bio = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    avatar_url = serializers.CharField(required=False, allow_blank=True, allow_null=True)


class BlogSearchSerializer(serializers.ModelSerializer):
    """博客搜索结果序列化器"""
    
    author_username = serializers.CharField(source='author.username', read_only=True)
    author_nickname = serializers.CharField(source='author.nickname', read_only=True)
    tags = serializers.SerializerMethodField()
    
    class Meta:
        model = BlogPost
        fields = [
            'id', 'title', 'summary', 'author_username', 'author_nickname',
            'view_count', 'comment_count', 'collection_count', 'published_at',
            'created_at', 'tags'
        ]
    
    def get_tags(self, obj):
        """获取博客标签"""
        return [tag.tag.name for tag in obj.tags.all()]


class QuestionSearchSerializer(serializers.ModelSerializer):
    """问题搜索结果序列化器"""
    
    author_username = serializers.CharField(source='author.username', read_only=True)
    author_nickname = serializers.CharField(source='author.nickname', read_only=True)
    tags = serializers.SerializerMethodField()
    
    class Meta:
        model = Question
        fields = [
            'id', 'title', 'author_username', 'author_nickname',
            'answer_count', 'view_count', 'collection_count',
            'has_accepted_answer', 'created_at', 'tags'
        ]
    
    def get_tags(self, obj):
        """获取问题标签"""
        return [tag.tag.name for tag in obj.tags.all()]


class UserSearchSerializer(serializers.ModelSerializer):
    """用户搜索结果序列化器"""
    
    class Meta:
        model = User
        fields = [
            'id', 'username', 'nickname', 'bio', 'avatar_url', 'created_at'
        ]