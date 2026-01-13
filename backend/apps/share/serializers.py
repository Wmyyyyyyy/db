from rest_framework import serializers
from .models import ShareRecord


class ShareRecordSerializer(serializers.ModelSerializer):
    """分享记录序列化器"""
    
    class Meta:
        model = ShareRecord
        fields = ['id', 'content_type', 'content_id', 'platform', 'created_at']
        read_only_fields = ['id', 'created_at']


class ShareInfoSerializer(serializers.Serializer):
    """分享信息序列化器"""
    title = serializers.CharField()
    description = serializers.CharField()
    image = serializers.CharField(allow_blank=True)
    url = serializers.CharField()
    share_count = serializers.IntegerField()
