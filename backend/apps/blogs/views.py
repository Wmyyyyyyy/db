"""
博客相关视图
"""

from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.shortcuts import get_object_or_404
from apps.common.permissions import IsOwnerOrReadOnly, IsPublishedOrOwner
from django.utils import timezone
from django.db.models import Q, F, functions
from django.conf import settings

from .models import BlogPost
from .serializers import (
    BlogPostListSerializer,
    BlogPostDetailSerializer,
    BlogPostCreateSerializer,
    BlogPostUpdateSerializer
)
from apps.interactions.models import Like, Collection
from apps.interactions.serializers import LikeSerializer, CollectionSerializer
from apps.notifications.utils import create_like_notification
from apps.realtime.services import RealtimeService
from apps.common.pagination import StandardPagination
from django.db import transaction
from apps.common.models import Tag, BlogPostTag
from apps.dynamics.models import Dynamic
from apps.common.query_optimization import optimize_blog_list, optimize_blog_detail
from apps.common.cache_utils import HotBlogsCache, BlogDetailCache
from apps.common.sensitive_word_utils import (
    validate_with_warning,
    validate_sensitive_content,
    handle_force_publish,
    get_content_review_mode,
    validate_and_replace_enhanced,
    handle_sensitive_content_with_auto_replace
)


class BlogListCreateView(APIView):
    """
    博客列表和创建视图
    GET: 获取博客列表
    POST: 创建博客
    """

    def get_permissions(self):
        """根据请求方法设置权限"""
        if self.request.method == 'POST':
            return [IsAuthenticated()]
        return [AllowAny()]

    def get(self, request):
        """
        获取博客列表

        查询参数:
        - page: 页码（默认1）
        - page_size: 每页数量（默认20）
        - tag: 标签过滤
        - sort: 排序方式（latest/popular，默认latest）
        """
        try:
            # 基础查询：只返回已发布的文章
            queryset = BlogPost.objects.filter(status='published')

            # 应用查询优化
            queryset = optimize_blog_list(queryset)

            # 标签过滤
            tag_name = request.query_params.get('tag')
            if tag_name:
                # 通过标签名查找博客
                tag_ids = Tag.objects.filter(
                    name=tag_name).values_list('id', flat=True)
                blog_ids = BlogPostTag.objects.filter(
                    tag_id__in=tag_ids).values_list('blog_post_id', flat=True)
                queryset = queryset.filter(id__in=blog_ids)

            # 排序
            sort = request.query_params.get('sort', 'latest')
            if sort == 'popular':
                # 热门排序：先按浏览量，再按发布时间（空值使用创建时间）
                queryset = queryset.annotate(
                    effective_published_at=functions.Coalesce('published_at', 'created_at')
                ).order_by('-view_count', '-effective_published_at')
            else:  # latest
                # 最新排序：按发布时间（空值使用创建时间）
                queryset = queryset.annotate(
                    effective_published_at=functions.Coalesce('published_at', 'created_at')
                ).order_by('-effective_published_at')

            # 分页
            paginator = StandardPagination()
            page = paginator.paginate_queryset(queryset, request)

            if page is not None:
                serializer = BlogPostListSerializer(page, many=True, context={'request': request})
                # 直接返回分页响应（已经是Response对象）
                return paginator.get_paginated_response(serializer.data)

            serializer = BlogPostListSerializer(queryset, many=True, context={'request': request})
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
            print(f'获取博客列表失败: {str(e)}')
            print(traceback.format_exc())
            return Response({
                'code': 500,
                'message': f'获取博客列表失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def post(self, request):
        """
        创建博客

        请求体:
        - title: 标题（必填）
        - content_markdown: Markdown内容（必填）
        - summary: 摘要（可选）
        - cover_image: 封面图URL（可选）
        - column: 专栏ID（可选）
        - tags: 标签列表（可选）
        - force_publish: 是否强制发布（可选，默认false）
        """
        title = request.data.get('title', '')
        content_markdown = request.data.get('content_markdown', '')
        force_publish = request.data.get('force_publish', False)
        full_content = f"{title} {content_markdown}"

        # 检查是否启用自动替换敏感词功能
        auto_replace_enabled = getattr(settings, 'SENSITIVE_WORD_AUTO_REPLACE_ENABLED', False)

        # 分别处理标题和内容
        title_processed = title
        content_processed = content_markdown
        replacement_log_id = None
        replaced_words_info = []

        if auto_replace_enabled:
            # 处理标题
            title_result = handle_sensitive_content_with_auto_replace(
                content=title,
                user=request.user,
                content_type='blog_title',
                request=request,
                strategy='auto'
            )

            if title_result['is_blocked']:
                return Response({
                    'code': 400,
                    'message': '标题包含敏感词，无法发布',
                    'risk_level': 'HIGH',
                    'detected_words': title_result.get('replaced_words', []),
                    'can_force_publish': False
                }, status=status.HTTP_400_BAD_REQUEST)

            if title_result['replaced_words']:
                title_processed = title_result['processed_content']
                replaced_words_info.extend(title_result['replaced_words'])
                replacement_log_id = title_result.get('replacement_log_id')

            # 处理内容
            content_result = handle_sensitive_content_with_auto_replace(
                content=content_markdown,
                user=request.user,
                content_type='blog_content',
                request=request,
                strategy='auto'
            )

            if content_result['is_blocked']:
                return Response({
                    'code': 400,
                    'message': '内容包含敏感词，无法发布',
                    'risk_level': 'HIGH',
                    'detected_words': content_result.get('replaced_words', []),
                    'can_force_publish': False
                }, status=status.HTTP_400_BAD_REQUEST)

            if content_result['replaced_words']:
                content_processed = content_result['processed_content']
                replaced_words_info.extend(content_result['replaced_words'])
                # 如果有多个替换，使用最后一个日志ID（实际应该关联多个日志）
                replacement_log_id = content_result.get('replacement_log_id') or replacement_log_id

            # 如果有内容被替换，更新请求数据
            if replaced_words_info:
                # 创建修改后的请求数据副本
                modified_data = request.data.copy()
                modified_data['title'] = title_processed
                modified_data['content_markdown'] = content_processed
                # 使用修改后的数据
                request._full_data = modified_data

        # 无论是否启用自动替换，都进行最终的验证（用于警告模式）
        full_content_processed = f"{title_processed} {content_processed}"
        result = validate_with_warning(
            content=full_content_processed,
            user=request.user,
            content_type='blog',
            request=request
        )
        
        if result.should_block:
            return Response({
                'code': 400,
                'message': result.message,
                'risk_level': result.risk_level,
                'detected_words': result.detected_words,
                'can_force_publish': False
            }, status=status.HTTP_400_BAD_REQUEST)
        
        if result.should_warn and not force_publish:
            # 有敏感词但未强制发布，自动提交审核
            serializer = BlogPostCreateSerializer(
                data=request.data, context={'request': request})
            
            if serializer.is_valid():
                blog_post = serializer.save()
                # 手动更新状态
                blog_post.status = 'pending_review'
                blog_post.save(update_fields=['status'])
                
                # 发送审核通知
                from apps.common.sensitive_word_service import send_moderation_notification
                try:
                    send_moderation_notification(
                        content_object=blog_post,
                        user=request.user,
                        content_type='blog',
                        detected_words=result.detected_words,
                        risk_level=result.risk_level,
                        request=request
                    )
                except Exception as e:
                    print(f'Failed to send moderation notification: {e}')
                
                return Response({
                    'code': 201,
                    'message': '内容包含敏感词，已提交审核',
                    'risk_level': result.risk_level,
                    'detected_words': result.detected_words,
                    'can_force_publish': True,
                    'data': BlogPostDetailSerializer(blog_post, context={'request': request}).data,
                    'status': 'pending_review'
                }, status=status.HTTP_201_CREATED)
            
            return Response({
                'code': 400,
                'message': '内容包含敏感词，且数据验证失败',
                'risk_level': result.risk_level,
                'detected_words': result.detected_words,
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)
        
        serializer = BlogPostCreateSerializer(
            data=request.data, context={'request': request})

        if serializer.is_valid():
            if result.should_warn and force_publish:
                blog_post = serializer.save()
                blog_post.status = 'pending_review'
                blog_post.save(update_fields=['status'])
                admin_emails = getattr(settings, 'MODERATION_ADMIN_EMAILS', [])
                handle_force_publish(
                    content_object=blog_post,
                    user=request.user,
                    content_type='blog',
                    detected_words=result.detected_words,
                    request=request,
                    admin_emails=admin_emails
                )
                
                return Response({
                    'code': 201,
                    'message': '内容已提交，等待审核',
                    'data': BlogPostDetailSerializer(blog_post, context={'request': request}).data,
                    'status': 'pending_review'
                }, status=status.HTTP_201_CREATED)
            
            blog_post = serializer.save()

            # 如果博客关联了专栏且是已发布状态，更新专栏文章计数
            if blog_post.column and blog_post.status == 'published':
                blog_post.column.post_count = F('post_count') + 1
                blog_post.column.save(update_fields=['post_count'])

            # 如果博客是已发布状态，自动生成动态
            if blog_post.status == 'published':
                from apps.dynamics.views import create_dynamic_for_action
                try:
                    create_dynamic_for_action(
                        user=request.user,
                        action_type='blog',
                        content_object=blog_post,
                        content=f'发布了博客《{blog_post.title}》',
                        visibility='public'
                    )
                except Exception as e:
                    # 动态创建失败不影响博客创建
                    print(f'创建博客动态失败: {e}')

                # 如果博客关联了专栏，给专栏订阅者发送通知
                if blog_post.column:
                    from apps.notifications.utils import create_subscribe_notification
                    from apps.interactions.models import ColumnSubscription

                    try:
                        # 获取所有订阅者（排除作者自己）
                        subscribers = ColumnSubscription.objects.filter(
                            column=blog_post.column
                        ).exclude(user=request.user).select_related('user')

                        # 批量创建通知
                        for subscription in subscribers:
                            create_subscribe_notification(
                                recipient=subscription.user,
                                column_name=blog_post.column.name,
                                blog_title=blog_post.title,
                                blog_id=blog_post.id
                            )
                    except Exception as e:
                        print(f'创建订阅通知失败: {e}')

            # 返回详情
            detail_serializer = BlogPostDetailSerializer(
                blog_post, context={'request': request})
            return Response({
                'code': 201,
                'message': '博客创建成功',
                'data': detail_serializer.data
            }, status=status.HTTP_201_CREATED)

        return Response({
            'code': 400,
            'message': serializer.errors,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class BlogDetailView(APIView):
    """
    博客详情视图
    GET: 获取博客详情
    PUT: 更新博客
    DELETE: 删除博客
    """

    def get_permissions(self):
        """根据请求方法设置权限"""
        if self.request.method in ['PUT', 'DELETE']:
            return [IsAuthenticated(), IsOwnerOrReadOnly()]
        return [AllowAny()]

    def get_object(self, blog_id):
        """获取博客对象（带优化）"""
        try:
            queryset = BlogPost.objects.filter(id=blog_id)
            queryset = optimize_blog_detail(queryset)
            return queryset.first() or get_object_or_404(BlogPost, id=blog_id)
        except Exception as e:
            # 如果优化查询失败，回退到基本查询
            return get_object_or_404(BlogPost, id=blog_id)

    def get(self, request, blog_id):
        """
        获取博客详情

        自动增加浏览计数
        安全检查：
        1. 验证博客是否存在
        2. 检查是否有权限查看（已发布或作者本人）
        3. 防止SQL注入（使用ORM）
        """
        # 验证ID格式（防止注入）
        try:
            blog_id = int(blog_id)
        except (ValueError, TypeError):
            return Response({
                'code': 400,
                'message': '无效的博客ID'
            }, status=status.HTTP_400_BAD_REQUEST)

        # 获取博客对象
        try:
            blog_post = self.get_object(blog_id)

            # 权限检查：只有已发布的文章才能被访客查看
            if blog_post.status != 'published':
                # 如果是作者本人，可以查看
                if not (request.user and hasattr(request.user, 'is_authenticated') and request.user.is_authenticated and blog_post.author == request.user):
                    return Response({
                        'code': 404,
                        'message': '博客不存在'
                    }, status=status.HTTP_404_NOT_FOUND)

            # 增加浏览计数（使用F表达式避免竞态条件）
            BlogPost.objects.filter(id=blog_id).update(
                view_count=F('view_count') + 1)

            # 重新获取对象以获取更新后的view_count
            blog_post.refresh_from_db()

            serializer = BlogPostDetailSerializer(
                blog_post, context={'request': request})
            return Response({
                'code': 200,
                'message': 'success',
                'data': serializer.data
            })
        except Exception as e:
            # 记录错误日志
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"获取博客详情失败: {str(e)}", exc_info=True)

            return Response({
                'code': 500,
                'message': '服务器内部错误'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def put(self, request, blog_id):
        """
        更新博客

        只有作者可以更新
        """
        blog_post = self.get_object(blog_id)

        # 验证作者权限
        if blog_post.author != request.user:
            return Response({
                'code': 403,
                'message': '无权限修改此博客'
            }, status=status.HTTP_403_FORBIDDEN)

        title = request.data.get('title', blog_post.title)
        content_markdown = request.data.get('content_markdown', blog_post.content_markdown)
        full_content = f"{title} {content_markdown}"
        
        is_blocked, error_response = validate_sensitive_content(
            content=full_content,
            user=request.user,
            content_type='blog',
            content_id=blog_post.id,
            request=request
        )
        
        if is_blocked:
            return Response(error_response, status=status.HTTP_400_BAD_REQUEST)

        # 记录更新前的状态和专栏
        old_status = blog_post.status
        old_column = blog_post.column

        serializer = BlogPostUpdateSerializer(
            blog_post, data=request.data, partial=True, context={'request': request})

        if serializer.is_valid():
            blog_post = serializer.save()

            # 处理专栏文章计数变化
            new_column = blog_post.column
            if old_column != new_column:
                # 从旧专栏移除（如果是已发布状态）
                if old_column and old_status == 'published':
                    old_column.post_count = F('post_count') - 1
                    old_column.save(update_fields=['post_count'])

                # 添加到新专栏（如果是已发布状态）
                if new_column and blog_post.status == 'published':
                    new_column.post_count = F('post_count') + 1
                    new_column.save(update_fields=['post_count'])

            # 如果状态从草稿变为已发布
            if old_status != 'published' and blog_post.status == 'published':
                # 更新专栏计数
                if blog_post.column:
                    blog_post.column.post_count = F('post_count') + 1
                    blog_post.column.save(update_fields=['post_count'])

                # 生成动态
                from apps.dynamics.views import create_dynamic_for_action
                try:
                    create_dynamic_for_action(
                        user=request.user,
                        action_type='blog',
                        content_object=blog_post,
                        content=f'发布了博客《{blog_post.title}》',
                        visibility='public'
                    )
                except Exception as e:
                    print(f'创建博客动态失败: {e}')

                # 如果博客关联了专栏，给专栏订阅者发送通知
                if blog_post.column:
                    from apps.notifications.utils import create_subscribe_notification
                    from apps.interactions.models import ColumnSubscription

                    try:
                        # 获取所有订阅者（排除作者自己）
                        subscribers = ColumnSubscription.objects.filter(
                            column=blog_post.column
                        ).exclude(user=request.user).select_related('user')

                        # 批量创建通知
                        for subscription in subscribers:
                            create_subscribe_notification(
                                recipient=subscription.user,
                                column_name=blog_post.column.name,
                                blog_title=blog_post.title,
                                blog_id=blog_post.id
                            )
                    except Exception as e:
                        print(f'创建订阅通知失败: {e}')

            # 如果状态从已发布变为草稿或删除
            elif old_status == 'published' and blog_post.status != 'published':
                # 减少专栏计数
                if blog_post.column:
                    blog_post.column.post_count = F('post_count') - 1
                    blog_post.column.save(update_fields=['post_count'])

            # 返回详情
            detail_serializer = BlogPostDetailSerializer(
                blog_post, context={'request': request})
            return Response({
                'code': 200,
                'message': '博客更新成功',
                'data': detail_serializer.data
            })

        return Response({
            'code': 400,
            'message': '请求参数错误',
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, blog_id):
        """
        删除博客

        只有作者可以删除（软删除）
        """
        blog_post = self.get_object(blog_id)

        # 验证作者权限
        if blog_post.author != request.user:
            return Response({
                'code': 403,
                'message': '无权限删除此博客'
            }, status=status.HTTP_403_FORBIDDEN)

        # 如果博客是已发布状态且关联了专栏，减少专栏文章计数
        if blog_post.status == 'published' and blog_post.column:
            blog_post.column.post_count = F('post_count') - 1
            blog_post.column.save(update_fields=['post_count'])

        # 软删除：标记为deleted状态
        blog_post.status = 'deleted'
        blog_post.save()

        # 使热门博客缓存和详情缓存失效
        HotBlogsCache.invalidate()
        BlogDetailCache.invalidate(blog_id)

        return Response({
            'code': 200,
            'message': '博客删除成功'
        })


class BlogPublishView(APIView):
    """
    博客发布视图
    POST: 发布博客
    """

    permission_classes = [IsAuthenticated]

    def post(self, request, blog_id):
        """
        发布博客

        只有作者可以发布
        将草稿状态的博客发布为已发布状态
        """
        blog_post = get_object_or_404(BlogPost, id=blog_id)

        # 验证作者权限
        if blog_post.author != request.user:
            return Response({
                'code': 403,
                'message': '无权限发布此博客'
            }, status=status.HTTP_403_FORBIDDEN)

        # 检查当前状态
        if blog_post.status == 'published':
            return Response({
                'code': 400,
                'message': '博客已经是发布状态'
            }, status=status.HTTP_400_BAD_REQUEST)

        if blog_post.status == 'deleted':
            return Response({
                'code': 400,
                'message': '已删除的博客无法发布'
            }, status=status.HTTP_400_BAD_REQUEST)

        force_publish = request.data.get('force_publish', False)
        
        full_content = f"{blog_post.title} {blog_post.content_markdown}"
        result = validate_with_warning(
            content=full_content,
            user=request.user,
            content_type='blog',
            request=request
        )
        
        if result.should_block:
            return Response({
                'code': 400,
                'message': result.message,
                'risk_level': result.risk_level,
                'detected_words': result.detected_words,
                'can_force_publish': False
            }, status=status.HTTP_400_BAD_REQUEST)
        
        if result.should_warn and not force_publish:
            return Response({
                'code': 400,
                'message': result.message,
                'risk_level': result.risk_level,
                'detected_words': result.detected_words,
                'can_force_publish': True
            }, status=status.HTTP_400_BAD_REQUEST)

        # 获取内容审核模式配置
        review_mode = get_content_review_mode()

        # 更新状态
        if result.should_warn and force_publish:
            # 敏感词强制发布，进入待审核
            blog_post.status = 'pending_review'
            admin_emails = getattr(settings, 'MODERATION_ADMIN_EMAILS', [])
            handle_force_publish(
                content_object=blog_post,
                user=request.user,
                content_type='blog',
                detected_words=result.detected_words,
                request=request,
                admin_emails=admin_emails
            )
        elif review_mode == 'manual':
            # 人工审核模式，进入待审核
            blog_post.status = 'pending_review'
        else:
            # 自动发布模式，直接发布
            blog_post.status = 'published'
            blog_post.published_at = timezone.now()
        
        blog_post.save()

        # 使热门博客缓存失效
        HotBlogsCache.invalidate()

        # 创建动态记录
        from django.contrib.contenttypes.models import ContentType
        blog_content_type = ContentType.objects.get_for_model(BlogPost)
        
        if blog_post.status == 'published':
            Dynamic.objects.create(
                user=request.user,
                type='blog',
                content=f'发布了博客《{blog_post.title}》',
                content_type=blog_content_type,
                object_id=blog_post.id,
                visibility='public'
            )

        # 返回详情
        serializer = BlogPostDetailSerializer(
            blog_post, context={'request': request})
        return Response({
            'code': 200,
            'message': '博客发布成功' if blog_post.status == 'published' else '博客已提交，等待审核',
            'data': serializer.data
        })


class BlogLikeView(APIView):
    """
    博客点赞视图 (Toggle)
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, blog_id):
        blog = get_object_or_404(BlogPost, id=blog_id)

        with transaction.atomic():
            like = Like.objects.filter(
                user=request.user, content_type='blog', content_id=blog_id).first()

            if like:
                # 取消点赞
                like.delete()

                # 动态计算点赞数
                like_count = Like.objects.filter(
                    content_type='blog', content_id=blog_id).count()

                # 实时推送
                RealtimeService.update_like_count(
                    content_type='blog',
                    content_id=blog_id,
                    like_count=like_count,
                    user_data={
                        'id': request.user.id,
                        'username': request.user.username
                    }
                )

                return Response({
                    'code': 200,
                    'message': '取消点赞成功',
                    'data': {'is_liked': False, 'like_count': like_count}
                })
            else:
                # 创建点赞
                like = Like.objects.create(
                    user=request.user, content_type='blog', content_id=blog_id)

                # 动态计算点赞数
                like_count = Like.objects.filter(
                    content_type='blog', content_id=blog_id).count()

                # 创建通知
                if blog.author != request.user:
                    create_like_notification(
                        recipient=blog.author,
                        sender=request.user,
                        content_type='blog',
                        content_title=blog.title,
                        content_id=blog_id
                    )

                # 实时推送
                RealtimeService.update_like_count(
                    content_type='blog',
                    content_id=blog_id,
                    like_count=like_count,
                    user_data={
                        'id': request.user.id,
                        'username': request.user.username
                    }
                )

                return Response({
                    'code': 200,
                    'message': '点赞成功',
                    'data': {'is_liked': True, 'like_count': like_count}
                })


class BlogCollectView(APIView):
    """
    博客收藏视图 (Toggle)
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, blog_id):
        blog = get_object_or_404(BlogPost, id=blog_id)

        with transaction.atomic():
            collection = Collection.objects.filter(
                user=request.user, content_type='blog', content_id=blog_id).first()

            if collection:
                # 取消收藏
                collection.delete()
                BlogPost.objects.filter(id=blog_id).update(
                    collection_count=F('collection_count') - 1)
                blog.refresh_from_db()

                return Response({
                    'code': 200,
                    'message': '取消收藏成功',
                    'data': {'is_collected': False, 'collect_count': blog.collection_count}
                })
            else:
                # 创建收藏
                collection = Collection.objects.create(
                    user=request.user, content_type='blog', content_id=blog_id)
                BlogPost.objects.filter(id=blog_id).update(
                    collection_count=F('collection_count') + 1)
                blog.refresh_from_db()

                return Response({
                    'code': 200,
                    'message': '收藏成功',
                    'data': {'is_collected': True, 'collect_count': blog.collection_count}
                })
