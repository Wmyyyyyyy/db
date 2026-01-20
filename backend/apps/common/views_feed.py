"""
首页信息流视图
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from django.db.models import Q, Count, F
from datetime import timedelta
from django.utils import timezone

from apps.blogs.models import BlogPost
from apps.blogs.serializers import BlogPostListSerializer
from apps.qa.models import Question
from apps.qa.serializers import QuestionListSerializer
from apps.dynamics.models import Dynamic
from apps.dynamics.serializers import DynamicSerializer
from apps.common.pagination import StandardPagination
from apps.common.response_utils import APIResponse


@api_view(['GET'])
@permission_classes([AllowAny])
def home_feed(request):
    """
    首页信息流
    
    支持的tab:
    - recommend: 推荐内容（默认）
    - latest: 最新内容
    - hot: 热门内容
    - following: 关注的人的内容（需要登录）
    """
    tab = request.GET.get('tab', 'recommend')
    
    # 根据tab获取不同的内容
    if tab == 'recommend':
        items = get_recommend_feed(request)
    elif tab == 'latest':
        items = get_latest_feed(request)
    elif tab == 'hot':
        items = get_hot_feed(request)
    elif tab == 'following':
        if not request.user.is_authenticated:
            return APIResponse.error(message='请先登录', code=401)
        items = get_following_feed(request)
    else:
        return APIResponse.error(message='不支持的tab类型', code=400)
    
    # 分页
    paginator = StandardPagination()
    page = paginator.paginate_queryset(items, request)
    
    # 序列化
    serialized_items = []
    for item in page:
        if item['type'] == 'blog':
            serializer = BlogPostListSerializer(item['object'])
        elif item['type'] == 'question':
            serializer = QuestionListSerializer(item['object'])
        elif item['type'] == 'dynamic':
            serializer = DynamicSerializer(item['object'])
        else:
            continue
        
        data = serializer.data
        data['content_type'] = item['type']  # 添加内容类型标识
        serialized_items.append(data)
    
    return paginator.get_paginated_response(serialized_items)


def get_recommend_feed(request):
    """
    获取推荐内容
    混合博客、问答、动态，按照一定算法排序
    """
    items = []
    
    # 获取最近7天的内容
    week_ago = timezone.now() - timedelta(days=7)
    
    # 博客（权重：浏览量 * 0.5 + 收藏数 * 0.5）
    # 注意：BlogPost模型中没有like_count字段，使用collection_count代替
    blogs = BlogPost.objects.filter(
        status='published',
        created_at__gte=week_ago
    ).annotate(
        score=F('view_count') * 0.5 + F('collection_count') * 0.5
    ).order_by('-score', '-created_at')[:20]
    
    for blog in blogs:
        items.append({
            'type': 'blog',
            'object': blog,
            'created_at': blog.created_at,
            'score': float(blog.score) if hasattr(blog, 'score') else 0
        })
    
    # 问答（权重：浏览量 * 0.3 + 回答数 * 0.5 + 收藏数 * 0.2）
    # 注意：Question模型中没有like_count字段，使用collection_count代替
    questions = Question.objects.filter(
        status='active',
        created_at__gte=week_ago
    ).annotate(
        score=F('view_count') * 0.3 + F('answer_count') * 0.5 + F('collection_count') * 0.2
    ).order_by('-score', '-created_at')[:10]
    
    for question in questions:
        items.append({
            'type': 'question',
            'object': question,
            'created_at': question.created_at,
            'score': float(question.score) if hasattr(question, 'score') else 0
        })
    
    # 动态（权重：点赞数 * 0.6 + 评论数 * 0.4）
    # Dynamic模型有like_count和comment_count字段
    dynamics = Dynamic.objects.filter(
        created_at__gte=week_ago
    ).annotate(
        score=F('like_count') * 0.6 + F('comment_count') * 0.4
    ).order_by('-score', '-created_at')[:10]
    
    for dynamic in dynamics:
        items.append({
            'type': 'dynamic',
            'object': dynamic,
            'created_at': dynamic.created_at,
            'score': float(dynamic.score) if hasattr(dynamic, 'score') else 0
        })
    
    # 按分数和时间排序
    items.sort(key=lambda x: (x['score'], x['created_at']), reverse=True)
    
    return items


def get_latest_feed(request):
    """
    获取最新内容
    按时间倒序
    """
    items = []
    
    # 博客
    blogs = BlogPost.objects.filter(status='published').order_by('-created_at')[:30]
    for blog in blogs:
        items.append({
            'type': 'blog',
            'object': blog,
            'created_at': blog.created_at,
            'score': 0
        })
    
    # 问答
    questions = Question.objects.filter(status='active').order_by('-created_at')[:20]
    for question in questions:
        items.append({
            'type': 'question',
            'object': question,
            'created_at': question.created_at,
            'score': 0
        })
    
    # 动态
    dynamics = Dynamic.objects.all().order_by('-created_at')[:20]
    for dynamic in dynamics:
        items.append({
            'type': 'dynamic',
            'object': dynamic,
            'created_at': dynamic.created_at,
            'score': 0
        })
    
    # 按时间排序
    items.sort(key=lambda x: x['created_at'], reverse=True)
    
    return items


def get_hot_feed(request):
    """
    获取热门内容
    按热度排序（最近7天）
    """
    items = []
    week_ago = timezone.now() - timedelta(days=7)
    
    # 博客（按浏览量和收藏数）
    blogs = BlogPost.objects.filter(
        status='published',
        created_at__gte=week_ago
    ).order_by('-view_count', '-collection_count')[:20]
    
    for blog in blogs:
        items.append({
            'type': 'blog',
            'object': blog,
            'created_at': blog.created_at,
            'score': blog.view_count
        })
    
    # 问答（按回答数和浏览量）
    questions = Question.objects.filter(
        status='active',
        created_at__gte=week_ago
    ).order_by('-answer_count', '-view_count')[:10]
    
    for question in questions:
        items.append({
            'type': 'question',
            'object': question,
            'created_at': question.created_at,
            'score': question.answer_count
        })
    
    # 动态（按点赞数）
    dynamics = Dynamic.objects.filter(
        created_at__gte=week_ago
    ).order_by('-like_count', '-created_at')[:10]
    
    for dynamic in dynamics:
        items.append({
            'type': 'dynamic',
            'object': dynamic,
            'created_at': dynamic.created_at,
            'score': dynamic.like_count
        })
    
    # 按分数排序
    items.sort(key=lambda x: x['score'], reverse=True)
    
    return items


def get_following_feed(request):
    """
    获取关注的人的内容
    需要登录
    """
    from apps.interactions.models import Follow
    
    items = []
    
    # 获取关注的用户ID列表
    following_ids = Follow.objects.filter(
        follower=request.user
    ).values_list('following_id', flat=True)
    
    if not following_ids:
        return items
    
    # 博客
    blogs = BlogPost.objects.filter(
        status='published',
        author_id__in=following_ids
    ).order_by('-created_at')[:30]
    
    for blog in blogs:
        items.append({
            'type': 'blog',
            'object': blog,
            'created_at': blog.created_at,
            'score': 0
        })
    
    # 问答
    questions = Question.objects.filter(
        status='active',
        author_id__in=following_ids
    ).order_by('-created_at')[:20]
    
    for question in questions:
        items.append({
            'type': 'question',
            'object': question,
            'created_at': question.created_at,
            'score': 0
        })
    
    # 动态
    dynamics = Dynamic.objects.filter(
        user_id__in=following_ids
    ).order_by('-created_at')[:20]
    
    for dynamic in dynamics:
        items.append({
            'type': 'dynamic',
            'object': dynamic,
            'created_at': dynamic.created_at,
            'score': 0
        })
    
    # 按时间排序
    items.sort(key=lambda x: x['created_at'], reverse=True)
    
    return items
