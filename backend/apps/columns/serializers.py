"""
专栏相关序列化器
"""

from rest_framework import serializers
from .models import Column
from apps.users.serializers import UserPublicSerializer
from apps.common.default_images import DefaultImageManager


class ColumnListSerializer(serializers.ModelSerializer):
    """专栏列表序列化器"""
    
    author = UserPublicSerializer(read_only=True, allow_null=True)
    cover_image = serializers.SerializerMethodField()
    
    class Meta:
        model = Column
        fields = [
            'id', 'name', 'description', 'cover_image', 'author',
            'post_count', 'subscriber_count', 'is_recommended', 'is_system',
            'created_at', 'updated_at'
        ]
        read_only_fields = fields
    
    def get_cover_image(self, obj):
        """获取封面图，如果没有则返回默认图片"""
        if obj.cover_image:
            return DefaultImageManager.get_column_image_url(obj.cover_image)
        return DefaultImageManager.get_column_image_url()


class ColumnDetailSerializer(serializers.ModelSerializer):
    """专栏详情序列化器"""
    
    author = UserPublicSerializer(read_only=True, allow_null=True)
    is_subscribed = serializers.SerializerMethodField()
    cover_image = serializers.SerializerMethodField()
    
    class Meta:
        model = Column
        fields = [
            'id', 'name', 'description', 'cover_image', 'author',
            'post_count', 'subscriber_count', 'is_recommended', 'is_system',
            'is_subscribed', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'author', 'post_count', 'subscriber_count',
            'is_recommended', 'is_system', 'created_at', 'updated_at'
        ]
    
    def get_cover_image(self, obj):
        """获取封面图，如果没有则返回默认图片"""
        if obj.cover_image:
            return DefaultImageManager.get_column_image_url(obj.cover_image)
        return DefaultImageManager.get_column_image_url()
    
    def get_is_subscribed(self, obj):
        """获取是否已订阅"""
        request = self.context.get('request')
        if request and request.user and request.user.is_authenticated:
            from apps.interactions.models import ColumnSubscription
            return ColumnSubscription.objects.filter(
                user=request.user,
                column=obj
            ).exists()
        return False


class ColumnCreateSerializer(serializers.ModelSerializer):
    """专栏创建序列化器"""
    
    class Meta:
        model = Column
        fields = ['name', 'description', 'cover_image']
    
    def validate_name(self, value):
        """验证专栏名称"""
        if not value or not value.strip():
            raise serializers.ValidationError('专栏名称不能为空')
        if len(value) > 100:
            raise serializers.ValidationError('专栏名称长度不能超过100个字符')
        return value.strip()
    
    def create(self, validated_data):
        """创建专栏"""
        # 设置作者
        validated_data['author'] = self.context['request'].user
        
        # 如果没有提供封面图，使用默认图片
        if not validated_data.get('cover_image'):
            validated_data['cover_image'] = DefaultImageManager.get_random_column_image()
        
        # 创建专栏
        column = Column.objects.create(**validated_data)
        
        return column


class ColumnUpdateSerializer(serializers.ModelSerializer):
    """专栏更新序列化器"""
    
    class Meta:
        model = Column
        fields = ['name', 'description', 'cover_image']
    
    def validate_name(self, value):
        """验证专栏名称"""
        if not value or not value.strip():
            raise serializers.ValidationError('专栏名称不能为空')
        if len(value) > 100:
            raise serializers.ValidationError('专栏名称长度不能超过100个字符')
        return value.strip()
