from django.db.models import Q
from django.conf import settings
from django.db import connection
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .models import Tag
from .serializers import (
    TagSerializer, BlogSearchSerializer, QuestionSearchSerializer, 
    UserSearchSerializer
)
from .response_utils import APIResponse
from .pagination import StandardPagination
from apps.admin_panel.serializers import PublicAnnouncementSerializer
from apps.blogs.models import BlogPost
from apps.qa.models import Question
from apps.users.models import User
from apps.admin_panel.models import Announcement

# 检查是否使用PostgreSQL
USE_POSTGRES_SEARCH = 'postgresql' in settings.DATABASES['default']['ENGINE']

if USE_POSTGRES_SEARCH:
    from django.contrib.postgres.search import SearchVector, SearchQuery, SearchRank


@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    """
    健康检查端点
    
    GET /api/v1/health/
    
    检查服务状态：
    - 数据库连接状态
    - Redis连接状态
    - 服务整体状态
    
    返回格式：
    {
        "code": 200,
        "message": "success",
        "data": {
            "status": "healthy",
            "database": "connected",
            "redis": "connected",
            "timestamp": "2026-01-12T10:00:00Z"
        }
    }
    """
    from django.utils import timezone
    from django.core.cache import cache
    
    health_status = {
        'status': 'healthy',
        'database': 'unknown',
        'redis': 'unknown',
        'timestamp': timezone.now().isoformat()
    }
    
    # 检查数据库连接
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
        health_status['database'] = 'connected'
    except Exception as e:
        health_status['database'] = f'error: {str(e)}'
        health_status['status'] = 'unhealthy'
    
    # 检查Redis连接
    try:
        cache.set('health_check', 'ok', 10)
        if cache.get('health_check') == 'ok':
            health_status['redis'] = 'connected'
        else:
            health_status['redis'] = 'error: cache test failed'
            health_status['status'] = 'unhealthy'
    except Exception as e:
        health_status['redis'] = f'error: {str(e)}'
        health_status['status'] = 'unhealthy'
    
    # 根据健康状态返回不同的HTTP状态码
    http_status = status.HTTP_200_OK if health_status['status'] == 'healthy' else status.HTTP_503_SERVICE_UNAVAILABLE
    
    return Response({
        'code': 200 if health_status['status'] == 'healthy' else 503,
        'message': 'success' if health_status['status'] == 'healthy' else 'service unhealthy',
        'data': health_status
    }, status=http_status)


@api_view(['GET'])
@permission_classes([AllowAny])
def search_global(request):
    """
    全局搜索接口
    
    查询参数：
    - q: 搜索关键词（必需）
    - type: 搜索类型 (blog/question/user/all，默认all)
    - tag: 标签过滤（可选）
    - date_from: 开始日期 (YYYY-MM-DD，可选)
    - date_to: 结束日期 (YYYY-MM-DD，可选)
    - page: 页码（单类型搜索时使用）
    - page_size: 每页数量（单类型搜索时使用）
    
    响应格式：
    - 单类型搜索：返回分页数据
    - 多类型搜索：返回每种类型的前5条数据
    """
    query = request.GET.get('q', '').strip()
    search_type = request.GET.get('type', 'all')
    tag_name = request.GET.get('tag', '').strip()
    date_from = request.GET.get('date_from')
    date_to = request.GET.get('date_to')
    
    # 验证搜索关键词
    if not query and not tag_name:
        return APIResponse.error(
            message='请提供搜索关键词或标签',
            code=400
        )
    
    # 验证搜索类型
    valid_types = ['all', 'blog', 'question', 'user']
    if search_type not in valid_types:
        return APIResponse.error(
            message=f'无效的搜索类型，支持的类型：{", ".join(valid_types)}',
            code=400
        )
    
    # 单类型搜索（带分页）
    if search_type != 'all':
        if search_type == 'blog':
            queryset = search_blogs(query, tag_name, date_from, date_to)
            serializer_class = BlogSearchSerializer
        elif search_type == 'question':
            queryset = search_questions(query, tag_name, date_from, date_to)
            serializer_class = QuestionSearchSerializer
        elif search_type == 'user':
            queryset = search_users(query, date_from, date_to)
            serializer_class = UserSearchSerializer
        
        # 使用标准分页器
        paginator = StandardPagination()
        page = paginator.paginate_queryset(queryset, request)
        
        if page is not None:
            serializer = serializer_class(page, many=True)
            return paginator.get_paginated_response(serializer.data)
        
        # 如果没有分页（数据量小），直接返回
        serializer = serializer_class(queryset, many=True)
        return APIResponse.success(data={
            'items': serializer.data,
            'total': queryset.count()
        })
    
    # 多类型搜索（不分页，返回前5条）
    blog_results = search_blogs(query, tag_name, date_from, date_to)
    question_results = search_questions(query, tag_name, date_from, date_to)
    user_results = search_users(query, date_from, date_to)
    
    return APIResponse.success(data={
        'blogs': BlogSearchSerializer(blog_results[:5], many=True).data,
        'questions': QuestionSearchSerializer(question_results[:5], many=True).data,
        'users': UserSearchSerializer(user_results[:5], many=True).data,
        'total': {
            'blogs': blog_results.count(),
            'questions': question_results.count(),
            'users': user_results.count()
        }
    })


def search_blogs(query, tag_name=None, date_from=None, date_to=None):
    """搜索博客"""
    queryset = BlogPost.objects.filter(status='published').select_related('author').prefetch_related('tags__tag')
    
    # 关键词搜索
    if query:
        if USE_POSTGRES_SEARCH:
            # 使用PostgreSQL全文搜索
            search_vector = SearchVector('title', weight='A') + SearchVector('summary', weight='B') + SearchVector('content_markdown', weight='C')
            search_query = SearchQuery(query)
            queryset = queryset.annotate(
                search=search_vector,
                rank=SearchRank(search_vector, search_query)
            ).filter(search=search_query).order_by('-rank', '-published_at')
        else:
            # 使用简单的LIKE搜索（SQLite兼容）
            queryset = queryset.filter(
                Q(title__icontains=query) |
                Q(summary__icontains=query) |
                Q(content_markdown__icontains=query)
            ).order_by('-published_at')
    else:
        queryset = queryset.order_by('-published_at')
    
    # 标签过滤
    if tag_name:
        queryset = queryset.filter(tags__tag__name__icontains=tag_name)
    
    # 日期过滤
    if date_from:
        queryset = queryset.filter(published_at__date__gte=date_from)
    if date_to:
        queryset = queryset.filter(published_at__date__lte=date_to)
    
    return queryset.distinct()


def search_questions(query, tag_name=None, date_from=None, date_to=None):
    """搜索问题"""
    queryset = Question.objects.filter(status='active').select_related('author').prefetch_related('tags__tag')
    
    # 关键词搜索
    if query:
        if USE_POSTGRES_SEARCH:
            # 使用PostgreSQL全文搜索
            search_vector = SearchVector('title', weight='A') + SearchVector('content_markdown', weight='B')
            search_query = SearchQuery(query)
            queryset = queryset.annotate(
                search=search_vector,
                rank=SearchRank(search_vector, search_query)
            ).filter(search=search_query).order_by('-rank', '-created_at')
        else:
            # 使用简单的LIKE搜索（SQLite兼容）
            queryset = queryset.filter(
                Q(title__icontains=query) |
                Q(content_markdown__icontains=query)
            ).order_by('-created_at')
    else:
        queryset = queryset.order_by('-created_at')
    
    # 标签过滤
    if tag_name:
        queryset = queryset.filter(tags__tag__name__icontains=tag_name)
    
    # 日期过滤
    if date_from:
        queryset = queryset.filter(created_at__date__gte=date_from)
    if date_to:
        queryset = queryset.filter(created_at__date__lte=date_to)
    
    return queryset.distinct()


def search_users(query, date_from=None, date_to=None):
    """搜索用户"""
    queryset = User.objects.filter(status='active')
    
    # 关键词搜索
    if query:
        queryset = queryset.filter(
            Q(username__icontains=query) |
            Q(nickname__icontains=query) |
            Q(bio__icontains=query)
        ).order_by('username')
    else:
        queryset = queryset.order_by('-created_at')
    
    # 日期过滤
    if date_from:
        queryset = queryset.filter(created_at__date__gte=date_from)
    if date_to:
        queryset = queryset.filter(created_at__date__lte=date_to)
    
    return queryset


@api_view(['GET'])
@permission_classes([AllowAny])
def tag_list(request):
    """
    获取标签列表
    
    查询参数：
    - q: 搜索关键词
    - limit: 返回数量限制 (默认50)
    """
    query = request.GET.get('q', '').strip()
    limit = int(request.GET.get('limit', 50))
    
    queryset = Tag.objects.all()
    
    if query:
        queryset = queryset.filter(name__icontains=query)
    
    # 按使用次数和名称排序
    queryset = queryset.order_by('-usage_count', 'name')[:limit]
    
    serializer = TagSerializer(queryset, many=True)
    
    return Response({
        'code': 200,
        'message': 'success',
        'data': {
            'items': serializer.data,
            'total': queryset.count()
        }
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def tag_detail(request, tag_id):
    """
    获取标签详情
    """
    try:
        tag = Tag.objects.get(id=tag_id)
    except Tag.DoesNotExist:
        return Response({
            'code': 404,
            'message': '标签不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    
    # 获取相关内容
    blog_count = tag.blog_posts.filter(blog_post__status='published').count()
    question_count = tag.questions.filter(question__status='active').count()
    
    serializer = TagSerializer(tag)
    data = serializer.data
    data.update({
        'blog_count': blog_count,
        'question_count': question_count,
        'total_content': blog_count + question_count
    })
    
    return Response({
        'code': 200,
        'message': 'success',
        'data': data
    })
    serializer = TagSerializer(tag)
    return Response({
        'code': 200,
        'message': 'success',
        'data': serializer.data
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def public_announcements(request):
    """
    获取有效公告接口（公开）
    
    GET /api/v1/announcements
    
    返回当前有效的公告列表
    检查时间范围和发布状态
    """
    try:
        from django.utils import timezone
        now = timezone.now()
        
        # 查询已发布且在有效期内的公告
        queryset = Announcement.objects.filter(status='published')
        
        # 过滤时间范围
        # 如果设置了开始时间，必须已经开始
        # 如果设置了结束时间，必须还未结束
        queryset = queryset.filter(
            Q(start_time__isnull=True) | Q(start_time__lte=now)
        ).filter(
            Q(end_time__isnull=True) | Q(end_time__gte=now)
        )
        
        # 按创建时间倒序排列
        queryset = queryset.order_by('-created_at')
        
        # 序列化数据
        serializer = PublicAnnouncementSerializer(queryset, many=True)
        
        return Response({
            'code': 200,
            'message': '获取公告列表成功',
            'data': serializer.data
        })
        
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取公告列表失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([AllowAny])
def get_hot_blogs(request):
    """
    获取热门博客接口（带缓存）
    
    GET /api/v1/hot-blogs
    
    查询参数：
    - limit: 数量限制（默认10，最大50）
    
    返回热门博客列表（按浏览量排序）
    """
    from apps.common.cache_utils import HotBlogsCache
    from apps.blogs.serializers import BlogPostListSerializer
    from apps.common.query_optimization import optimize_blog_list
    
    # 获取参数
    try:
        limit = int(request.GET.get('limit', 10))
        if limit < 1 or limit > 50:
            limit = 10
    except ValueError:
        limit = 10
    
    # 尝试从缓存获取
    cached_blogs = HotBlogsCache.get(limit)
    if cached_blogs is not None:
        return Response({
            'code': 200,
            'message': 'success',
            'data': cached_blogs,
            'cached': True
        })
    
    # 缓存未命中，从数据库查询
    queryset = BlogPost.objects.filter(status='published')
    queryset = optimize_blog_list(queryset)
    queryset = queryset.order_by('-view_count', '-published_at')[:limit]
    
    serializer = BlogPostListSerializer(queryset, many=True)
    data = serializer.data
    
    # 缓存结果
    HotBlogsCache.set(data, limit)
    
    return Response({
        'code': 200,
        'message': 'success',
        'data': data,
        'cached': False
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def get_hot_tags(request):
    """
    获取热门标签接口（带缓存）
    
    GET /api/v1/hot-tags
    
    查询参数：
    - limit: 数量限制（默认20，最大100）
    
    返回热门标签列表（按使用次数排序）
    """
    from apps.common.cache_utils import HotTagsCache
    
    # 获取参数
    try:
        limit = int(request.GET.get('limit', 20))
        if limit < 1 or limit > 100:
            limit = 20
    except ValueError:
        limit = 20
    
    # 尝试从缓存获取
    cached_tags = HotTagsCache.get(limit)
    if cached_tags is not None:
        return Response({
            'code': 200,
            'message': 'success',
            'data': cached_tags,
            'cached': True
        })
    
    # 缓存未命中，从数据库查询
    tags = Tag.objects.all().order_by('-usage_count')[:limit]
    serializer = TagSerializer(tags, many=True)
    data = serializer.data
    
    # 缓存结果
    HotTagsCache.set(data, limit)
    
    return Response({
        'code': 200,
        'message': 'success',
        'data': data,
        'cached': False
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def get_recommended_columns(request):
    """
    获取推荐专栏接口（带缓存）
    
    GET /api/v1/recommended-columns
    
    查询参数：
    - limit: 数量限制（默认10，最大50）
    
    返回推荐专栏列表
    """
    from apps.common.cache_utils import RecommendedColumnsCache
    from apps.columns.models import Column
    from apps.columns.serializers import ColumnListSerializer
    from apps.common.query_optimization import optimize_column_list
    
    # 获取参数
    try:
        limit = int(request.GET.get('limit', 10))
        if limit < 1 or limit > 50:
            limit = 10
    except ValueError:
        limit = 10
    
    # 尝试从缓存获取
    cached_columns = RecommendedColumnsCache.get(limit)
    if cached_columns is not None:
        return Response({
            'code': 200,
            'message': 'success',
            'data': cached_columns,
            'cached': True
        })
    
    # 缓存未命中，从数据库查询
    queryset = Column.objects.filter(status='active', is_recommended=True)
    queryset = optimize_column_list(queryset)
    queryset = queryset.order_by('-subscriber_count', '-created_at')[:limit]
    
    serializer = ColumnListSerializer(queryset, many=True)
    data = serializer.data
    
    # 缓存结果
    RecommendedColumnsCache.set(data, limit)
    
    return Response({
        'code': 200,
        'message': 'success',
        'data': data,
        'cached': False
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def get_statistics_overview(request):
    """
    获取网站统计概览接口（公开）
    
    GET /api/v1/statistics/overview
    
    返回网站的基本统计数据：
    - 总用户数
    - 总博客数
    - 总问题数
    - 总专栏数
    """
    from apps.columns.models import Column
    
    try:
        # 统计各类数据
        total_users = User.objects.filter(status='active').count()
        total_blogs = BlogPost.objects.filter(status='published').count()
        total_questions = Question.objects.filter(status='active').count()
        total_columns = Column.objects.filter(status='active').count()
        
        return Response({
            'code': 200,
            'message': 'success',
            'data': {
                'total_users': total_users,
                'total_blogs': total_blogs,
                'total_questions': total_questions,
                'total_columns': total_columns,
            }
        })
        
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取统计数据失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)




@api_view(['GET'])
@permission_classes([AllowAny])
def search_suggestions(request):
    """
    搜索建议接口
    
    查询参数：
    - q: 搜索关键词前缀（必需，至少2个字符）
    
    响应：返回最多10条搜索建议
    """
    query = request.GET.get('q', '').strip()
    
    if not query or len(query) < 2:
        return APIResponse.success(data={'suggestions': []})
    
    suggestions = []
    
    # 从博客标题中获取建议
    blog_titles = BlogPost.objects.filter(
        status='published',
        title__icontains=query
    ).values_list('title', flat=True)[:5]
    
    for title in blog_titles:
        suggestions.append({
            'text': title,
            'type': 'blog',
            'count': 0
        })
    
    # 从问题标题中获取建议
    question_titles = Question.objects.filter(
        status='active',
        title__icontains=query
    ).values_list('title', flat=True)[:5]
    
    for title in question_titles:
        suggestions.append({
            'text': title,
            'type': 'question',
            'count': 0
        })
    
    # 从标签中获取建议
    tags = Tag.objects.filter(
        name__icontains=query
    ).order_by('-usage_count')[:5]
    
    for tag in tags:
        suggestions.append({
            'text': tag.name,
            'type': 'tag',
            'count': tag.usage_count
        })
    
    # 去重并限制数量
    seen = set()
    unique_suggestions = []
    for item in suggestions:
        if item['text'] not in seen:
            seen.add(item['text'])
            unique_suggestions.append(item)
            if len(unique_suggestions) >= 10:
                break
    
    return APIResponse.success(data={'suggestions': unique_suggestions})


@api_view(['GET'])
@permission_classes([AllowAny])
def hot_keywords(request):
    """
    热门搜索词接口
    
    响应：返回最多10个热门搜索词
    """
    # 获取热门标签作为热门搜索词
    hot_tags = Tag.objects.filter(
        usage_count__gt=0
    ).order_by('-usage_count')[:10]
    
    keywords = []
    for tag in hot_tags:
        keywords.append({
            'keyword': tag.name,
            'count': tag.usage_count,
            'trend': 'stable'  # 可以根据实际情况计算趋势
        })
    
    return APIResponse.success(data={'items': keywords})


@api_view(['GET'])
@permission_classes([AllowAny])
def search_history(request):
    """
    获取搜索历史（前端使用localStorage，此接口预留）
    """
    # 如果用户已登录，可以从数据库获取
    # 目前返回空数据，由前端localStorage管理
    return APIResponse.success(data={'items': []})


@api_view(['DELETE'])
@permission_classes([AllowAny])
def delete_search_history(request, history_id):
    """
    删除单条搜索历史（前端使用localStorage，此接口预留）
    """
    return APIResponse.success(data={'success': True})


@api_view(['DELETE'])
@permission_classes([AllowAny])
def clear_search_history(request):
    """
    清空搜索历史（前端使用localStorage，此接口预留）
    """
    return APIResponse.success(data={'success': True})
