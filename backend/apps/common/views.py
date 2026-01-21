"""
公共视图 - 图片处理相关API
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.core.files.storage import default_storage
from django.conf import settings
import os
import logging

from .models import CompressedImage, ImageCompressionSettings
from .image_utils import ImageUploadHandler, ImageProcessor
from .serializers import CompressedImageSerializer, ImageCompressionSettingsSerializer
from .response_utils import APIResponse

logger = logging.getLogger(__name__)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_and_compress_image(request):
    """
    上传并压缩图片
    """
    try:
        # 检查文件
        if 'image' not in request.FILES:
            return APIResponse.error(message='请选择图片文件', code=400)
        
        image_file = request.FILES['image']
        image_type = request.data.get('type', 'general')
        generate_sizes = request.data.get('generate_sizes', 'true').lower() == 'true'
        
        # 处理图片上传
        results = ImageUploadHandler.process_upload(
            image_file=image_file,
            upload_type=image_type,
            generate_sizes=generate_sizes
        )
        
        # 保存到数据库
        compressed_image = CompressedImage.objects.create(
            name=image_file.name,
            image_type=image_type,
            original_image=image_file,
            original_size=image_file.size,
            original_width=results['original_info']['width'],
            original_height=results['original_info']['height'],
            original_format=results['original_info']['format'],
            uploader=request.user,
            status='processing'
        )
        
        # 保存压缩图片
        if results['compressed']:
            compressed_path = default_storage.save(
                f"compressed/{compressed_image.id}.webp",
                results['compressed']
            )
            compressed_image.compressed_image = compressed_path
            compressed_image.compressed_size = results['compressed'].size
        
        # 保存多尺寸图片
        size_variants = {}
        for size_name, size_file in results['sizes'].items():
            size_path = default_storage.save(
                f"sizes/{compressed_image.id}_{size_name}.webp",
                size_file
            )
            size_variants[size_name] = default_storage.url(size_path)
        
        compressed_image.size_variants = size_variants
        compressed_image.status = 'completed'
        compressed_image.save()
        
        # 返回结果
        serializer = CompressedImageSerializer(compressed_image)
        return APIResponse.success(
            data=serializer.data,
            message='图片上传并压缩成功'
        )
        
    except ValueError as e:
        return APIResponse.error(message=str(e), code=400)
    except Exception as e:
        logger.error(f"图片上传压缩失败: {str(e)}")
        return APIResponse.error(message='图片处理失败', code=500)

@api_view(['GET'])
def get_compressed_images(request):
    """
    获取压缩图片列表
    """
    try:
        image_type = request.GET.get('type')
        status_filter = request.GET.get('status')
        
        queryset = CompressedImage.objects.all()
        
        if image_type:
            queryset = queryset.filter(image_type=image_type)
        
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        
        # 只返回当前用户的图片（如果已登录）
        if request.user.is_authenticated:
            queryset = queryset.filter(uploader=request.user)
        
        serializer = CompressedImageSerializer(queryset, many=True)
        return APIResponse.success(data={'items': serializer.data})
        
    except Exception as e:
        logger.error(f"获取压缩图片列表失败: {str(e)}")
        return APIResponse.error(message='获取图片列表失败', code=500)

@api_view(['GET'])
def get_compressed_image_detail(request, image_id):
    """
    获取压缩图片详情
    """
    try:
        compressed_image = CompressedImage.objects.get(id=image_id)
        
        # 权限检查
        if request.user.is_authenticated and compressed_image.uploader != request.user:
            if not request.user.is_staff:
                return APIResponse.forbidden(message='无权限访问此图片')
        
        serializer = CompressedImageSerializer(compressed_image)
        return APIResponse.success(data=serializer.data)
        
    except CompressedImage.DoesNotExist:
        return APIResponse.not_found(message='图片不存在')
    except Exception as e:
        logger.error(f"获取压缩图片详情失败: {str(e)}")
        return APIResponse.error(message='获取图片详情失败', code=500)

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_compressed_image(request, image_id):
    """
    删除压缩图片
    """
    try:
        compressed_image = CompressedImage.objects.get(id=image_id)
        
        # 权限检查
        if compressed_image.uploader != request.user and not request.user.is_staff:
            return APIResponse.forbidden(message='无权限删除此图片')
        
        # 删除文件
        if compressed_image.original_image:
            default_storage.delete(compressed_image.original_image.name)
        
        if compressed_image.compressed_image:
            default_storage.delete(compressed_image.compressed_image.name)
        
        # 删除多尺寸文件
        for size_url in compressed_image.size_variants.values():
            if size_url:
                # 从URL提取文件路径
                file_path = size_url.replace(settings.MEDIA_URL, '')
                default_storage.delete(file_path)
        
        compressed_image.delete()
        
        return APIResponse.success(
            data={'success': True, 'affected_id': str(image_id)},
            message='图片删除成功'
        )
        
    except CompressedImage.DoesNotExist:
        return APIResponse.not_found(message='图片不存在')
    except Exception as e:
        logger.error(f"删除压缩图片失败: {str(e)}")
        return APIResponse.error(message='删除图片失败', code=500)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def batch_compress_images(request):
    """
    批量压缩图片
    """
    try:
        image_ids = request.data.get('image_ids', [])
        quality = request.data.get('quality', 80)
        
        if not image_ids:
            return APIResponse.error(message='请选择要压缩的图片', code=400)
        
        results = []
        
        for image_id in image_ids:
            try:
                compressed_image = CompressedImage.objects.get(id=image_id)
                
                # 权限检查
                if compressed_image.uploader != request.user and not request.user.is_staff:
                    continue
                
                # 重新压缩
                if compressed_image.original_image:
                    compressed_result = ImageProcessor.compress_image(
                        compressed_image.original_image,
                        quality=quality,
                        format='WEBP'
                    )
                    
                    # 保存新的压缩图片
                    compressed_path = default_storage.save(
                        f"compressed/{compressed_image.id}_new.webp",
                        compressed_result
                    )
                    
                    # 删除旧文件
                    if compressed_image.compressed_image:
                        default_storage.delete(compressed_image.compressed_image.name)
                    
                    compressed_image.compressed_image = compressed_path
                    compressed_image.compressed_size = compressed_result.size
                    compressed_image.status = 'completed'
                    compressed_image.save()
                    
                    results.append({
                        'id': str(compressed_image.id),
                        'name': compressed_image.name,
                        'success': True
                    })
                
            except CompressedImage.DoesNotExist:
                results.append({
                    'id': image_id,
                    'success': False,
                    'error': '图片不存在'
                })
            except Exception as e:
                results.append({
                    'id': image_id,
                    'success': False,
                    'error': str(e)
                })
        
        return APIResponse.success(
            data={'results': results},
            message=f'批量压缩完成，成功处理 {len([r for r in results if r["success"]])} 张图片'
        )
        
    except Exception as e:
        logger.error(f"批量压缩图片失败: {str(e)}")
        return APIResponse.error(message='批量压缩失败', code=500)

@api_view(['GET'])
def get_compression_settings(request):
    """
    获取压缩设置列表
    """
    try:
        settings_list = ImageCompressionSettings.objects.filter(is_active=True)
        serializer = ImageCompressionSettingsSerializer(settings_list, many=True)
        return APIResponse.success(data={'items': serializer.data})
        
    except Exception as e:
        logger.error(f"获取压缩设置失败: {str(e)}")
        return APIResponse.error(message='获取压缩设置失败', code=500)

@api_view(['GET'])
def get_image_statistics(request):
    """
    获取图片统计信息
    """
    try:
        # 基础统计
        total_images = CompressedImage.objects.count()
        completed_images = CompressedImage.objects.filter(status='completed').count()
        
        # 按类型统计
        type_stats = {}
        for image_type, display_name in CompressedImage.IMAGE_TYPES:
            count = CompressedImage.objects.filter(image_type=image_type).count()
            type_stats[image_type] = {
                'name': display_name,
                'count': count
            }
        
        # 压缩效果统计
        completed_images_qs = CompressedImage.objects.filter(
            status='completed',
            original_size__gt=0,
            compressed_size__gt=0
        )
        
        total_original_size = sum(img.original_size for img in completed_images_qs)
        total_compressed_size = sum(img.compressed_size for img in completed_images_qs)
        
        average_compression = 0
        if total_original_size > 0:
            average_compression = round(
                (1 - total_compressed_size / total_original_size) * 100, 2
            )
        
        return APIResponse.success(data={
            'total_images': total_images,
            'completed_images': completed_images,
            'type_statistics': type_stats,
            'compression_statistics': {
                'total_original_size_mb': round(total_original_size / (1024 * 1024), 2),
                'total_compressed_size_mb': round(total_compressed_size / (1024 * 1024), 2),
                'space_saved_mb': round((total_original_size - total_compressed_size) / (1024 * 1024), 2),
                'average_compression_percentage': average_compression
            }
        })
        
    except Exception as e:
        logger.error(f"获取图片统计失败: {str(e)}")
        return APIResponse.error(message='获取统计信息失败', code=500)