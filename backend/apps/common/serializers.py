"""
公共序列化器
"""

from rest_framework import serializers
from .models import CompressedImage, ImageCompressionSettings

class CompressedImageSerializer(serializers.ModelSerializer):
    """压缩图片序列化器"""
    
    compression_percentage = serializers.ReadOnlyField()
    original_size_mb = serializers.ReadOnlyField()
    compressed_size_mb = serializers.ReadOnlyField()
    uploader_username = serializers.CharField(source='uploader.username', read_only=True)
    
    # 图片URL字段
    original_url = serializers.SerializerMethodField()
    compressed_url = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()
    
    class Meta:
        model = CompressedImage
        fields = [
            'id', 'name', 'image_type', 'status',
            'original_image', 'original_url', 'original_size', 'original_size_mb',
            'original_width', 'original_height', 'original_format',
            'compressed_image', 'compressed_url', 'compressed_size', 'compressed_size_mb',
            'compression_ratio', 'compression_percentage',
            'size_variants', 'thumbnail_url',
            'uploader_username', 'error_message',
            'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'status', 'original_size', 'original_width', 'original_height',
            'original_format', 'compressed_size', 'compression_ratio',
            'error_message', 'created_at', 'updated_at'
        ]
    
    def get_original_url(self, obj):
        """获取原始图片URL"""
        if obj.original_image:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.original_image.url)
            return obj.original_image.url
        return None
    
    def get_compressed_url(self, obj):
        """获取压缩图片URL"""
        if obj.compressed_image:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.compressed_image.url)
            return obj.compressed_image.url
        return None
    
    def get_thumbnail_url(self, obj):
        """获取缩略图URL"""
        thumbnail_url = obj.get_size_variant_url('thumbnail')
        if thumbnail_url:
            request = self.context.get('request')
            if request and not thumbnail_url.startswith('http'):
                return request.build_absolute_uri(thumbnail_url)
            return thumbnail_url
        return self.get_compressed_url(obj) or self.get_original_url(obj)

class CompressedImageListSerializer(serializers.ModelSerializer):
    """压缩图片列表序列化器（简化版）"""
    
    compression_percentage = serializers.ReadOnlyField()
    thumbnail_url = serializers.SerializerMethodField()
    best_url = serializers.SerializerMethodField()
    
    class Meta:
        model = CompressedImage
        fields = [
            'id', 'name', 'image_type', 'status',
            'original_size', 'compressed_size', 'compression_percentage',
            'thumbnail_url', 'best_url', 'created_at'
        ]
    
    def get_thumbnail_url(self, obj):
        """获取缩略图URL"""
        return obj.get_size_variant_url('thumbnail') or obj.get_best_image_url()
    
    def get_best_url(self, obj):
        """获取最佳图片URL"""
        return obj.get_best_image_url()

class ImageCompressionSettingsSerializer(serializers.ModelSerializer):
    """图片压缩设置序列化器"""
    
    class Meta:
        model = ImageCompressionSettings
        fields = [
            'id', 'name', 'quality', 'format', 'max_width', 'max_height',
            'generate_sizes', 'size_config', 'image_types',
            'is_active', 'is_default', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

class ImageUploadSerializer(serializers.Serializer):
    """图片上传序列化器"""
    
    image = serializers.ImageField(required=True, help_text='图片文件')
    type = serializers.ChoiceField(
        choices=CompressedImage.IMAGE_TYPES,
        default='general',
        help_text='图片类型'
    )
    generate_sizes = serializers.BooleanField(
        default=True,
        help_text='是否生成多尺寸图片'
    )
    quality = serializers.IntegerField(
        min_value=1,
        max_value=100,
        default=80,
        help_text='压缩质量(1-100)'
    )
    
    def validate_image(self, value):
        """验证图片文件"""
        # 文件大小限制 (5MB)
        max_size = 5 * 1024 * 1024
        if value.size > max_size:
            raise serializers.ValidationError('图片文件过大，最大允许5MB')
        
        # 文件格式检查
        allowed_formats = ['JPEG', 'PNG', 'WEBP', 'GIF']
        try:
            from PIL import Image
            with Image.open(value) as img:
                if img.format not in allowed_formats:
                    raise serializers.ValidationError(f'不支持的图片格式，支持格式: {", ".join(allowed_formats)}')
        except Exception:
            raise serializers.ValidationError('无效的图片文件')
        
        return value

class BatchCompressionSerializer(serializers.Serializer):
    """批量压缩序列化器"""
    
    image_ids = serializers.ListField(
        child=serializers.UUIDField(),
        min_length=1,
        help_text='图片ID列表'
    )
    quality = serializers.IntegerField(
        min_value=1,
        max_value=100,
        default=80,
        help_text='压缩质量(1-100)'
    )
    format = serializers.ChoiceField(
        choices=['WEBP', 'JPEG', 'PNG'],
        default='WEBP',
        help_text='输出格式'
    )


class TagSerializer(serializers.ModelSerializer):
    """标签序列化器"""
    
    class Meta:
        model = None  # 将在导入时设置
        fields = ['id', 'name', 'usage_count', 'created_at']
        read_only_fields = ['id', 'usage_count', 'created_at']
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # 动态导入Tag模型以避免循环导入
        if self.Meta.model is None:
            from apps.common.models import Tag
            self.Meta.model = Tag


class SearchHistorySerializer(serializers.ModelSerializer):
    """搜索历史序列化器"""
    
    class Meta:
        model = None  # 将在导入时设置
        fields = ['id', 'keyword', 'search_type', 'search_time']
        read_only_fields = ['id', 'search_time']
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if self.Meta.model is None:
            from apps.common.models import SearchHistory
            self.Meta.model = SearchHistory


class HotKeywordSerializer(serializers.ModelSerializer):
    """热门搜索词序列化器"""
    
    class Meta:
        model = None  # 将在导入时设置
        fields = ['id', 'keyword', 'count', 'trend', 'last_updated']
        read_only_fields = ['id', 'count', 'trend', 'last_updated']
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if self.Meta.model is None:
            from apps.common.models import HotKeyword
            self.Meta.model = HotKeyword
