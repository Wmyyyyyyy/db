"""
评论相关视图
"""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.db import transaction
from django.db.models import F
from django.shortcuts import get_object_or_404

from .models import Comment
from .serializers import CommentCreateSerializer, CommentSerializer, CommentListSerializer
from apps.users.authentication import JWTAuthentication
from apps.blogs.models import BlogPost
from apps.common.query_optimization import optimize_comment
from apps.interactions.models import Like
from apps.common.sensitive_word_utils import (
    validate_with_warning,
    handle_force_publish,
    get_content_review_mode
)
from django.conf import settings


class CommentCreateListView(APIView):
    """创建和获取评论列表"""
    
    authentication_classes = [JWTAuthentication]
    
    def post(self, request):
        """
        创建评论
        支持对博客、问题、答案的评论，以及嵌套回复
        """
        serializer = CommentCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response({
                'code': 400,
                'message': '参数验证失败',
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)
        
        validated_data = serializer.validated_data
        content_type = validated_data['content_type']
        content_id = validated_data['content_id']
        parent_id = validated_data.get('parent_id')
        reply_to_id = validated_data.get('reply_to_id')
        content = validated_data['content']
        force_publish = request.data.get('force_publish', False)
        
        result = validate_with_warning(
            content=content,
            user=request.user,
            content_type='comment',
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
        
        try:
            with transaction.atomic():
                # 获取内容审核模式配置
                review_mode = get_content_review_mode()

                # 确定评论状态
                if result.should_warn and force_publish:
                    # 敏感词强制发布，进入待审核
                    comment_status = 'pending_review'
                elif review_mode == 'manual':
                    # 人工审核模式，进入待审核
                    comment_status = 'pending_review'
                else:
                    # 自动发布模式，直接激活
                    comment_status = 'active'
                
                comment = Comment.objects.create(
                    author=request.user,
                    content_type=content_type,
                    content_id=content_id,
                    parent_id=parent_id,
                    reply_to_id=reply_to_id,
                    content=content,
                    status=comment_status
                )
                
                # 更新目标内容的评论计数
                content_author = None
                content_title = ''
                
                if content_type == 'blog':
                    BlogPost.objects.filter(id=content_id).update(
                        comment_count=F('comment_count') + 1
                    )
                    blog = BlogPost.objects.only(
                        'id', 'author', 'title', 'comment_count'
                    ).get(id=content_id)
                    content_author = blog.author
                    content_title = blog.title
                    
                    # 实时推送评论数更新
                    from apps.realtime.services import RealtimeService
                    RealtimeService.update_comment_count(
                        content_type='blog',
                        content_id=content_id,
                        comment_count=blog.comment_count,
                        latest_comment={
                            'id': comment.id,
                            'author': request.user.username,
                            'content': content[:100],
                            'created_at': comment.created_at.isoformat()
                        }
                    )
                
                # 创建通知
                from apps.notifications.utils import create_comment_notification, create_reply_notification
                
                if parent_id:
                    # 这是回复评论
                    try:
                        parent_comment = Comment.objects.get(id=parent_id)
                        if parent_comment.author.id != request.user.id:
                            create_reply_notification(
                                recipient=parent_comment.author,
                                sender=request.user,
                                comment_content=content,
                                content_type=content_type,
                                content_id=content_id
                            )
                    except Comment.DoesNotExist:
                        pass
                    except Exception as e:
                        print(f'创建回复通知失败: {e}')
                else:
                    # 这是评论内容
                    if content_author and content_author.id != request.user.id:
                        try:
                            create_comment_notification(
                                recipient=content_author,
                                sender=request.user,
                                content_type=content_type,
                                content_title=content_title,
                                content_id=content_id
                            )
                        except Exception as e:
                            print(f'创建评论通知失败: {e}')
                
                # 序列化返回
                response_serializer = CommentSerializer(comment, context={'include_replies': False, 'request': request})
                
                if result.should_warn and force_publish:
                    admin_emails = getattr(settings, 'MODERATION_ADMIN_EMAILS', [])
                    handle_force_publish(
                        content_object=comment,
                        user=request.user,
                        content_type='comment',
                        detected_words=result.detected_words,
                        request=request,
                        admin_emails=admin_emails
                    )
                    
                    return Response({
                        'code': 201,
                        'message': '评论已提交，等待审核',
                        'data': response_serializer.data
                    }, status=status.HTTP_201_CREATED)
                
                return Response({
                    'code': 201,
                    'message': '评论创建成功',
                    'data': response_serializer.data
                }, status=status.HTTP_201_CREATED)
        
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'创建评论失败: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    def get(self, request):
        """
        获取评论列表
        
        查询参数：
        - content_type: 内容类型（blog）
        - content_id: 内容ID
        - page: 页码（默认1）
        - page_size: 每页数量（默认20）
        """
        # 获取查询参数
        content_type = request.query_params.get('content_type')
        content_id = request.query_params.get('content_id')
        
        # 验证必需参数
        if not content_type or not content_id:
            return Response({
                'code': 400,
                'message': 'content_type和content_id参数不能为空'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 验证content_type（只支持blog）
        if content_type != 'blog':
            return Response({
                'code': 400,
                'message': 'content_type必须是blog'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 验证content_id
        try:
            content_id = int(content_id)
        except ValueError:
            return Response({
                'code': 400,
                'message': 'content_id必须是整数'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 获取分页参数
        try:
            page = int(request.query_params.get('page', 1))
            page_size = int(request.query_params.get('page_size', 20))
            
            if page < 1:
                page = 1
            if page_size < 1 or page_size > 100:
                page_size = 20
        except ValueError:
            return Response({
                'code': 400,
                'message': '分页参数必须是整数'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 查询评论（只查询顶级评论，即parent_id为空的评论）
        comments = Comment.objects.filter(
            content_type=content_type,
            content_id=content_id,
            parent_id__isnull=True,
            status='active'
        )
        
        # 应用查询优化
        comments = optimize_comment(comments).order_by('created_at')
        
        # 计算总数
        total = comments.count()
        
        # 分页
        start = (page - 1) * page_size
        end = start + page_size
        comments = comments[start:end]

        liked_comment_ids = None
        if request.user and hasattr(request.user, 'is_authenticated') and request.user.is_authenticated:
            liked_comment_ids = set(
                Like.objects.filter(
                    user=request.user,
                    content_type='comment',
                    content_id__in=Comment.objects.filter(
                        content_type=content_type,
                        content_id=content_id,
                        status='active'
                    ).values_list('id', flat=True)
                ).values_list('content_id', flat=True)
            )
        
        # 序列化
        serializer = CommentSerializer(
            comments, 
            many=True, 
            context={
                'include_replies': True,
                'request': request,
                'liked_comment_ids': liked_comment_ids,
            }  # 包含一级回复
        )
        
        return Response({
            'code': 200,
            'message': '获取评论列表成功',
            'data': {
                'items': serializer.data,
                'total': total,
                'page': page,
                'page_size': page_size,
                'total_pages': (total + page_size - 1) // page_size
            }
        }, status=status.HTTP_200_OK)


class CommentDeleteView(APIView):
    """删除评论"""
    
    authentication_classes = [JWTAuthentication]
    
    def delete(self, request, comment_id):
        """
        删除评论
        
        只有评论作者可以删除自己的评论
        如果评论有回复，则保持结构，只标记为已删除
        """
        # 获取评论
        comment = get_object_or_404(Comment, id=comment_id)
        
        # 验证权限（只有作者可以删除）
        if comment.author.id != request.user.id:
            return Response({
                'code': 403,
                'message': '无权删除此评论'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # 检查评论是否已删除
        if comment.status == 'deleted':
            return Response({
                'code': 400,
                'message': '评论已被删除'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            with transaction.atomic():
                # 标记为已删除
                comment.status = 'deleted'
                comment.save()
                
                # 更新目标内容的评论计数
                content_type = comment.content_type
                content_id = comment.content_id
                
                if content_type == 'blog':
                    BlogPost.objects.filter(
                        id=content_id,
                        comment_count__gt=0
                    ).update(comment_count=F('comment_count') - 1)
                
                return Response({
                    'code': 200,
                    'message': '评论删除成功'
                }, status=status.HTTP_200_OK)
        
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'删除评论失败: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)



class CommentLikeView(APIView):
    """评论点赞/取消点赞"""
    
    authentication_classes = [JWTAuthentication]
    
    def post(self, request, comment_id):
        """
        点赞或取消点赞评论
        
        如果已点赞则取消，如果未点赞则点赞
        """
        # 获取评论
        comment = get_object_or_404(Comment, id=comment_id, status='active')
        
        try:
            with transaction.atomic():
                # 检查是否已点赞
                like = Like.objects.filter(
                    user=request.user,
                    content_type='comment',
                    content_id=comment_id
                ).first()
                
                if like:
                    # 已点赞，取消点赞
                    like.delete()
                    
                    # 更新点赞计数
                    if comment.like_count > 0:
                        comment.like_count -= 1
                        comment.save()
                    
                    return Response({
                        'code': 200,
                        'message': '取消点赞成功',
                        'data': {
                            'is_liked': False,
                            'like_count': comment.like_count
                        }
                    }, status=status.HTTP_200_OK)
                else:
                    # 未点赞，添加点赞
                    Like.objects.create(
                        user=request.user,
                        content_type='comment',
                        content_id=comment_id
                    )
                    
                    # 更新点赞计数
                    comment.like_count += 1
                    comment.save()
                    
                    # 创建通知（如果不是给自己的评论点赞）
                    if comment.author.id != request.user.id:
                        try:
                            from apps.notifications.utils import create_like_notification
                            create_like_notification(
                                recipient=comment.author,
                                sender=request.user,
                                content_type='comment',
                                content_title=(comment.content[:30] or f'评论#{comment.id}'),
                                content_id=comment.content_id
                            )
                        except Exception as e:
                            print(f'创建点赞通知失败: {e}')
                    
                    return Response({
                        'code': 200,
                        'message': '点赞成功',
                        'data': {
                            'is_liked': True,
                            'like_count': comment.like_count
                        }
                    }, status=status.HTTP_200_OK)
        
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'操作失败: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
