"""
用户账号注销视图
允许用户自行注销账号（增强型软删除）
"""

import time
import logging
from django.db import transaction, DatabaseError
from django.utils import timezone
from django.conf import settings
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import User
from .models_session import UserSession
from .serializers import UserDeleteAccountSerializer
from .jwt_utils import JWTUtils
from .password_utils import PasswordUtils
from apps.common.utils.image_cleanup import delete_user_uploaded_images

logger = logging.getLogger(__name__)


def get_client_ip(request):
    """获取客户端IP地址"""
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        ip = x_forwarded_for.split(',')[0].strip()
    else:
        ip = request.META.get('REMOTE_ADDR', '127.0.0.1')
    return ip


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def delete_user_account(request):
    """
    用户自行注销账号接口

    POST /api/v1/users/me/delete-account/

    请求体:
    {
        "password": "用户密码",
        "confirmation": true
    }

    返回:
    {
        "code": 200,
        "message": "账号已成功注销",
        "data": {
            "user_id": 123,
            "username": "example",
            "status": "deleted",
            "execution_time": "1.23s",
            "deleted_items": {
                "blogs": 10,
                "comments": 50,
                "dynamics": 5,
                "columns": 2,
                "images": 8,
                "interactions": 100,
                "notifications": 30,
                "sessions": 3
            }
        }
    }

    操作步骤（在事务中执行）:
    1. 验证密码和确认信息
    2. 标记用户状态为 'deleted'
    3. 标记用户所有内容为 'deleted'（博客、评论、动态、专栏）
    4. 删除用户的互动记录（关注、收藏、点赞、订阅）
    5. 删除用户相关的通知
    6. 删除用户会话
    7. 清理用户上传的图片文件
    8. 将当前令牌加入黑名单
    9. 记录操作日志
    """
    start_time = time.time()
    user = request.user
    operation_details = {
        'user_id': user.id,
        'username': user.username,
        'ip_address': get_client_ip(request)
    }

    try:
        logger.info(
            f"开始用户账号注销操作: user_id={user.id}, username={user.username}")

        # 1. 验证请求数据
        serializer = UserDeleteAccountSerializer(
            data=request.data, context={'request': request})
        if not serializer.is_valid():
            logger.warning(
                f"账号注销验证失败: user_id={user.id}, errors={serializer.errors}")
            return Response({
                'code': 400,
                'message': serializer.errors,
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        # 密码验证已在序列化器中完成，这里直接使用已验证的数据

        # 检查用户当前状态
        if user.status == 'deleted':
            logger.warning(f"账号注销失败：用户已经被删除 user_id={user.id}")
            return Response({
                'code': 400,
                'message': '用户已经被删除',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        deleted_items_stats = {
            'blogs': 0,
            'comments': 0,
            'dynamics': 0,
            'columns': 0,
            'images': 0,
            'interactions': 0,
            'notifications': 0,
            'sessions': 0
        }

        # 使用事务确保操作原子性
        with transaction.atomic():
            # 设置事务超时（仅PostgreSQL支持）
            from django.db import connection
            if connection.vendor == 'postgresql':
                try:
                    with connection.cursor() as cursor:
                        cursor.execute("SET LOCAL statement_timeout = '30000'")
                except Exception as e:
                    logger.warning(f"设置事务超时失败: {str(e)}")

            # 2. 更新用户状态
            old_status = user.status
            user.status = 'deleted'
            user.updated_at = timezone.now()
            user.save()
            logger.info(
                f"用户状态已更新: user_id={user.id}, old_status={old_status} -> deleted")

            # 3. 标记用户所有内容为 'deleted'
            try:
                # 隐藏博客文章
                from apps.blogs.models import BlogPost
                blogs_updated = BlogPost.objects.filter(
                    author=user).update(status='deleted')
                deleted_items_stats['blogs'] = blogs_updated
                logger.info(
                    f"已隐藏用户博客文章: user_id={user.id}, count={blogs_updated}")
            except Exception as e:
                logger.error(f"隐藏博客文章失败: user_id={user.id}, error={str(e)}")
                # 继续执行其他操作

            try:
                # 隐藏评论
                from apps.comments.models import Comment
                comments_updated = Comment.objects.filter(
                    author=user).update(status='deleted')
                deleted_items_stats['comments'] = comments_updated
                logger.info(
                    f"已隐藏用户评论: user_id={user.id}, count={comments_updated}")
            except Exception as e:
                logger.error(f"隐藏评论失败: user_id={user.id}, error={str(e)}")

            try:
                # 隐藏动态
                from apps.dynamics.models import Dynamic
                dynamics_updated = Dynamic.objects.filter(
                    user=user).update(status='deleted')
                deleted_items_stats['dynamics'] = dynamics_updated
                logger.info(
                    f"已隐藏用户动态: user_id={user.id}, count={dynamics_updated}")
            except Exception as e:
                logger.error(f"隐藏动态失败: user_id={user.id}, error={str(e)}")

            try:
                # 隐藏专栏
                from apps.columns.models import Column
                columns_updated = Column.objects.filter(
                    author=user).update(status='deleted')
                deleted_items_stats['columns'] = columns_updated
                logger.info(
                    f"已隐藏用户专栏: user_id={user.id}, count={columns_updated}")
            except Exception as e:
                logger.error(f"隐藏专栏失败: user_id={user.id}, error={str(e)}")

            # 4. 删除用户的互动记录
            try:
                from apps.interactions.models import (
                    Follow, Collection, ColumnSubscription, Like
                )

                # 删除关注记录（用户关注别人和被别人关注）
                follows_deleted, _ = Follow.objects.filter(
                    follower=user).delete()
                followers_deleted, _ = Follow.objects.filter(
                    following=user).delete()
                total_follows = (follows_deleted or 0) + (followers_deleted or 0)

                # 删除收藏记录
                collections_deleted, _ = Collection.objects.filter(
                    user=user).delete()

                # 删除专栏订阅记录
                subscriptions_deleted, _ = ColumnSubscription.objects.filter(
                    user=user).delete()

                # 删除点赞记录
                likes_deleted, _ = Like.objects.filter(
                    user=user).delete()

                total_interactions = (total_follows +
                                     (collections_deleted or 0) +
                                     (subscriptions_deleted or 0) +
                                     (likes_deleted or 0))
                deleted_items_stats['interactions'] = total_interactions

                logger.info(
                    f"已删除用户互动记录: user_id={user.id}, "
                    f"关注={total_follows}, 收藏={collections_deleted or 0}, "
                    f"订阅={subscriptions_deleted or 0}, 点赞={likes_deleted or 0}")
            except Exception as e:
                logger.error(f"删除互动记录失败: user_id={user.id}, error={str(e)}")

            # 5. 删除用户相关的通知
            try:
                from apps.notifications.models import Notification
                notifications_deleted, _ = Notification.objects.filter(
                    user=user).delete()
                deleted_items_stats['notifications'] = notifications_deleted or 0
                logger.info(
                    f"已删除用户通知: user_id={user.id}, count={notifications_deleted or 0}")
            except Exception as e:
                logger.error(f"删除通知失败: user_id={user.id}, error={str(e)}")

            # 6. 删除用户会话
            try:
                sessions_deleted, _ = UserSession.objects.filter(
                    user=user).delete()
                deleted_items_stats['sessions'] = sessions_deleted or 0
                logger.info(
                    f"已删除用户会话: user_id={user.id}, count={sessions_deleted or 0}")
            except Exception as e:
                logger.error(f"删除会话失败: user_id={user.id}, error={str(e)}")

            # 7. 清理用户上传的图片文件
            try:
                image_stats = delete_user_uploaded_images(user.id)
                deleted_items_stats['images'] = image_stats['deleted_images']
                logger.info(
                    f"已清理用户上传的图片: user_id={user.id}, "
                    f"图片数={image_stats['deleted_images']}, "
                    f"文件数={image_stats['deleted_files']}")

                # 如果有错误，记录但不影响主流程
                if image_stats['errors']:
                    logger.warning(
                        f"图片清理过程中出现 {len(image_stats['errors'])} 个错误: "
                        f"user_id={user.id}")
            except Exception as e:
                logger.error(f"清理图片失败: user_id={user.id}, error={str(e)}")

            # 8. 将当前令牌加入黑名单
            try:
                auth_header = request.META.get('HTTP_AUTHORIZATION', '')
                if auth_header.startswith('Bearer '):
                    token = auth_header.split(' ')[1]
                    JWTUtils.blacklist_token(token)
                    logger.info(f"已撤销当前令牌: user_id={user.id}")
            except Exception as e:
                logger.error(f"撤销令牌失败: user_id={user.id}, error={str(e)}")
                # 继续执行，令牌撤销不是关键操作

        # 计算执行时间
        execution_time = time.time() - start_time
        logger.info(
            f"用户账号注销成功: user_id={user.id}, username={user.username}, "
            f"execution_time={execution_time:.2f}s")

        # 返回成功响应
        return Response({
            'code': 200,
            'message': '账号已成功注销',
            'data': {
                'user_id': user.id,
                'username': user.username,
                'status': user.status,
                'execution_time': f'{execution_time:.2f}s',
                'deleted_items': deleted_items_stats
            }
        })

    except DatabaseError as e:
        execution_time = time.time() - start_time
        logger.error(
            f"数据库错误导致账号注销失败: user_id={user.id}, error={str(e)}, "
            f"time={execution_time:.2f}s")
        return Response({
            'code': 500,
            'message': f'账号注销失败（数据库错误）: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    except Exception as e:
        execution_time = time.time() - start_time
        logger.error(
            f"账号注销失败: user_id={user.id}, error={str(e)}, "
            f"time={execution_time:.2f}s", exc_info=True)
        return Response({
            'code': 500,
            'message': f'账号注销失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)