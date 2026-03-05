from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from django.contrib.contenttypes.models import ContentType

from .models import Dynamic, DynamicComment, DynamicLike
from .serializers import DynamicSerializer, StatusDynamicSerializer, DynamicCommentSerializer
from apps.users.models import User
from apps.common.response_utils import APIResponse
from apps.common.pagination import StandardPagination
from apps.common.sensitive_word_utils import (
    validate_with_warning,
    handle_force_publish,
    get_content_review_mode
)
from django.conf import settings


@api_view(['GET'])
@permission_classes([IsAuthenticatedOrReadOnly])
def get_dynamic_feed(request):
    """
    获取动态流
    
    查询参数:
    - filter: 筛选类型 (following=关注的动态, all=全部动态)
    - type: 动态类型 (status, blog, comment, follow)
    - sort: 排序方式 (time=时间倒序, hot=热度)
    """
    filter_type = request.GET.get('filter', 'all')  # 默认显示全部
    dynamic_type = request.GET.get('type', '')  # 动态类型筛选
    sort_by = request.GET.get('sort', 'time')  # 排序方式
    
    # 添加日志（可选，用于调试）
    import logging
    logger = logging.getLogger(__name__)
    
    # 安全地检查用户认证状态
    is_authenticated = hasattr(request, 'user') and request.user and request.user.is_authenticated
    logger.info(f"Dynamic feed request: authenticated={is_authenticated}, filter={filter_type}, type={dynamic_type}, sort={sort_by}")
    
    # 根据筛选类型构建查询
    if filter_type == 'following':
        # 关注的人的动态（需要登录）
        if not is_authenticated:
            return APIResponse.error(
                message='请先登录后查看关注的动态',
                code=401,
                http_status=status.HTTP_401_UNAUTHORIZED
            )
        
        following_ids = list(request.user.following.values_list('id', flat=True))
        following_ids.append(request.user.id)  # 包含自己的动态
        
        queryset = Dynamic.objects.filter(
            user_id__in=following_ids,
            visibility__in=['public', 'followers']
        )
    else:
        # 全部公开动态（默认，无需登录）
        queryset = Dynamic.objects.filter(visibility='public')
    
    # 动态类型筛选
    if dynamic_type:
        queryset = queryset.filter(type=dynamic_type)
    
    # 排序
    if sort_by == 'hot':
        # 按热度排序（点赞数 + 评论数）
        queryset = queryset.order_by('-like_count', '-comment_count', '-created_at')
    else:
        # 按时间倒序（默认）
        queryset = queryset.order_by('-created_at')
    
    queryset = queryset.select_related('user').prefetch_related('comments__user')
    
    paginator = StandardPagination()
    page = paginator.paginate_queryset(queryset, request)
    serializer = DynamicSerializer(page, many=True, context={'request': request})
    return paginator.get_paginated_response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticatedOrReadOnly])
def get_user_dynamics(request, user_id):
    """获取用户的动态列表"""
    target_user = get_object_or_404(User, id=user_id)
    
    # 安全地检查用户认证状态
    is_authenticated = hasattr(request, 'user') and request.user and request.user.is_authenticated
    
    # 权限判断
    if is_authenticated and request.user.id == user_id:
        # 自己可以看到所有动态
        queryset = Dynamic.objects.filter(user=target_user)
    elif is_authenticated and target_user.followers.filter(id=request.user.id).exists():
        # 关注者可以看到公开和仅关注者的动态
        queryset = Dynamic.objects.filter(
            user=target_user,
            visibility__in=['public', 'followers']
        )
    else:
        # 其他人只能看到公开动态
        queryset = Dynamic.objects.filter(
            user=target_user,
            visibility='public'
        )
    
    queryset = queryset.select_related('user').prefetch_related('comments__user')
    
    paginator = StandardPagination()
    page = paginator.paginate_queryset(queryset, request)
    serializer = DynamicSerializer(page, many=True, context={'request': request})
    return paginator.get_paginated_response(serializer.data)


@api_view(['GET'])
def get_dynamic_detail(request, dynamic_id):
    """获取动态详情"""
    dynamic = get_object_or_404(Dynamic, id=dynamic_id)
    
    # 安全地检查用户认证状态
    is_authenticated = hasattr(request, 'user') and request.user and request.user.is_authenticated
    
    # 权限检查
    if dynamic.visibility == 'private' and (not is_authenticated or request.user.id != dynamic.user.id):
        return APIResponse.forbidden(message='无权访问此动态')
    
    if dynamic.visibility == 'followers':
        if not is_authenticated:
            return APIResponse.unauthorized(message='请先登录')
        if request.user.id != dynamic.user.id and not dynamic.user.followers.filter(id=request.user.id).exists():
            return APIResponse.forbidden(message='仅关注者可见')
    
    serializer = DynamicSerializer(dynamic, context={'request': request})
    return APIResponse.success(data=serializer.data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_status_dynamic(request):
    """发布状态动态（纯文字/图片）"""
    content = request.data.get('content', '')
    force_publish = request.data.get('force_publish', False)
    
    result = validate_with_warning(
        content=content,
        user=request.user,
        content_type='dynamic',
        request=request
    )
    
    if result.should_block:
        return APIResponse.error(
            message=result.message,
            errors={
                'risk_level': result.risk_level,
                'detected_words': result.detected_words,
                'can_force_publish': False
            }
        )
    
    if result.should_warn and not force_publish:
        return APIResponse.error(
            message=result.message,
            errors={
                'risk_level': result.risk_level,
                'detected_words': result.detected_words,
                'can_force_publish': True
            }
        )
    
    serializer = StatusDynamicSerializer(data=request.data)
    if serializer.is_valid():
        # 获取内容审核模式配置
        review_mode = get_content_review_mode()

        # 确定动态状态
        if result.should_warn and force_publish:
            # 敏感词强制发布，进入待审核
            dynamic = serializer.save(user=request.user, type='status', status='pending_review')
            admin_emails = getattr(settings, 'MODERATION_ADMIN_EMAILS', [])
            handle_force_publish(
                content_object=dynamic,
                user=request.user,
                content_type='dynamic',
                detected_words=result.detected_words,
                request=request,
                admin_emails=admin_emails
            )

            return APIResponse.created(
                data=DynamicSerializer(dynamic, context={'request': request}).data,
                message='内容已提交，等待审核'
            )
        elif review_mode == 'manual':
            # 人工审核模式，进入待审核
            dynamic = serializer.save(user=request.user, type='status', status='pending_review')
            return APIResponse.created(
                data=DynamicSerializer(dynamic, context={'request': request}).data,
                message='内容已提交，等待审核'
            )
        else:
            # 自动发布模式，直接激活
            dynamic = serializer.save(user=request.user, type='status')
            return APIResponse.created(
                data=DynamicSerializer(dynamic, context={'request': request}).data,
                message='发布成功'
            )
    return APIResponse.error(message='数据验证失败', errors=serializer.errors)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_dynamic(request, dynamic_id):
    """删除动态"""
    dynamic = get_object_or_404(Dynamic, id=dynamic_id)
    
    # 只能删除自己的动态
    if dynamic.user.id != request.user.id:
        return APIResponse.forbidden(message='无权删除此动态')
    
    dynamic.delete()
    return APIResponse.success(
        data={'success': True, 'affected_id': dynamic_id},
        message='删除成功'
    )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def like_dynamic(request, dynamic_id):
    """点赞/取消点赞动态（已弃用，请使用统一的 /interactions/likes/ API）"""
    from apps.interactions.models import Like

    dynamic = get_object_or_404(Dynamic, id=dynamic_id)

    # 检查是否已使用统一Like模型点赞
    like, created = Like.objects.get_or_create(
        user=request.user,
        content_type='dynamic',
        content_id=dynamic_id
    )

    if created:
        dynamic.like_count += 1
        dynamic.save()

        # 如果存在旧的DynamicLike记录，删除它（数据迁移）
        from .models import DynamicLike
        DynamicLike.objects.filter(dynamic=dynamic, user=request.user).delete()

        return APIResponse.success(
            data={'liked': True, 'like_count': dynamic.like_count},
            message='点赞成功'
        )
    else:
        like.delete()
        dynamic.like_count = max(0, dynamic.like_count - 1)
        dynamic.save()
        return APIResponse.success(
            data={'liked': False, 'like_count': dynamic.like_count},
            message='取消点赞'
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def comment_dynamic(request, dynamic_id):
    """评论动态"""
    dynamic = get_object_or_404(Dynamic, id=dynamic_id)
    
    content = request.data.get('content', '')
    force_publish = request.data.get('force_publish', False)
    
    result = validate_with_warning(
        content=content,
        user=request.user,
        content_type='dynamic_comment',
        request=request
    )
    
    if result.should_block:
        return APIResponse.error(
            message=result.message,
            errors={
                'risk_level': result.risk_level,
                'detected_words': result.detected_words,
                'can_force_publish': False
            }
        )
    
    if result.should_warn and not force_publish:
        return APIResponse.error(
            message=result.message,
            errors={
                'risk_level': result.risk_level,
                'detected_words': result.detected_words,
                'can_force_publish': True
            }
        )
    
    serializer = DynamicCommentSerializer(data=request.data)

    if serializer.is_valid():
        # 获取内容审核模式配置
        review_mode = get_content_review_mode()

        # 确定评论状态
        if result.should_warn and force_publish:
            # 敏感词强制发布，进入待审核
            comment = serializer.save(
                dynamic=dynamic,
                user=request.user,
                status='pending_review'
            )
        elif review_mode == 'manual':
            # 人工审核模式，进入待审核
            comment = serializer.save(
                dynamic=dynamic,
                user=request.user,
                status='pending_review'
            )
        else:
            # 自动发布模式，直接激活（使用默认状态）
            comment = serializer.save(
                dynamic=dynamic,
                user=request.user
            )
        dynamic.comment_count += 1
        dynamic.save()

        if result.should_warn and force_publish:
            admin_emails = getattr(settings, 'MODERATION_ADMIN_EMAILS', [])
            handle_force_publish(
                content_object=comment,
                user=request.user,
                content_type='dynamic_comment',
                detected_words=result.detected_words,
                request=request,
                admin_emails=admin_emails
            )

            return APIResponse.created(
                data=DynamicCommentSerializer(comment).data,
                message='评论已提交，等待审核'
            )
        elif review_mode == 'manual':
            # 人工审核模式下的消息
            return APIResponse.created(
                data=DynamicCommentSerializer(comment).data,
                message='评论已提交，等待审核'
            )

        return APIResponse.created(
            data=DynamicCommentSerializer(comment).data,
            message='评论成功'
        )
    return APIResponse.error(message='数据验证失败', errors=serializer.errors)


@api_view(['GET'])
@permission_classes([IsAuthenticatedOrReadOnly])
def get_dynamic_comments(request, dynamic_id):
    """获取动态的所有评论（无需登录即可查看）"""
    dynamic = get_object_or_404(Dynamic, id=dynamic_id)
    comments = dynamic.comments.filter(parent__isnull=True).select_related('user').prefetch_related('replies__user')
    
    paginator = StandardPagination()
    page = paginator.paginate_queryset(comments, request)
    serializer = DynamicCommentSerializer(page, many=True)
    return paginator.get_paginated_response(serializer.data)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_dynamic_comment(request, comment_id):
    """删除评论"""
    comment = get_object_or_404(DynamicComment, id=comment_id)
    
    # 安全地检查用户认证状态和角色
    user_role = getattr(request.user, 'role', 'user') if request.user else 'user'
    
    # 检查权限：只有评论作者或管理员可以删除
    if comment.user.id != request.user.id and user_role != 'admin':
        return APIResponse.forbidden(message='无权删除此评论')
    
    dynamic = comment.dynamic
    comment.delete()
    
    # 更新动态的评论数
    dynamic.comment_count = max(0, dynamic.comment_count - 1)
    dynamic.save(update_fields=['comment_count'])
    
    return APIResponse.success(
        data={'success': True},
        message='删除成功'
    )


# 工具函数：创建动态
def create_dynamic_for_action(user, action_type, content_object=None, content='', visibility='public'):
    """
    为用户行为创建动态
    
    Args:
        user: 用户对象
        action_type: 动态类型 (blog, comment, follow等)
        content_object: 关联的对象
        content: 动态文字内容
        visibility: 可见性
    """
    dynamic_data = {
        'user': user,
        'type': action_type,
        'content': content,
        'visibility': visibility
    }
    
    if content_object:
        dynamic_data['content_type'] = ContentType.objects.get_for_model(content_object)
        dynamic_data['object_id'] = content_object.id
    
    return Dynamic.objects.create(**dynamic_data)
