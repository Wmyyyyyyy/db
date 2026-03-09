"""
系统专栏管理视图
仅供管理员使用
"""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAdminUser
from django.shortcuts import get_object_or_404
from django.db.models import Q, F, Sum, Count, Avg
from django.utils import timezone
from datetime import timedelta

from .models import Column
from .serializers import (
    ColumnListSerializer,
    ColumnDetailSerializer,
    ColumnCreateSerializer,
    ColumnUpdateSerializer
)
from apps.common.pagination import StandardPagination
from apps.blogs.models import BlogPost
from apps.interactions.models import Like


class SystemColumnListView(APIView):
    """
    系统专栏列表视图
    仅管理员可访问
    """
    permission_classes = [IsAdminUser]

    def get(self, request):
        """
        获取系统专栏列表
        """
        try:
            # 查询系统专栏
            queryset = Column.objects.filter(
                is_system=True,
                status='active'
            ).order_by('-created_at')

            # 分页
            paginator = StandardPagination()
            page = paginator.paginate_queryset(queryset, request)

            if page is not None:
                serializer = ColumnListSerializer(
                    page, many=True, context={'request': request})
                return paginator.get_paginated_response(serializer.data)

            # 如果没有分页，返回所有数据
            serializer = ColumnListSerializer(
                queryset, many=True, context={'request': request})
            return Response({
                'code': 200,
                'message': 'success',
                'data': {
                    'items': serializer.data,
                    'total': queryset.count()
                }
            })

        except Exception as e:
            import traceback
            print(f'获取系统专栏列表失败: {str(e)}')
            print(traceback.format_exc())
            return Response({
                'code': 500,
                'message': f'获取系统专栏列表失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class SystemColumnCreateView(APIView):
    """
    创建系统专栏视图
    仅管理员可访问
    """
    permission_classes = [IsAdminUser]

    def post(self, request):
        """
        创建系统专栏
        """
        serializer = ColumnCreateSerializer(
            data=request.data,
            context={'request': request}
        )

        if serializer.is_valid():
            # 创建系统专栏
            column_data = serializer.validated_data
            column_data['is_system'] = True
            column_data['is_recommended'] = True
            column_data['author'] = None  # 系统专栏没有作者

            column = Column.objects.create(**column_data)

            # 返回详情
            detail_serializer = ColumnDetailSerializer(
                column,
                context={'request': request}
            )

            return Response({
                'code': 201,
                'message': '系统专栏创建成功',
                'data': detail_serializer.data
            }, status=status.HTTP_201_CREATED)

        return Response({
            'code': 400,
            'message': '数据验证失败',
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class SystemColumnUpdateView(APIView):
    """
    更新系统专栏视图
    仅管理员可访问
    """
    permission_classes = [IsAdminUser]

    def put(self, request, column_id):
        """
        更新系统专栏
        """
        # 获取系统专栏
        column = get_object_or_404(
            Column,
            id=column_id,
            is_system=True,
            status='active'
        )

        # 更新系统专栏
        serializer = ColumnUpdateSerializer(
            column,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()

            # 返回详情
            detail_serializer = ColumnDetailSerializer(
                column,
                context={'request': request}
            )

            return Response({
                'code': 200,
                'message': '系统专栏更新成功',
                'data': detail_serializer.data
            })

        return Response({
            'code': 400,
            'message': serializer.errors,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class SystemColumnStatsView(APIView):
    """
    系统专栏统计视图
    仅管理员可访问
    """
    permission_classes = [IsAdminUser]

    def get(self, request, column_id):
        """
        获取系统专栏统计信息
        """
        # 获取系统专栏
        column = get_object_or_404(
            Column,
            id=column_id,
            is_system=True,
            status='active'
        )

        # 计算统计数据
        try:
            # 获取专栏文章
            blog_posts = BlogPost.objects.filter(
                column=column,
                status='published'
            )

            # 基础统计
            total_posts = blog_posts.count()
            total_views = blog_posts.aggregate(total=Sum('view_count'))['total'] or 0
            total_likes = blog_posts.aggregate(total=Sum('like_count'))['total'] or 0
            total_comments = blog_posts.aggregate(total=Sum('comment_count'))['total'] or 0

            # 近期活动统计（最近30天）
            thirty_days_ago = timezone.now() - timedelta(days=30)
            recent_posts = blog_posts.filter(published_at__gte=thirty_days_ago).count()

            # 平均互动率
            avg_engagement = 0
            if total_posts > 0 and total_views > 0:
                avg_engagement = ((total_likes + total_comments) / total_views) * 100

            stats = {
                'column_id': column.id,
                'column_name': column.name,
                'post_count': total_posts,
                'subscriber_count': column.subscriber_count,
                'view_count': total_views,
                'total_likes': total_likes,
                'total_comments': total_comments,
                'recent_posts_30d': recent_posts,
                'avg_engagement_rate': round(avg_engagement, 2),
                'quality_score': column.quality_score,
                'last_activity_at': column.last_activity_at,
            }

            return Response({
                'code': 200,
                'message': 'success',
                'data': stats
            })

        except Exception as e:
            import traceback
            print(f'获取系统专栏统计失败: {str(e)}')
            print(traceback.format_exc())
            return Response({
                'code': 500,
                'message': f'获取系统专栏统计失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class SystemColumnAnalyticsView(APIView):
    """
    系统专栏分析视图
    仅管理员可访问
    """
    permission_classes = [IsAdminUser]

    def get(self, request, column_id):
        """
        获取系统专栏详细分析数据
        """
        # 获取系统专栏
        column = get_object_or_404(
            Column,
            id=column_id,
            is_system=True,
            status='active'
        )

        try:
            # 获取专栏文章
            blog_posts = BlogPost.objects.filter(
                column=column,
                status='published'
            )

            # 时间序列数据（按月份分组）
            from django.db.models.functions import TruncMonth

            monthly_stats = blog_posts.annotate(
                month=TruncMonth('published_at')
            ).values('month').annotate(
                post_count=Count('id'),
                total_views=Sum('view_count'),
                total_likes=Sum('like_count'),
                total_comments=Sum('comment_count')
            ).order_by('month')

            # 热门文章
            top_posts = blog_posts.order_by('-view_count')[:10].values(
                'id', 'title', 'view_count', 'like_count', 'comment_count'
            )

            # 作者贡献统计
            author_stats = blog_posts.values(
                'author__id', 'author__username', 'author__nickname'
            ).annotate(
                post_count=Count('id'),
                total_views=Sum('view_count'),
                avg_views=Avg('view_count')
            ).order_by('-post_count')[:10]

            analytics = {
                'column_id': column.id,
                'column_name': column.name,
                'monthly_stats': list(monthly_stats),
                'top_posts': list(top_posts),
                'author_stats': list(author_stats),
                'summary': {
                    'total_authors': blog_posts.values('author').distinct().count(),
                    'avg_views_per_post': blog_posts.aggregate(avg=Avg('view_count'))['avg'] or 0,
                    'avg_likes_per_post': blog_posts.aggregate(avg=Avg('like_count'))['avg'] or 0,
                    'avg_comments_per_post': blog_posts.aggregate(avg=Avg('comment_count'))['avg'] or 0,
                }
            }

            return Response({
                'code': 200,
                'message': 'success',
                'data': analytics
            })

        except Exception as e:
            import traceback
            print(f'获取系统专栏分析失败: {str(e)}')
            print(traceback.format_exc())
            return Response({
                'code': 500,
                'message': f'获取系统专栏分析失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class SystemColumnDashboardView(APIView):
    """
    系统专栏仪表板视图
    仅管理员可访问
    """
    permission_classes = [IsAdminUser]

    def get(self, request):
        """
        获取所有系统专栏的仪表板数据
        """
        try:
            # 获取所有系统专栏
            system_columns = Column.objects.filter(
                is_system=True,
                status='active'
            )

            dashboard_data = []

            for column in system_columns:
                # 获取专栏文章
                blog_posts = BlogPost.objects.filter(
                    column=column,
                    status='published'
                )

                # 基础统计
                total_posts = blog_posts.count()
                total_views = blog_posts.aggregate(total=Sum('view_count'))['total'] or 0
                total_likes = blog_posts.aggregate(total=Sum('like_count'))['total'] or 0
                total_comments = blog_posts.aggregate(total=Sum('comment_count'))['total'] or 0

                # 近期活动（最近7天）
                seven_days_ago = timezone.now() - timedelta(days=7)
                recent_posts = blog_posts.filter(published_at__gte=seven_days_ago).count()

                # 计算质量分数（简化版）
                quality_score = 0
                if total_posts > 0:
                    # 基于互动率和更新频率的简单评分
                    engagement_rate = ((total_likes + total_comments) / max(total_views, 1)) * 100
                    recency_score = min(recent_posts * 10, 100)  # 最近7天每篇10分，最多100分
                    activity_score = min(column.subscriber_count / 10, 100)  # 每10个订阅1分，最多100分

                    quality_score = round((engagement_rate + recency_score + activity_score) / 3, 1)

                dashboard_data.append({
                    'id': column.id,
                    'name': column.name,
                    'post_count': total_posts,
                    'subscriber_count': column.subscriber_count,
                    'view_count': total_views,
                    'total_likes': total_likes,
                    'total_comments': total_comments,
                    'recent_posts_7d': recent_posts,
                    'quality_score': quality_score,
                    'last_activity_at': column.last_activity_at,
                })

            # 总体统计
            total_stats = {
                'total_columns': system_columns.count(),
                'total_posts': sum(item['post_count'] for item in dashboard_data),
                'total_subscribers': sum(item['subscriber_count'] for item in dashboard_data),
                'total_views': sum(item['view_count'] for item in dashboard_data),
                'avg_quality_score': round(sum(item['quality_score'] for item in dashboard_data) / max(len(dashboard_data), 1), 1),
            }

            return Response({
                'code': 200,
                'message': 'success',
                'data': {
                    'dashboard': dashboard_data,
                    'total_stats': total_stats,
                }
            })

        except Exception as e:
            import traceback
            print(f'获取系统专栏仪表板失败: {str(e)}')
            print(traceback.format_exc())
            return Response({
                'code': 500,
                'message': f'获取系统专栏仪表板失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)