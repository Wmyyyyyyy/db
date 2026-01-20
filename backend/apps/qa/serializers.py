"""
问答相关序列化器
"""

from rest_framework import serializers
from .models import Question, Answer
from apps.users.models import User
from apps.common.models import Tag, QuestionTag
from apps.common.utils import render_markdown


class AuthorSerializer(serializers.ModelSerializer):
    """作者信息序列化器"""
    
    avatar_url = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = ['id', 'username', 'nickname', 'avatar_url']
    
    def get_avatar_url(self, obj):
        """获取头像URL，如果没有则返回默认头像"""
        from apps.common.default_images import DefaultImageManager
        if obj.avatar_url:
            return DefaultImageManager.get_avatar_url(obj.avatar_url)
        return DefaultImageManager.get_avatar_url()


class QuestionListSerializer(serializers.ModelSerializer):
    """问题列表序列化器"""
    
    author = AuthorSerializer(read_only=True)
    tags = serializers.SerializerMethodField()
    
    class Meta:
        model = Question
        fields = [
            'id', 'title', 'author', 'tags',
            'answer_count', 'view_count', 'collection_count',
            'has_accepted_answer', 'created_at', 'updated_at'
        ]
    
    def get_tags(self, obj):
        """获取问题的标签列表"""
        question_tags = QuestionTag.objects.filter(question=obj).select_related('tag')
        return [qt.tag.name for qt in question_tags]


class AnswerSerializer(serializers.ModelSerializer):
    """答案序列化器"""
    
    author = AuthorSerializer(read_only=True)
    
    class Meta:
        model = Answer
        fields = [
            'id', 'author', 'content_markdown', 'content_html',
            'is_accepted', 'comment_count', 'created_at', 'updated_at'
        ]
        read_only_fields = ['content_html', 'is_accepted', 'comment_count']


class QuestionDetailSerializer(serializers.ModelSerializer):
    """问题详情序列化器"""
    
    author = AuthorSerializer(read_only=True)
    tags = serializers.SerializerMethodField()
    answers = serializers.SerializerMethodField()
    is_collected = serializers.SerializerMethodField()
    
    class Meta:
        model = Question
        fields = [
            'id', 'title', 'content_markdown', 'content_html',
            'author', 'tags', 'answers',
            'answer_count', 'view_count', 'collection_count',
            'has_accepted_answer', 'is_collected',
            'created_at', 'updated_at'
        ]
    
    def get_tags(self, obj):
        """获取问题的标签列表"""
        question_tags = QuestionTag.objects.filter(question=obj).select_related('tag')
        return [qt.tag.name for qt in question_tags]
    
    def get_answers(self, obj):
        """获取问题的所有答案"""
        answers = Answer.objects.filter(
            question=obj,
            status='active'
        ).select_related('author').order_by('-is_accepted', '-created_at')
        return AnswerSerializer(answers, many=True).data
    
    def get_is_collected(self, obj):
        """检查当前用户是否已收藏"""
        request = self.context.get('request')
        # 安全地检查用户认证状态
        is_authenticated = (
            request and 
            hasattr(request, 'user') and 
            request.user and 
            hasattr(request.user, 'is_authenticated') and 
            request.user.is_authenticated
        )
        
        if is_authenticated:
            from apps.interactions.models import Collection
            return Collection.objects.filter(
                user=request.user,
                content_type='question',
                content_id=obj.id
            ).exists()
        return False


class QuestionCreateSerializer(serializers.ModelSerializer):
    """问题创建序列化器"""
    
    tags = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        allow_empty=True
    )
    
    class Meta:
        model = Question
        fields = ['title', 'content_markdown', 'tags']
    
    def validate_title(self, value):
        """验证标题"""
        if not value or not value.strip():
            raise serializers.ValidationError('标题不能为空')
        if len(value) > 200:
            raise serializers.ValidationError('标题长度不能超过200个字符')
        return value.strip()
    
    def validate_content_markdown(self, value):
        """验证内容"""
        if not value or not value.strip():
            raise serializers.ValidationError('内容不能为空')
        return value.strip()
    
    def create(self, validated_data):
        """创建问题"""
        tags_data = validated_data.pop('tags', [])
        
        # 渲染Markdown为HTML并清理
        content_html = render_markdown(validated_data['content_markdown'])
        
        # 创建问题
        question = Question.objects.create(
            author=self.context['request'].user,
            title=validated_data['title'],
            content_markdown=validated_data['content_markdown'],
            content_html=content_html,
            status='active'
        )
        
        # 处理标签
        if tags_data:
            for tag_name in tags_data:
                tag_name = tag_name.strip()
                if tag_name:
                    # 获取或创建标签
                    tag, created = Tag.objects.get_or_create(name=tag_name)
                    if created:
                        tag.usage_count = 1
                        tag.save()
                    else:
                        tag.usage_count += 1
                        tag.save()
                    
                    # 创建问题-标签关联
                    QuestionTag.objects.create(question=question, tag=tag)
        
        return question


class QuestionUpdateSerializer(serializers.ModelSerializer):
    """问题更新序列化器"""
    
    tags = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        allow_empty=True
    )
    
    class Meta:
        model = Question
        fields = ['title', 'content_markdown', 'tags']
    
    def validate_title(self, value):
        """验证标题"""
        if value is not None:
            if not value.strip():
                raise serializers.ValidationError('标题不能为空')
            if len(value) > 200:
                raise serializers.ValidationError('标题长度不能超过200个字符')
            return value.strip()
        return value
    
    def validate_content_markdown(self, value):
        """验证内容"""
        if value is not None:
            if not value.strip():
                raise serializers.ValidationError('内容不能为空')
            return value.strip()
        return value
    
    def update(self, instance, validated_data):
        """更新问题"""
        tags_data = validated_data.pop('tags', None)
        
        # 更新基本字段
        if 'title' in validated_data:
            instance.title = validated_data['title']
        
        if 'content_markdown' in validated_data:
            instance.content_markdown = validated_data['content_markdown']
            # 重新渲染HTML
            instance.content_html = render_markdown(validated_data['content_markdown'])
        
        instance.save()
        
        # 更新标签
        if tags_data is not None:
            # 删除旧标签关联
            old_tags = QuestionTag.objects.filter(question=instance)
            for qt in old_tags:
                tag = qt.tag
                qt.delete()
                # 减少标签使用计数
                if tag.usage_count > 0:
                    tag.usage_count -= 1
                    tag.save()
            
            # 添加新标签
            for tag_name in tags_data:
                tag_name = tag_name.strip()
                if tag_name:
                    tag, created = Tag.objects.get_or_create(name=tag_name)
                    if created:
                        tag.usage_count = 1
                        tag.save()
                    else:
                        tag.usage_count += 1
                        tag.save()
                    
                    QuestionTag.objects.create(question=instance, tag=tag)
        
        return instance


class AnswerCreateSerializer(serializers.ModelSerializer):
    """答案创建序列化器"""
    
    class Meta:
        model = Answer
        fields = ['content_markdown']
    
    def validate_content_markdown(self, value):
        """验证内容"""
        if not value or not value.strip():
            raise serializers.ValidationError('内容不能为空')
        return value.strip()
    
    def create(self, validated_data):
        """创建答案"""
        # 渲染Markdown为HTML并清理
        content_html = render_markdown(validated_data['content_markdown'])
        
        # 创建答案
        answer = Answer.objects.create(
            question=self.context['question'],
            author=self.context['request'].user,
            content_markdown=validated_data['content_markdown'],
            content_html=content_html,
            status='active'
        )
        
        # 更新问题的回答数
        question = self.context['question']
        question.answer_count += 1
        question.save()
        
        return answer


class AnswerUpdateSerializer(serializers.ModelSerializer):
    """答案更新序列化器"""
    
    class Meta:
        model = Answer
        fields = ['content_markdown']
    
    def validate_content_markdown(self, value):
        """验证内容"""
        if value is not None:
            if not value.strip():
                raise serializers.ValidationError('内容不能为空')
            return value.strip()
        return value
    
    def update(self, instance, validated_data):
        """更新答案"""
        if 'content_markdown' in validated_data:
            instance.content_markdown = validated_data['content_markdown']
            # 重新渲染HTML
            instance.content_html = render_markdown(validated_data['content_markdown'])
        
        instance.save()
        return instance
