"""
公共视图 - 图片处理相关API
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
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
        generate_sizes = request.data.get(
            'generate_sizes', 'true').lower() == 'true'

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
            from django.core.files.base import ContentFile
            # 使用统一的命名规则：compressed/{uuid}.webp
            compressed_filename = f"compressed/{compressed_image.id}.webp"
            # 直接保存文件内容
            compressed_image.compressed_image.save(
                compressed_filename,
                ContentFile(results['compressed'].read()),
                save=False  # 稍后统一保存
            )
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
                        default_storage.delete(
                            compressed_image.compressed_image.name)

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
        serializer = ImageCompressionSettingsSerializer(
            settings_list, many=True)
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
        completed_images = CompressedImage.objects.filter(
            status='completed').count()

        # 按类型统计
        type_stats = {}
        for image_type, display_name in CompressedImage.IMAGE_TYPES:
            count = CompressedImage.objects.filter(
                image_type=image_type).count()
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

        total_original_size = sum(
            img.original_size for img in completed_images_qs)
        total_compressed_size = sum(
            img.compressed_size for img in completed_images_qs)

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


@api_view(['GET'])
def get_announcements(request):
    """
    获取公告列表（公开接口）

    GET /api/v1/announcements/

    查询参数：
    - page: 页码（默认1）
    - page_size: 每页数量（默认10）

    返回：
    {
        "code": 200,
        "message": "success",
        "data": {
            "items": [
                {
                    "id": 1,
                    "title": "公告标题",
                    "content": "公告内容",
                    "type": "info",
                    "created_at": "2026-01-29T10:00:00Z"
                }
            ],
            "total": 10,
            "page": 1,
            "page_size": 10,
            "total_pages": 1
        }
    }
    """
    from apps.admin_panel.models import Announcement
    from apps.admin_panel.serializers import PublicAnnouncementSerializer
    from .pagination import StandardPagination
    from .cache_utils import AnnouncementsCache

    try:
        # 尝试从缓存获取
        cached_data = AnnouncementsCache.get()
        if cached_data:
            logger.info('从缓存获取公告列表')
            return APIResponse.success(data=cached_data)

        # 获取已发布的公告
        queryset = Announcement.objects.filter(
            status='published'
        ).order_by('-created_at')

        # 分页
        paginator = StandardPagination()
        page = paginator.paginate_queryset(queryset, request)

        if page is not None:
            serializer = PublicAnnouncementSerializer(page, many=True)
            response_data = paginator.get_paginated_response(
                serializer.data).data

            # 缓存结果
            AnnouncementsCache.set(response_data['data'])

            return Response(response_data)

        # 无分页
        serializer = PublicAnnouncementSerializer(queryset, many=True)
        data = {
            'items': serializer.data,
            'total': queryset.count()
        }

        # 缓存结果
        AnnouncementsCache.set(data)

        return APIResponse.success(data=data)

    except Exception as e:
        logger.error(f'获取公告列表失败: {str(e)}')
        return APIResponse.error(message='获取公告列表失败', code=500)


@api_view(['GET'])
def get_statistics_overview(request):
    """
    获取网站统计概览（公开接口）

    GET /api/v1/statistics/overview/

    返回：
    {
        "code": 200,
        "message": "success",
        "data": {
            "total_users": 1000,
            "total_blogs": 5000,
            "total_columns": 100,
            "total_views": 100000,
            "total_likes": 50000
        }
    }
    """
    from apps.users.models import User
    from apps.blogs.models import BlogPost
    from apps.columns.models import Column
    from django.db.models import Sum

    try:
        # 统计数据
        stats = {
            'total_users': User.objects.filter(status='active').count(),
            'total_blogs': BlogPost.objects.filter(status='published').count(),
            'total_columns': Column.objects.filter(status='active').count(),
        }

        # 统计总浏览量
        total_views = BlogPost.objects.filter(
            status='published'
        ).aggregate(total=Sum('view_count'))['total'] or 0

        # 统计总点赞数（从interactions应用）
        try:
            from apps.interactions.models import Like
            total_likes = Like.objects.filter(
                content_type='blog'
            ).count()
        except Exception:
            # 如果interactions应用不可用，返回0
            total_likes = 0

        stats['total_views'] = total_views
        stats['total_likes'] = total_likes

        return APIResponse.success(data=stats)

    except Exception as e:
        logger.error(f'获取统计数据失败: {str(e)}')
        return APIResponse.error(message='获取统计数据失败', code=500)


# ==================== 标签接口 ====================

@api_view(['GET'])
@permission_classes([AllowAny])
def get_tag_list(request):
    """
    获取标签列表（公开接口）

    GET /api/v1/tags/

    查询参数：
    - page: 页码（默认1）
    - page_size: 每页数量（默认20）
    - sort: 排序方式（popular: 按使用次数, name: 按名称）
    - search: 搜索关键词

    返回：
    {
        "code": 200,
        "message": "success",
        "data": {
            "items": [
                {
                    "id": 1,
                    "name": "Python",
                    "usage_count": 100,
                    "created_at": "2024-01-01T00:00:00Z"
                }
            ],
            "total": 100,
            "page": 1,
            "page_size": 20,
            "total_pages": 5
        }
    }
    """
    from apps.common.models import Tag
    from apps.common.serializers import TagSerializer
    from apps.common.pagination import StandardPagination

    try:
        # 获取查询参数
        sort = request.GET.get('sort', 'popular')
        search = request.GET.get('search', '').strip()

        # 构建查询
        queryset = Tag.objects.all()

        # 搜索
        if search:
            queryset = queryset.filter(name__icontains=search)

        # 排序
        if sort == 'name':
            queryset = queryset.order_by('name')
        else:  # popular
            queryset = queryset.order_by('-usage_count', 'name')

        # 分页
        paginator = StandardPagination()
        page = paginator.paginate_queryset(queryset, request)

        if page is not None:
            serializer = TagSerializer(page, many=True)
            return paginator.get_paginated_response(serializer.data)

        # 如果没有分页，返回所有数据
        serializer = TagSerializer(queryset, many=True)
        return APIResponse.success(data={
            'items': serializer.data,
            'total': queryset.count()
        })

    except Exception as e:
        logger.error(f'获取标签列表失败: {str(e)}', exc_info=True)
        return APIResponse.error(
            message='获取标签列表失败',
            code=500,
            http_status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
def get_tag_detail(request, tag_id):
    """
    获取标签详情（公开接口）

    GET /api/v1/tags/{tag_id}/

    返回：
    {
        "code": 200,
        "message": "success",
        "data": {
            "id": 1,
            "name": "Python",
            "usage_count": 100,
            "created_at": "2024-01-01T00:00:00Z",
            "total_content": 150
        }
    }
    """
    from apps.common.models import Tag, BlogPostTag
    from apps.common.serializers import TagSerializer

    try:
        # 获取标签
        tag = Tag.objects.get(id=tag_id)

        # 序列化
        serializer = TagSerializer(tag)
        data = serializer.data

        # 添加内容统计
        blog_count = BlogPostTag.objects.filter(tag=tag).count()
        data['total_content'] = blog_count
        data['blog_count'] = blog_count

        return APIResponse.success(data=data)

    except Tag.DoesNotExist:
        return APIResponse.not_found(message='标签不存在')
    except Exception as e:
        logger.error(f'获取标签详情失败: {str(e)}')
        return APIResponse.error(message='获取标签详情失败', code=500)


# ==================== 搜索接口 ====================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def search_global(request):
    """
    全局搜索和单类型搜索（需要登录）

    全局搜索: GET /api/v1/search/?q=关键词
    单类型搜索: GET /api/v1/search/?q=关键词&type=blog&page=1&page_size=20

    支持的类型: blog, column, user, dynamic
    支持的排序: relevance(相关度), time(时间), views(浏览量), likes(点赞数)
    """
    from django.db.models import Q
    from apps.common.search_cache import SearchCache

    try:
        query = request.GET.get('q', '').strip()
        search_type = request.GET.get('type', 'all')

        if not query:
            return APIResponse.error(message='请提供搜索关键词', code=400)

        if len(query) < 2:
            return APIResponse.error(message='搜索关键词至少2个字符', code=400)

        # 单类型搜索（带分页）
        if search_type != 'all':
            # 尝试从缓存获取
            page = int(request.GET.get('page', 1))
            page_size = int(request.GET.get('page_size', 20))
            sort = request.GET.get('sort', 'relevance')

            cached_result = SearchCache.get(
                query, search_type, page, page_size, sort)
            if cached_result:
                return Response(cached_result)

            # 执行搜索
            response = search_by_type(request, query, search_type)

            # 缓存结果
            if response.status_code == 200:
                SearchCache.set(query, response.data,
                                search_type, page, page_size, sort)

            return response

        # 全局搜索（不分页，返回每种类型前5条）
        # 尝试从缓存获取
        cached_result = SearchCache.get(query, 'all')
        if cached_result:
            return Response(cached_result)

        # 全局搜索（不分页，返回每种类型前5条）
        result = {
            'blogs': [],
            'columns': [],
            'users': [],
            'dynamics': [],
            'total': {
                'blogs': 0,
                'columns': 0,
                'users': 0,
                'dynamics': 0
            }
        }

        # 搜索博客
        try:
            from apps.blogs.models import BlogPost
            from apps.blogs.serializers import BlogPostListSerializer

            blogs = BlogPost.objects.filter(
                Q(title__icontains=query) |
                Q(content_markdown__icontains=query) |
                Q(summary__icontains=query),
                status='published'
            ).select_related('author').order_by('-created_at')[:5]

            result['blogs'] = BlogPostListSerializer(blogs, many=True).data
            result['total']['blogs'] = BlogPost.objects.filter(
                Q(title__icontains=query) |
                Q(content_markdown__icontains=query) |
                Q(summary__icontains=query),
                status='published'
            ).count()
        except Exception as e:
            logger.warning(f'搜索博客失败: {str(e)}')

        # 搜索专栏
        try:
            from apps.columns.models import Column
            from apps.columns.serializers import ColumnListSerializer

            columns = Column.objects.filter(
                Q(name__icontains=query) |
                Q(description__icontains=query),
                status='active'
            ).select_related('author').order_by('-created_at')[:5]

            result['columns'] = ColumnListSerializer(columns, many=True).data
            result['total']['columns'] = Column.objects.filter(
                Q(name__icontains=query) |
                Q(description__icontains=query),
                status='active'
            ).count()
        except Exception as e:
            logger.warning(f'搜索专栏失败: {str(e)}')

        # 搜索用户
        try:
            from apps.users.models import User
            from apps.users.serializers import UserPublicSerializer

            users = User.objects.filter(
                Q(username__icontains=query) |
                Q(bio__icontains=query),
                status='active'
            ).order_by('-created_at')[:5]

            result['users'] = UserPublicSerializer(users, many=True).data
            result['total']['users'] = User.objects.filter(
                Q(username__icontains=query) |
                Q(bio__icontains=query),
                status='active'
            ).count()
        except Exception as e:
            logger.warning(f'搜索用户失败: {str(e)}')

        # 搜索动态
        try:
            from apps.dynamics.models import Dynamic
            from apps.dynamics.serializers import DynamicSerializer

            # 构建动态查询
            dynamic_query = Q(content__icontains=query)

            # 如果用户已登录，包含自己的所有动态
            if hasattr(request.user, 'is_authenticated') and request.user.is_authenticated:
                dynamic_query &= (Q(visibility='public')
                                  | Q(user=request.user))
            else:
                dynamic_query &= Q(visibility='public')

            dynamics = Dynamic.objects.filter(
                dynamic_query
            ).select_related('user').order_by('-created_at')[:5]

            result['dynamics'] = DynamicSerializer(
                dynamics, many=True, context={'request': request}).data
            result['total']['dynamics'] = Dynamic.objects.filter(
                dynamic_query
            ).count()
        except Exception as e:
            logger.warning(f'搜索动态失败: {str(e)}')

        # 记录搜索历史（仅已认证用户）
        if hasattr(request.user, 'is_authenticated') and request.user.is_authenticated:
            save_search_history(request.user, query, 'all')

        # 构建响应
        response_data = {
            'code': 200,
            'message': 'success',
            'data': result
        }

        # 缓存结果
        SearchCache.set(query, response_data, 'all')

        # 返回结果
        return Response(response_data)

    except Exception as e:
        import traceback
        logger.error(f'全局搜索失败: {str(e)}')
        logger.error(f'详细错误: {traceback.format_exc()}')
        return APIResponse.error(message='搜索失败', code=500)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def search_by_type(request, query, search_type):
    """
    单类型搜索（带分页，需要登录）

    Args:
        request: 请求对象
        query: 搜索关键词
        search_type: 搜索类型 (blog, column, user, dynamic)
    """
    from django.db.models import Q
    from apps.common.pagination import StandardPagination

    try:
        # 获取排序参数
        sort = request.GET.get('sort', 'relevance')

        # 根据类型搜索
        if search_type == 'blog':
            from apps.blogs.models import BlogPost
            from apps.blogs.serializers import BlogPostListSerializer

            queryset = BlogPost.objects.filter(
                Q(title__icontains=query) |
                Q(content_markdown__icontains=query) |
                Q(summary__icontains=query),
                status='published'
            ).select_related('author')

            # 排序
            if sort == 'time':
                queryset = queryset.order_by('-created_at')
            elif sort == 'views':
                queryset = queryset.order_by('-view_count')
            elif sort == 'likes':
                queryset = queryset.order_by('-like_count')
            else:  # relevance
                queryset = queryset.order_by('-created_at')

            serializer_class = BlogPostListSerializer

        elif search_type == 'column':
            from apps.columns.models import Column
            from apps.columns.serializers import ColumnListSerializer

            queryset = Column.objects.filter(
                Q(name__icontains=query) |
                Q(description__icontains=query),
                status='active'
            ).select_related('author')

            # 排序
            if sort == 'time':
                queryset = queryset.order_by('-created_at')
            elif sort == 'subscribers':
                queryset = queryset.order_by('-subscriber_count')
            else:  # relevance
                queryset = queryset.order_by('-created_at')

            serializer_class = ColumnListSerializer

        elif search_type == 'user':
            from apps.users.models import User
            from apps.users.serializers import UserPublicSerializer

            queryset = User.objects.filter(
                Q(username__icontains=query) |
                Q(bio__icontains=query),
                status='active'
            )

            # 排序
            if sort == 'followers':
                queryset = queryset.order_by('-follower_count')
            else:  # relevance
                queryset = queryset.order_by('-created_at')

            serializer_class = UserPublicSerializer

        elif search_type == 'dynamic':
            from apps.dynamics.models import Dynamic
            from apps.dynamics.serializers import DynamicSerializer

            # 构建动态查询
            dynamic_query = Q(content__icontains=query)

            # 如果用户已登录，包含自己的所有动态
            if hasattr(request.user, 'is_authenticated') and request.user.is_authenticated:
                dynamic_query &= (Q(visibility='public')
                                  | Q(user=request.user))
            else:
                dynamic_query &= Q(visibility='public')

            queryset = Dynamic.objects.filter(
                dynamic_query
            ).select_related('user')

            # 排序
            if sort == 'time':
                queryset = queryset.order_by('-created_at')
            elif sort == 'likes':
                queryset = queryset.order_by('-like_count')
            else:  # relevance
                queryset = queryset.order_by('-created_at')

            serializer_class = DynamicSerializer

        else:
            return APIResponse.error(message='不支持的搜索类型', code=400)

        # 分页
        paginator = StandardPagination()
        page = paginator.paginate_queryset(queryset, request)
        serializer = serializer_class(
            page, many=True, context={'request': request})

        # 记录搜索历史
        if hasattr(request.user, 'is_authenticated') and request.user.is_authenticated:
            save_search_history(request.user, query, search_type)

        return paginator.get_paginated_response(serializer.data)

    except Exception as e:
        import traceback
        logger.error(f'单类型搜索失败: {str(e)}')
        logger.error(f'详细错误: {traceback.format_exc()}')
        return APIResponse.error(message='搜索失败', code=500)


@api_view(['GET'])
def get_hot_keywords(request):
    """
    获取热门搜索词（公开接口）

    GET /api/v1/search/hot-keywords/

    返回：
    {
        "code": 200,
        "message": "success",
        "data": {
            "items": [
                {
                    "keyword": "Python",
                    "count": 5000,
                    "trend": "up"
                }
            ]
        }
    }
    """
    from apps.common.models import HotKeyword
    from apps.common.serializers import HotKeywordSerializer
    from apps.common.search_cache import HotKeywordsCache

    try:
        # 尝试从缓存获取
        cached_result = HotKeywordsCache.get()
        if cached_result:
            return Response(cached_result)

        # 获取前10个热门搜索词
        hot_keywords = HotKeyword.objects.all()[:10]
        serializer = HotKeywordSerializer(hot_keywords, many=True)

        response_data = {
            'code': 200,
            'message': 'success',
            'data': {
                'items': serializer.data
            }
        }

        # 缓存结果
        HotKeywordsCache.set(response_data)

        return Response(response_data)

    except Exception as e:
        logger.error(f'获取热门搜索词失败: {str(e)}')
        return APIResponse.error(message='获取热门搜索词失败', code=500)


@api_view(['GET'])
def get_search_suggestions(request):
    """
    获取搜索建议（公开接口）

    GET /api/v1/search/suggestions/?q=关键词前缀

    返回：
    {
        "code": 200,
        "message": "success",
        "data": {
            "suggestions": [
                {
                    "text": "Python教程",
                    "type": "history",
                    "count": 0
                }
            ]
        }
    }
    """
    from apps.common.models import HotKeyword

    try:
        query = request.GET.get('q', '').strip()

        if not query or len(query) < 2:
            return APIResponse.success(data={'suggestions': []})

        suggestions = []

        # 只返回热门搜索
        hot_keywords = HotKeyword.objects.filter(
            keyword__icontains=query
        ).order_by('-count')[:10]

        for item in hot_keywords:
            suggestions.append({
                'text': item.keyword,
                'type': 'hot',
                'count': item.count
            })

        return APIResponse.success(data={'suggestions': suggestions})

    except Exception as e:
        import traceback
        logger.error(f'获取搜索建议失败: {str(e)}')
        logger.error(f'详细错误: {traceback.format_exc()}')
        return APIResponse.error(message='获取搜索建议失败', code=500)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_search_history(request):
    """
    获取搜索历史（需要认证）

    GET /api/v1/search/history/

    返回：
    {
        "code": 200,
        "message": "success",
        "data": {
            "items": [
                {
                    "id": 1,
                    "keyword": "Python教程",
                    "search_time": "2026-01-29T10:00:00Z"
                }
            ],
            "total": 20
        }
    }
    """
    from apps.common.models import SearchHistory
    from apps.common.serializers import SearchHistorySerializer

    try:
        # 获取用户搜索历史（最近50条）
        history = SearchHistory.objects.filter(
            user=request.user
        ).order_by('-search_time')[:50]

        serializer = SearchHistorySerializer(history, many=True)

        return APIResponse.success(data={
            'items': serializer.data,
            'total': history.count()
        })

    except Exception as e:
        logger.error(f'获取搜索历史失败: {str(e)}')
        return APIResponse.error(message='获取搜索历史失败', code=500)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def clear_search_history(request):
    """
    清空搜索历史（需要认证）

    DELETE /api/v1/search/history/clear/

    返回：
    {
        "code": 200,
        "message": "搜索历史已清空",
        "data": {
            "success": true,
            "deleted_count": 10
        }
    }
    """
    from apps.common.models import SearchHistory

    try:
        # 删除用户的所有搜索历史
        deleted_count, _ = SearchHistory.objects.filter(
            user=request.user).delete()

        return APIResponse.success(
            data={
                'success': True,
                'deleted_count': deleted_count
            },
            message='搜索历史已清空'
        )

    except Exception as e:
        logger.error(f'清空搜索历史失败: {str(e)}')
        return APIResponse.error(message='清空搜索历史失败', code=500)


def save_search_history(user, keyword, search_type='all'):
    """
    保存搜索历史

    Args:
        user: 用户对象
        keyword: 搜索关键词
        search_type: 搜索类型
    """
    from apps.common.models import SearchHistory, HotKeyword
    from django.utils import timezone

    try:
        # 检查是否已存在相同的搜索
        existing = SearchHistory.objects.filter(
            user=user,
            keyword=keyword,
            search_type=search_type
        ).first()

        if existing:
            # 更新时间
            existing.search_time = timezone.now()
            existing.save()
        else:
            # 创建新记录
            SearchHistory.objects.create(
                user=user,
                keyword=keyword,
                search_type=search_type
            )

        # 限制历史记录数量（保留最近50条）
        history_count = SearchHistory.objects.filter(user=user).count()
        if history_count > 50:
            old_records = SearchHistory.objects.filter(
                user=user).order_by('-search_time')[50:]
            SearchHistory.objects.filter(
                id__in=[r.id for r in old_records]).delete()

        # 更新热门搜索词
        hot_keyword, created = HotKeyword.objects.get_or_create(
            keyword=keyword)
        hot_keyword.count += 1
        hot_keyword.save()

    except Exception as e:
        logger.error(f'保存搜索历史失败: {str(e)}')
