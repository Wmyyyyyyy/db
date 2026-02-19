"""
专栏相关视图
"""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from django.db.models import Q

from .models import Column
from .serializers import (
    ColumnListSerializer,
    ColumnDetailSerializer,
    ColumnCreateSerializer,
    ColumnUpdateSerializer
)
from apps.users.authentication import JWTAuthentication
from apps.common.pagination import StandardPagination
from apps.interactions.models import ColumnSubscription
from apps.blogs.models import BlogPost
from apps.blogs.serializers import BlogPostListSerializer
from apps.common.query_optimization import optimize_column_list, optimize_column_detail, optimize_blog_list


class ColumnListView(APIView):
    """专栏列表视图"""
    
    authentication_classes = [JWTAuthentication]
    
    def get(self, request):
        """
        获取专栏列表
        
        查询参数:
            - page: 页码（默认1）
            - page_size: 每页数量（默认20）
            - sort: 排序方式（latest/popular，默认popular）
            - is_recommended: 是否只返回推荐专栏（true/false）
        """
        try:
            # 获取查询参数
            sort = request.query_params.get('sort', 'popular')
            is_recommended = request.query_params.get('is_recommended', '').lower() == 'true'
            
            # 查询专栏（只返回正常状态的）
            queryset = Column.objects.filter(status='active')
            
            # 推荐专栏过滤
            if is_recommended:
                queryset = queryset.filter(is_recommended=True)
            
            # 应用查询优化
            queryset = optimize_column_list(queryset)
            
            # 排序
            if sort == 'popular':
                queryset = queryset.order_by('-subscriber_count', '-created_at')
            else:  # latest
                queryset = queryset.order_by('-created_at')

            # 分页
            paginator = StandardPagination()
            page = paginator.paginate_queryset(queryset, request)
            
            if page is not None:
                # 序列化并返回，传递context
                serializer = ColumnListSerializer(page, many=True, context={'request': request})
                return paginator.get_paginated_response(serializer.data)
            
            # 如果没有分页，返回所有数据
            serializer = ColumnListSerializer(queryset, many=True, context={'request': request})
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
            print(f'获取专栏列表失败: {str(e)}')
            print(traceback.format_exc())
            return Response({
                'code': 500,
                'message': f'获取专栏列表失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    def post(self, request):
        """
        创建专栏
        
        请求体:
            - name: 专栏名称（必填）
            - description: 专栏描述（可选）
            - cover_image: 封面图URL（可选）
        """
        serializer = ColumnCreateSerializer(
            data=request.data,
            context={'request': request}
        )
        
        if serializer.is_valid():
            column = serializer.save()
            
            # 返回详情
            detail_serializer = ColumnDetailSerializer(
                column,
                context={'request': request}
            )
            
            return Response({
                'code': 201,
                'message': '专栏创建成功',
                'data': detail_serializer.data
            }, status=status.HTTP_201_CREATED)
        
        return Response({
            'code': 400,
            'message': '数据验证失败',
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class ColumnCreateView(APIView):
    """创建专栏视图"""
    
    authentication_classes = [JWTAuthentication]
    
    def post(self, request):
        """
        创建专栏
        
        请求体:
            - name: 专栏名称（必填）
            - description: 专栏描述（可选）
            - cover_image: 封面图URL（可选）
        """
        serializer = ColumnCreateSerializer(
            data=request.data,
            context={'request': request}
        )
        
        if serializer.is_valid():
            column = serializer.save()
            
            # 返回详情
            detail_serializer = ColumnDetailSerializer(
                column,
                context={'request': request}
            )
            
            return Response({
                'code': 201,
                'message': '专栏创建成功',
                'data': detail_serializer.data
            }, status=status.HTTP_201_CREATED)
        
        return Response({
            'code': 400,
            'message': serializer.errors,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class ColumnDetailView(APIView):
    """专栏详情视图"""
    
    authentication_classes = [JWTAuthentication]
    
    def get(self, request, column_id):
        """
        获取专栏详情
        
        路径参数:
            - column_id: 专栏ID
        """
        # 获取专栏
        column = get_object_or_404(
            Column.objects.select_related('author'),
            id=column_id,
            status='active'
        )
        
        # 序列化专栏信息
        serializer = ColumnDetailSerializer(
            column,
            context={'request': request}
        )
        
        return Response({
            'code': 200,
            'message': '获取成功',
            'data': serializer.data
        })
    
    def put(self, request, column_id):
        """
        更新专栏
        
        路径参数:
            - column_id: 专栏ID
        
        请求体:
            - name: 专栏名称（可选）
            - description: 专栏描述（可选）
            - cover_image: 封面图URL（可选）
        """
        # 获取专栏
        column = get_object_or_404(
            Column,
            id=column_id,
            status='active'
        )
        
        # 系统专栏不可修改
        if column.is_system:
            return Response({
                'code': 403,
                'message': '系统专栏不可修改'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # 验证权限（只有作者可以更新）
        if column.author != request.user:
            return Response({
                'code': 403,
                'message': '无权限操作'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # 更新专栏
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
                'message': '更新成功',
                'data': detail_serializer.data
            })
        
        return Response({
            'code': 400,
            'message': serializer.errors,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)
    
    def delete(self, request, column_id):
        """
        删除专栏
        
        路径参数:
            - column_id: 专栏ID
        """
        # 获取专栏
        column = get_object_or_404(
            Column,
            id=column_id,
            status='active'
        )
        
        # 系统专栏不可删除
        if column.is_system:
            return Response({
                'code': 403,
                'message': '系统专栏不可删除'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # 验证权限（只有作者可以删除）
        if column.author != request.user:
            return Response({
                'code': 403,
                'message': '无权限操作'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # 将专栏下的所有博客的column字段设为None
        BlogPost.objects.filter(column=column).update(column=None)
        
        # 软删除
        column.status = 'deleted'
        column.save()
        
        return Response({
            'code': 200,
            'message': '删除成功'
        })


class ColumnBlogsView(APIView):
    """专栏文章列表视图"""
    
    def get(self, request, column_id):
        """
        获取专栏的文章列表
        
        路径参数:
            - column_id: 专栏ID
        
        查询参数:
            - page: 页码（默认1）
            - page_size: 每页数量（默认20）
        """
        # 验证专栏存在
        column = get_object_or_404(
            Column,
            id=column_id,
            status='active'
        )
        
        # 查询专栏的文章（只返回已发布的）
        queryset = BlogPost.objects.filter(
            column=column,
            status='published'
        ).select_related('author').order_by('-published_at')
        
        # 分页
        paginator = StandardPagination()
        page = paginator.paginate_queryset(queryset, request)
        
        # 序列化并返回
        serializer = BlogPostListSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)


class ColumnSubscribeView(APIView):
    """订阅专栏视图"""
    
    authentication_classes = [JWTAuthentication]
    
    def post(self, request, column_id):
        """
        订阅专栏
        
        路径参数:
            - column_id: 专栏ID
        """
        from django.db.models import F
        
        # 获取专栏
        column = get_object_or_404(
            Column,
            id=column_id,
            status='active'
        )
        
        # 检查是否已订阅
        subscription, created = ColumnSubscription.objects.get_or_create(
            user=request.user,
            column=column
        )
        
        if not created:
            return Response({
                'code': 400,
                'message': '已经订阅过该专栏'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 更新订阅计数（使用F表达式避免并发问题）
        Column.objects.filter(id=column_id).update(subscriber_count=F('subscriber_count') + 1)
        
        return Response({
            'code': 200,
            'message': '订阅成功'
        })


class ColumnUnsubscribeView(APIView):
    """取消订阅专栏视图"""
    
    authentication_classes = [JWTAuthentication]
    
    def post(self, request, column_id):
        """
        取消订阅专栏
        
        路径参数:
            - column_id: 专栏ID
        """
        from django.db.models import F
        
        # 获取专栏
        column = get_object_or_404(
            Column,
            id=column_id,
            status='active'
        )
        
        # 查找订阅记录
        try:
            subscription = ColumnSubscription.objects.get(
                user=request.user,
                column=column
            )
        except ColumnSubscription.DoesNotExist:
            return Response({
                'code': 400,
                'message': '未订阅该专栏'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 删除订阅
        subscription.delete()
        
        # 更新订阅计数（使用F表达式避免并发问题，确保不会小于0）
        Column.objects.filter(id=column_id, subscriber_count__gt=0).update(
            subscriber_count=F('subscriber_count') - 1
        )
        
        return Response({
            'code': 200,
            'message': '取消订阅成功'
        })
