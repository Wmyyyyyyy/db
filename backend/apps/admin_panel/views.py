"""
后台管理视图
"""
from apps.common.sensitive_word_service import sensitive_word_service
from .models import (
    SensitiveWord, SensitiveWordCategory, SensitiveWordWhitelist, TextModerationLog,
    ContentReplacementLog, SensitiveWordAppeal, Backup
)
from .serializers import (
    AdminLoginSerializer, AdminUserListSerializer, AdminUserDetailSerializer,
    AdminBlogListSerializer, AdminCommentListSerializer,
    AdminColumnListSerializer, AdminTagListSerializer, AdminTagDetailSerializer,
    AdminTagCreateSerializer, AdminTagUpdateSerializer, AdminTagMergeSerializer,
    AdminSystemConfigSerializer, AdminSystemConfigUpdateSerializer,
    AdminAnnouncementListSerializer, AdminAnnouncementDetailSerializer,
    AdminAnnouncementCreateSerializer, AdminAnnouncementUpdateSerializer,
    PublicAnnouncementSerializer, ReportCreateSerializer, AdminReportListSerializer,
    AdminReportDetailSerializer, ReportHandleSerializer,
    FeedbackCreateSerializer, AdminFeedbackListSerializer, AdminFeedbackDetailSerializer,
    SensitiveWordCategorySerializer, SensitiveWordCategoryCreateSerializer,
    SensitiveWordSerializer, SensitiveWordCreateSerializer, SensitiveWordUpdateSerializer,
    SensitiveWordBatchImportSerializer, SensitiveWordWhitelistSerializer,
    SensitiveWordWhitelistCreateSerializer, SensitiveWordTestSerializer,
    TextModerationLogSerializer, BackupSerializer, BackupDetailSerializer,
    BackupCreateSerializer, BackupStatsSerializer,
    ContentReplacementLogSerializer, SensitiveWordAppealListSerializer,
    SensitiveWordAppealDetailSerializer, SensitiveWordAppealCreateSerializer,
    SensitiveWordAppealReviewSerializer
)
from .notifications import notify_reporter_about_result, notify_admin_about_feedback
from .models import OperationLog, SystemConfig, Announcement, Report, Feedback
from apps.users.jwt_utils import JWTUtils
from apps.users.password_utils import PasswordUtils
from apps.common.models import Tag, BlogPostTag
from apps.dynamics.models import Dynamic
from apps.columns.models import Column
from apps.comments.models import Comment
from apps.blogs.models import BlogPost
from apps.users.models import User
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, BasePermission, IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from django.contrib.auth import authenticate
from django.db.models import Q, Count
from django.core.paginator import Paginator
from django.utils import timezone
from django.db import transaction, DatabaseError
from django.http import FileResponse
from django.conf import settings
from collections import defaultdict
import secrets
import string
import logging
import time
import os

from .services.backup_service import BackupService, backup_service
from .tasks import create_backup_task, execute_backup_sync

# 配置日志记录器
logger = logging.getLogger(__name__)


def generate_random_password(length=12):
    """
    生成随机密码

    Args:
        length: 密码长度，默认12位

    Returns:
        str: 随机密码
    """
    # 包含大小写字母、数字和特殊字符
    characters = string.ascii_letters + string.digits + "!@#$%^&*"
    password = ''.join(secrets.choice(characters) for _ in range(length))
    return password


def log_admin_operation(operator, action_type, target_type=None, target_id=None, description=None, ip_address=None):
    """
    记录管理员操作日志

    Args:
        operator: 操作者用户对象
        action_type: 操作类型
        target_type: 目标类型
        target_id: 目标ID
        description: 操作描述
        ip_address: IP地址
    """
    try:
        OperationLog.objects.create(
            operator=operator,
            action_type=action_type,
            target_type=target_type,
            target_id=target_id,
            description=description,
            ip_address=ip_address
        )
    except Exception as e:
        # 记录日志失败不应该影响主要操作
        print(f"Failed to log admin operation: {e}")


def get_client_ip(request):
    """
    获取客户端IP地址

    Args:
        request: HTTP请求对象

    Returns:
        str: IP地址
    """
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        ip = x_forwarded_for.split(',')[0]
    else:
        ip = request.META.get('REMOTE_ADDR')
    return ip


class IsAdminUser(BasePermission):
    """
    管理员权限类
    只有角色为admin的用户才能访问
    """

    def has_permission(self, request, view):
        """
        检查用户是否有管理员权限

        Args:
            request: HTTP请求对象
            view: 视图对象

        Returns:
            bool: 是否有权限
        """
        # 检查用户是否已认证
        if not request.user or not request.user.is_authenticated:
            return False

        # 检查用户角色是否为admin
        return request.user.role == 'admin'

    def has_object_permission(self, request, view, obj):
        """
        检查对象级权限

        Args:
            request: HTTP请求对象
            view: 视图对象
            obj: 对象实例

        Returns:
            bool: 是否有权限
        """
        return self.has_permission(request, view)


@api_view(['POST'])
@permission_classes([AllowAny])
def admin_login(request):
    """
    管理员登录接口

    POST /api/v1/admin/auth/login

    参数：
    - username: 用户名
    - password: 密码

    返回：
    - 管理员用户信息和JWT令牌
    """
    # DEBUG: 使用 print 输出到 stderr
    import sys

    serializer = AdminLoginSerializer(data=request.data)
    if not serializer.is_valid():

        return Response({
            'code': 400,
            'message': serializer.errors,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)

    username = serializer.validated_data['username']
    password = serializer.validated_data['password']

    try:
        # 查找用户
        user = User.objects.get(username=username, status='active')

        # 验证密码
        password_result = PasswordUtils.verify_password(password, user.password_hash)

        if not password_result:
            return Response({
                'code': 401,
                'message': '用户名或密码错误',
                'data': None
            }, status=status.HTTP_401_UNAUTHORIZED)

        # 验证用户角色是否为管理员
        if user.role != 'admin':
            return Response({
                'code': 403,
                'message': '无管理员权限',
                'data': None
            }, status=status.HTTP_403_FORBIDDEN)

        # 生成JWT令牌
        token = JWTUtils.generate_token(user.id, user.username, user.role)

        return Response({
            'code': 200,
            'message': '登录成功',
            'data': {
                'user': {
                    'id': user.id,
                    'username': user.username,
                    'email': user.email,
                    'nickname': user.nickname,
                    'role': user.role,
                    'avatar_url': user.avatar_url,
                    'created_at': user.created_at.isoformat()
                },
                'token': token
            }
        })

    except User.DoesNotExist:
        return Response({
            'code': 401,
            'message': '用户名或密码错误',
            'data': None
        }, status=status.HTTP_401_UNAUTHORIZED)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'登录失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# 示例：使用IsAdminUser权限类的管理接口
@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_dashboard(request):
    """
    管理员仪表盘接口（示例）

    GET /api/v1/admin/dashboard

    需要管理员权限
    """
    return Response({
        'code': 200,
        'message': '获取仪表盘数据成功',
        'data': {
            'message': f'欢迎，管理员 {request.user.username}！',
            'user_count': User.objects.count(),
            'admin_count': User.objects.filter(role='admin').count()
        }
    })


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_user_list(request):
    """
    获取用户列表接口（管理）

    GET /api/v1/admin/users

    查询参数：
    - page: 页码（默认1）
    - page_size: 每页数量（默认20）
    - search: 搜索关键词（用户名或邮箱）
    - status: 状态过滤（active/disabled/deleted）
    - role: 角色过滤（user/admin）

    需要管理员权限
    """
    try:
        # 获取查询参数
        page = int(request.GET.get('page', 1))
        page_size = int(request.GET.get('page_size', 20))
        search = request.GET.get('search', '').strip()
        status_filter = request.GET.get('status', '').strip()
        role_filter = request.GET.get('role', '').strip()

        # 限制每页数量
        if page_size > 100:
            page_size = 100
        if page_size < 1:
            page_size = 20

        # 构建查询条件
        queryset = User.objects.all()

        # 搜索过滤
        if search:
            queryset = queryset.filter(
                Q(username__icontains=search) | Q(email__icontains=search)
            )

        # 状态过滤
        if status_filter and status_filter in ['active', 'disabled', 'deleted']:
            queryset = queryset.filter(status=status_filter)

        # 角色过滤
        if role_filter and role_filter in ['user', 'admin']:
            queryset = queryset.filter(role=role_filter)

        # 排序
        queryset = queryset.order_by('-created_at')

        # 分页
        paginator = Paginator(queryset, page_size)

        if page > paginator.num_pages:
            page = paginator.num_pages if paginator.num_pages > 0 else 1

        page_obj = paginator.get_page(page)

        # 序列化数据
        serializer = AdminUserListSerializer(page_obj.object_list, many=True)

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='view_user_list',
            description=f'查看用户列表，页码：{page}，搜索：{search}，状态：{status_filter}，角色：{role_filter}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '获取用户列表成功',
            'data': {
                'items': serializer.data,
                'total': paginator.count,
                'page': page,
                'page_size': page_size,
                'total_pages': paginator.num_pages
            }
        })

    except ValueError as e:
        return Response({
            'code': 400,
            'message': '请求参数错误',
            'data': None
        }, status=status.HTTP_400_BAD_REQUEST)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取用户列表失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_user_detail(request, user_id):
    """
    获取用户详情接口（管理）

    GET /api/v1/admin/users/{user_id}

    返回用户的完整信息和活动统计

    需要管理员权限
    """
    try:
        # 查找用户
        user = User.objects.get(id=user_id)

        # 序列化数据
        serializer = AdminUserDetailSerializer(user)

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='view_user_detail',
            target_type='user',
            target_id=user_id,
            description=f'查看用户详情：{user.username}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '获取用户详情成功',
            'data': serializer.data
        })

    except User.DoesNotExist:
        return Response({
            'code': 404,
            'message': '用户不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取用户详情失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_disable_user(request, user_id):
    """
    禁用用户接口

    POST /api/v1/admin/users/{user_id}/disable

    将用户状态设置为禁用，禁用后用户无法登录

    需要管理员权限
    """
    try:
        # 查找用户
        user = User.objects.get(id=user_id)

        # 检查是否是管理员自己
        if user.id == request.user.id:
            return Response({
                'code': 400,
                'message': '不能禁用自己的账户',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        # 检查用户当前状态
        if user.status == 'disabled':
            return Response({
                'code': 400,
                'message': '用户已经被禁用',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        if user.status == 'deleted':
            return Response({
                'code': 400,
                'message': '无法禁用已删除的用户',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        # 更新用户状态
        old_status = user.status
        user.status = 'disabled'
        user.updated_at = timezone.now()
        user.save()

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='disable_user',
            target_type='user',
            target_id=user_id,
            description=f'禁用用户：{user.username}，原状态：{old_status}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '用户禁用成功',
            'data': {
                'user_id': user.id,
                'username': user.username,
                'status': user.status
            }
        })

    except User.DoesNotExist:
        return Response({
            'code': 404,
            'message': '用户不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'禁用用户失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_enable_user(request, user_id):
    """
    启用用户接口

    POST /api/v1/admin/users/{user_id}/enable

    将用户状态设置为正常，启用后用户可以正常登录

    需要管理员权限
    """
    try:
        # 查找用户
        user = User.objects.get(id=user_id)

        # 检查用户当前状态
        if user.status == 'active':
            return Response({
                'code': 400,
                'message': '用户已经是正常状态',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        # 更新用户状态
        old_status = user.status
        user.status = 'active'
        user.updated_at = timezone.now()
        user.save()

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='enable_user',
            target_type='user',
            target_id=user_id,
            description=f'启用用户：{user.username}，原状态：{old_status}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '用户启用成功',
            'data': {
                'user_id': user.id,
                'username': user.username,
                'status': user.status
            }
        })

    except User.DoesNotExist:
        return Response({
            'code': 404,
            'message': '用户不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'启用用户失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['DELETE'])
@permission_classes([IsAdminUser])
def admin_delete_user(request, user_id):
    """
    删除用户接口

    DELETE /api/v1/admin/users/{user_id}/delete

    将用户标记为已删除，并隐藏用户的所有内容

    需要管理员权限
    """
    start_time = time.time()
    operation_details = {
        'user_id': user_id,
        'admin_id': request.user.id,
        'admin_username': request.user.username,
        'ip_address': get_client_ip(request)
    }

    try:
        # 记录开始删除操作
        logger.info(
            f"开始删除用户操作: user_id={user_id}, admin={request.user.username}")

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

            # 查找用户（使用select_for_update防止并发问题）
            try:
                user = User.objects.select_for_update().get(id=user_id)
                operation_details['target_username'] = user.username
                operation_details['old_status'] = user.status
            except User.DoesNotExist:
                logger.warning(f"删除用户失败：用户不存在 user_id={user_id}")
                return Response({
                    'code': 404,
                    'message': '用户不存在',
                    'data': None
                }, status=status.HTTP_404_NOT_FOUND)

            # 检查是否是管理员自己
            if user.id == request.user.id:
                logger.warning(f"删除用户失败：尝试删除自己的账户 user_id={user_id}")
                return Response({
                    'code': 400,
                    'message': '不能删除自己的账户',
                    'data': None
                }, status=status.HTTP_400_BAD_REQUEST)

            # 检查用户当前状态
            if user.status == 'deleted':
                logger.warning(f"删除用户失败：用户已经被删除 user_id={user_id}")
                return Response({
                    'code': 400,
                    'message': '用户已经被删除',
                    'data': None
                }, status=status.HTTP_400_BAD_REQUEST)

            # 更新用户状态
            old_status = user.status
            user.status = 'deleted'
            user.updated_at = timezone.now()
            user.save()
            logger.info(
                f"用户状态已更新: user_id={user_id}, old_status={old_status} -> deleted")

            # 隐藏用户的所有内容
            from apps.blogs.models import BlogPost
            from apps.comments.models import Comment

            content_stats = {
                'blogs': 0,
                'comments': 0
            }

            # 隐藏博客文章
            try:
                blogs_updated = BlogPost.objects.filter(
                    author=user).update(status='deleted')
                content_stats['blogs'] = blogs_updated
                logger.info(
                    f"已隐藏用户博客文章: user_id={user_id}, count={blogs_updated}")
            except Exception as e:
                logger.error(f"隐藏博客文章失败: user_id={user_id}, error={str(e)}")
                content_stats['blogs_error'] = str(e)

            # 隐藏评论
            try:
                comments_updated = Comment.objects.filter(
                    author=user).update(status='deleted')
                content_stats['comments'] = comments_updated
                logger.info(
                    f"已隐藏用户评论: user_id={user_id}, count={comments_updated}")
            except Exception as e:
                logger.error(f"隐藏评论失败: user_id={user_id}, error={str(e)}")
                content_stats['comments_error'] = str(e)

            operation_details['content_stats'] = content_stats

            # 记录操作日志
            try:
                log_admin_operation(
                    operator=request.user,
                    action_type='delete_user',
                    target_type='user',
                    target_id=user_id,
                    description=f'删除用户：{user.username}，原状态：{old_status}，已隐藏用户所有内容',
                    ip_address=get_client_ip(request)
                )
                logger.info(f"操作日志已记录: user_id={user_id}")
            except Exception as e:
                logger.error(f"记录操作日志失败: user_id={user_id}, error={str(e)}")
                # 记录日志失败不应该影响主要操作

        # 计算执行时间
        execution_time = time.time() - start_time
        logger.info(
            f"用户删除成功: user_id={user_id}, execution_time={execution_time:.2f}s")

        return Response({
            'code': 200,
            'message': '用户删除成功',
            'data': {
                'user_id': user.id,
                'username': user.username,
                'status': user.status,
                'execution_time': f'{execution_time:.2f}s',
                'content_stats': content_stats
            }
        })

    except DatabaseError as e:
        execution_time = time.time() - start_time
        logger.error(
            f"数据库错误删除用户: user_id={user_id}, error={str(e)}, time={execution_time:.2f}s")
        return Response({
            'code': 500,
            'message': f'删除用户失败（数据库错误）: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    except Exception as e:
        execution_time = time.time() - start_time
        logger.error(
            f"删除用户失败: user_id={user_id}, error={str(e)}, time={execution_time:.2f}s", exc_info=True)
        return Response({
            'code': 500,
            'message': f'删除用户失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_reset_password(request, user_id):
    """
    重置用户密码接口

    POST /api/v1/admin/users/{user_id}/reset-password

    生成新的随机密码并更新用户密码
    注意：在实际生产环境中，应该通过邮件发送新密码给用户

    需要管理员权限
    """
    try:
        # 查找用户
        user = User.objects.get(id=user_id)

        # 检查是否是管理员自己
        if user.id == request.user.id:
            return Response({
                'code': 400,
                'message': '不能重置自己的密码',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        # 检查用户状态
        if user.status == 'deleted':
            return Response({
                'code': 400,
                'message': '无法重置已删除用户的密码',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        # 生成新密码
        new_password = generate_random_password(12)

        # 更新用户密码
        user.password_hash = PasswordUtils.hash_password(new_password)
        user.updated_at = timezone.now()
        user.save()

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='reset_password',
            target_type='user',
            target_id=user_id,
            description=f'重置用户密码：{user.username}',
            ip_address=get_client_ip(request)
        )

        # 在实际生产环境中，这里应该发送邮件给用户
        # 现在为了演示，直接返回新密码（生产环境中不应该这样做）
        return Response({
            'code': 200,
            'message': '密码重置成功',
            'data': {
                'user_id': user.id,
                'username': user.username,
                'new_password': new_password,  # 生产环境中应该移除这行
                'notice': '新密码已生成，在生产环境中应通过邮件发送给用户'
            }
        })

    except User.DoesNotExist:
        return Response({
            'code': 404,
            'message': '用户不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'重置密码失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['PUT', 'PATCH'])
@permission_classes([IsAdminUser])
def admin_update_user(request, user_id):
    """
    更新用户信息接口（管理）

    PUT/PATCH /api/v1/admin/users/<int:user_id>/

    请求体：
    - email: 邮箱（可选）
    - real_name: 真实姓名（可选）
    - nickname: 昵称（可选）
    - bio: 个人简介（可选）

    需要管理员权限
    """
    try:
        # 查找用户
        user = User.objects.get(id=user_id)

        # 检查用户是否已被删除
        if user.status == 'deleted':
            return Response({
                'code': 400,
                'message': '无法更新已删除用户的信息',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        # 获取请求数据
        data = request.data
        updated_fields = []

        # 更新邮箱
        if 'email' in data:
            new_email = data['email'].strip()
            if new_email and new_email != user.email:
                # 检查邮箱是否已被其他用户使用
                if User.objects.filter(email=new_email).exclude(id=user_id).exists():
                    return Response({
                        'code': 400,
                        'message': '该邮箱已被其他用户使用',
                        'data': None
                    }, status=status.HTTP_400_BAD_REQUEST)
                user.email = new_email
                updated_fields.append('邮箱')

        # 更新真实姓名
        if 'real_name' in data:
            new_real_name = data['real_name'].strip()
            if new_real_name != (user.real_name or ''):
                user.real_name = new_real_name
                updated_fields.append('真实姓名')

        # 更新昵称
        if 'nickname' in data:
            new_nickname = data['nickname'].strip()
            if new_nickname != (user.nickname or ''):
                user.nickname = new_nickname
                updated_fields.append('昵称')

        # 更新个人简介
        if 'bio' in data:
            new_bio = data['bio'].strip()
            if new_bio != (user.bio or ''):
                user.bio = new_bio
                updated_fields.append('个人简介')

        # 如果有字段被更新，保存用户
        if updated_fields:
            user.updated_at = timezone.now()
            user.save()

            # 记录操作日志
            log_admin_operation(
                operator=request.user,
                action_type='update_user',
                target_type='user',
                target_id=user_id,
                description=f'更新用户信息：{user.username}，修改字段：{", ".join(updated_fields)}',
                ip_address=get_client_ip(request)
            )

            return Response({
                'code': 200,
                'message': '用户信息更新成功',
                'data': {
                    'user_id': user.id,
                    'username': user.username,
                    'email': user.email,
                    'real_name': user.real_name,
                    'nickname': user.nickname,
                    'bio': user.bio,
                    'updated_fields': updated_fields
                }
            })
        else:
            return Response({
                'code': 200,
                'message': '没有字段需要更新',
                'data': {
                    'user_id': user.id,
                    'username': user.username,
                    'email': user.email,
                    'real_name': user.real_name,
                    'nickname': user.nickname,
                    'bio': user.bio
                }
            })

    except User.DoesNotExist:
        return Response({
            'code': 404,
            'message': '用户不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'更新用户信息失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ==================== 内容管理接口 ====================

@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_blog_list(request):
    """
    获取博客列表接口（管理）

    GET /api/v1/admin/blogs

    查询参数：
    - page: 页码（默认1）
    - page_size: 每页数量（默认20）
    - search: 搜索关键词（标题或作者）
    - status: 状态过滤（draft/published/deleted）
    - author_id: 作者ID过滤

    需要管理员权限
    """
    try:
        # 获取查询参数
        page = int(request.GET.get('page', 1))
        page_size = int(request.GET.get('page_size', 20))
        search = request.GET.get('search', '').strip()
        status_filter = request.GET.get('status', '').strip()
        author_id = request.GET.get('author_id', '').strip()

        # 限制每页数量
        if page_size > 100:
            page_size = 100
        if page_size < 1:
            page_size = 20

        # 构建查询条件
        queryset = BlogPost.objects.select_related('author', 'column').all()

        # 搜索过滤
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search) | Q(
                    author__username__icontains=search)
            )

        # 状态过滤
        if status_filter and status_filter in ['draft', 'published', 'deleted']:
            queryset = queryset.filter(status=status_filter)

        # 作者过滤
        if author_id and author_id.isdigit():
            queryset = queryset.filter(author_id=int(author_id))

        # 排序
        queryset = queryset.order_by('-created_at')

        # 分页
        paginator = Paginator(queryset, page_size)

        if page > paginator.num_pages:
            page = paginator.num_pages if paginator.num_pages > 0 else 1

        page_obj = paginator.get_page(page)

        # 序列化数据
        serializer = AdminBlogListSerializer(page_obj.object_list, many=True)

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='view_blog_list',
            description=f'查看博客列表，页码：{page}，搜索：{search}，状态：{status_filter}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '获取博客列表成功',
            'data': {
                'items': serializer.data,
                'total': paginator.count,
                'page': page,
                'page_size': page_size,
                'total_pages': paginator.num_pages
            }
        })

    except ValueError as e:
        return Response({
            'code': 400,
            'message': '请求参数错误',
            'data': None
        }, status=status.HTTP_400_BAD_REQUEST)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取博客列表失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['DELETE'])
@permission_classes([IsAdminUser])
def admin_delete_blog(request, blog_id):
    """
    删除博客接口（管理）

    DELETE /api/v1/admin/blogs/{blog_id}

    将博客标记为已删除并从公开列表中移除

    需要管理员权限
    """
    try:
        # 查找博客
        blog = BlogPost.objects.get(id=blog_id)

        # 检查博客当前状态
        if blog.status == 'deleted':
            return Response({
                'code': 400,
                'message': '博客已经被删除',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        # 更新博客状态
        old_status = blog.status
        blog.status = 'deleted'
        blog.updated_at = timezone.now()
        blog.save()

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='delete_blog',
            target_type='blog',
            target_id=blog_id,
            description=f'删除博客：{blog.title}，作者：{blog.author.username}，原状态：{old_status}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '博客删除成功',
            'data': {
                'blog_id': blog.id,
                'title': blog.title,
                'status': blog.status
            }
        })

    except BlogPost.DoesNotExist:
        return Response({
            'code': 404,
            'message': '博客不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'删除博客失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_restore_blog(request, blog_id):
    """
    恢复博客接口（管理）

    POST /api/v1/admin/blogs/{blog_id}/restore

    将已删除的博客恢复为已发布状态

    需要管理员权限
    """
    try:
        # 查找博客
        blog = BlogPost.objects.get(id=blog_id)

        # 检查博客当前状态
        if blog.status != 'deleted':
            return Response({
                'code': 400,
                'message': '只能恢复已删除的博客',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        # 更新博客状态
        old_status = blog.status
        blog.status = 'published'
        blog.updated_at = timezone.now()
        # 如果之前没有发布时间，设置为当前时间
        if not blog.published_at:
            blog.published_at = timezone.now()
        blog.save()

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='restore_blog',
            target_type='blog',
            target_id=blog_id,
            description=f'恢复博客：{blog.title}，作者：{blog.author.username}，原状态：{old_status}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '博客恢复成功',
            'data': {
                'blog_id': blog.id,
                'title': blog.title,
                'status': blog.status
            }
        })

    except BlogPost.DoesNotExist:
        return Response({
            'code': 404,
            'message': '博客不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'恢复博客失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_comment_list(request):
    """
    获取评论列表接口（管理）

    GET /api/v1/admin/comments

    查询参数：
    - page: 页码（默认1）
    - page_size: 每页数量（默认20）
    - search: 搜索关键词（内容或作者）
    - status: 状态过滤（active/deleted）
    - content_type: 内容类型过滤（blog）
    - author_id: 作者ID过滤

    需要管理员权限
    """
    try:
        # 获取查询参数
        page = int(request.GET.get('page', 1))
        page_size = int(request.GET.get('page_size', 20))
        search = request.GET.get('search', '').strip()
        status_filter = request.GET.get('status', '').strip()
        content_type_filter = request.GET.get('content_type', '').strip()
        author_id = request.GET.get('author_id', '').strip()

        # 限制每页数量
        if page_size > 100:
            page_size = 100
        if page_size < 1:
            page_size = 20

        # 构建查询条件
        queryset = Comment.objects.select_related('author').all()

        # 搜索过滤
        if search:
            queryset = queryset.filter(
                Q(content__icontains=search) | Q(
                    author__username__icontains=search)
            )

        # 状态过滤
        if status_filter and status_filter in ['active', 'deleted']:
            queryset = queryset.filter(status=status_filter)

        # 内容类型过滤（只支持blog）
        if content_type_filter and content_type_filter == 'blog':
            queryset = queryset.filter(content_type=content_type_filter)

        # 作者过滤
        if author_id and author_id.isdigit():
            queryset = queryset.filter(author_id=int(author_id))

        # 排序
        queryset = queryset.order_by('-created_at')

        # 分页
        paginator = Paginator(queryset, page_size)

        if page > paginator.num_pages:
            page = paginator.num_pages if paginator.num_pages > 0 else 1

        page_obj = paginator.get_page(page)

        # 预取当前页博客标题，避免 N+1 查询
        blog_ids = [
            comment.content_id 
            for comment in page_obj.object_list 
            if comment.content_type == 'blog'
        ]
        blog_titles = {}
        if blog_ids:
            blog_titles = {
                blog.id: blog.title 
                for blog in BlogPost.objects.only('id', 'title').filter(id__in=blog_ids)
            }

        # 序列化数据
        serializer = AdminCommentListSerializer(
            page_obj.object_list, many=True,
            context={'blog_titles': blog_titles})

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='view_comment_list',
            description=f'查看评论列表，页码：{page}，搜索：{search}，状态：{status_filter}，类型：{content_type_filter}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '获取评论列表成功',
            'data': {
                'items': serializer.data,
                'total': paginator.count,
                'page': page,
                'page_size': page_size,
                'total_pages': paginator.num_pages
            }
        })

    except ValueError as e:
        return Response({
            'code': 400,
            'message': '请求参数错误',
            'data': None
        }, status=status.HTTP_400_BAD_REQUEST)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取评论列表失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['DELETE'])
@permission_classes([IsAdminUser])
def admin_delete_comment(request, comment_id):
    """
    删除评论接口（管理）

    DELETE /api/v1/admin/comments/{comment_id}

    将评论标记为已删除并从显示中移除

    需要管理员权限
    """
    try:
        # 查找评论
        comment = Comment.objects.get(id=comment_id)

        # 检查评论当前状态
        if comment.status == 'deleted':
            return Response({
                'code': 400,
                'message': '评论已经被删除',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        # 更新评论状态
        old_status = comment.status
        comment.status = 'deleted'
        comment.updated_at = timezone.now()
        comment.save()

        # 更新目标内容的评论计数
        try:
            if comment.content_type == 'blog':
                blog = BlogPost.objects.get(id=comment.content_id)
                if blog.comment_count > 0:
                    blog.comment_count -= 1
                    blog.save()
        except BlogPost.DoesNotExist:
            # 如果目标内容不存在，忽略计数更新
            pass

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='delete_comment',
            target_type='comment',
            target_id=comment_id,
            description=f'删除评论：作者{comment.author.username}，类型{comment.content_type}，原状态：{old_status}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '评论删除成功',
            'data': {
                'comment_id': comment.id,
                'author': comment.author.username,
                'content_type': comment.content_type,
                'status': comment.status
            }
        })

    except Comment.DoesNotExist:
        return Response({
            'code': 404,
            'message': '评论不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'删除评论失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_column_list(request):
    """
    获取专栏列表接口（管理）

    GET /api/v1/admin/columns

    查询参数：
    - page: 页码（默认1）
    - page_size: 每页数量（默认20）
    - search: 搜索关键词（专栏名称或作者）
    - status: 状态过滤（active/deleted）
    - is_recommended: 是否推荐过滤（true/false）
    - author_id: 作者ID过滤

    需要管理员权限
    """
    try:
        # 获取查询参数
        page = int(request.GET.get('page', 1))
        page_size = int(request.GET.get('page_size', 20))
        search = request.GET.get('search', '').strip()
        status_filter = request.GET.get('status', '').strip()
        is_recommended = request.GET.get('is_recommended', '').strip()
        author_id = request.GET.get('author_id', '').strip()

        # 限制每页数量
        if page_size > 100:
            page_size = 100
        if page_size < 1:
            page_size = 20

        # 构建查询条件
        queryset = Column.objects.select_related('author').all()

        # 搜索过滤
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) | Q(
                    author__username__icontains=search)
            )

        # 状态过滤
        if status_filter and status_filter in ['active', 'deleted']:
            queryset = queryset.filter(status=status_filter)

        # 推荐状态过滤
        if is_recommended and is_recommended.lower() in ['true', 'false']:
            queryset = queryset.filter(is_recommended=(
                is_recommended.lower() == 'true'))

        # 作者过滤
        if author_id and author_id.isdigit():
            queryset = queryset.filter(author_id=int(author_id))

        # 排序
        queryset = queryset.order_by('-subscriber_count', '-created_at')

        # 分页
        paginator = Paginator(queryset, page_size)

        if page > paginator.num_pages:
            page = paginator.num_pages if paginator.num_pages > 0 else 1

        page_obj = paginator.get_page(page)

        # 序列化数据
        serializer = AdminColumnListSerializer(page_obj.object_list, many=True)

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='view_column_list',
            description=f'查看专栏列表，页码：{page}，搜索：{search}，状态：{status_filter}，推荐：{is_recommended}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '获取专栏列表成功',
            'data': {
                'items': serializer.data,
                'total': paginator.count,
                'page': page,
                'page_size': page_size,
                'total_pages': paginator.num_pages
            }
        })

    except ValueError as e:
        return Response({
            'code': 400,
            'message': '请求参数错误',
            'data': None
        }, status=status.HTTP_400_BAD_REQUEST)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取专栏列表失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_recommend_column(request, column_id):
    """
    推荐专栏接口（管理）

    POST /api/v1/admin/columns/{column_id}/recommend

    将专栏设置为推荐并在首页展示

    需要管理员权限
    """
    try:
        # 查找专栏
        column = Column.objects.get(id=column_id)

        # 检查专栏状态
        if column.status == 'deleted':
            return Response({
                'code': 400,
                'message': '无法推荐已删除的专栏',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        # 检查是否已经推荐
        if column.is_recommended:
            return Response({
                'code': 400,
                'message': '专栏已经是推荐状态',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        # 更新推荐状态
        column.is_recommended = True
        column.updated_at = timezone.now()
        column.save()

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='recommend_column',
            target_type='column',
            target_id=column_id,
            description=f'推荐专栏：{column.name}，作者：{column.author.username}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '专栏推荐成功',
            'data': {
                'column_id': column.id,
                'name': column.name,
                'is_recommended': column.is_recommended
            }
        })

    except Column.DoesNotExist:
        return Response({
            'code': 404,
            'message': '专栏不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'推荐专栏失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_unrecommend_column(request, column_id):
    """
    取消推荐专栏接口（管理）

    POST /api/v1/admin/columns/{column_id}/unrecommend

    移除专栏的推荐标记

    需要管理员权限
    """
    try:
        # 查找专栏
        column = Column.objects.get(id=column_id)

        # 检查是否已经不是推荐状态
        if not column.is_recommended:
            return Response({
                'code': 400,
                'message': '专栏已经不是推荐状态',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        # 更新推荐状态
        column.is_recommended = False
        column.updated_at = timezone.now()
        column.save()

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='unrecommend_column',
            target_type='column',
            target_id=column_id,
            description=f'取消推荐专栏：{column.name}，作者：{column.author.username}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '取消推荐成功',
            'data': {
                'column_id': column.id,
                'name': column.name,
                'is_recommended': column.is_recommended
            }
        })

    except Column.DoesNotExist:
        return Response({
            'code': 404,
            'message': '专栏不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'取消推荐失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ==================== 统计功能接口 ====================

@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_statistics_overview(request):
    """
    系统概览统计接口

    GET /api/v1/admin/statistics/overview

    返回系统的基本统计数据：
    - 总用户数、今日新增用户数
    - 总文章数、今日新增文章数
    - 总问题数、今日新增问题数
    - 总专栏数、推荐专栏数

    需要管理员权限
    """
    try:
        from datetime import datetime, timedelta

        # 获取今天的开始时间
        today_start = timezone.now().replace(hour=0, minute=0, second=0, microsecond=0)

        # 用户统计
        total_users = User.objects.count()
        today_new_users = User.objects.filter(
            created_at__gte=today_start).count()
        active_users = User.objects.filter(status='active').count()
        admin_users = User.objects.filter(role='admin').count()

        # 博客文章统计
        total_blogs = BlogPost.objects.count()
        today_new_blogs = BlogPost.objects.filter(
            created_at__gte=today_start).count()
        published_blogs = BlogPost.objects.filter(status='published').count()
        draft_blogs = BlogPost.objects.filter(status='draft').count()

        # 专栏统计
        total_columns = Column.objects.count()
        active_columns = Column.objects.filter(status='active').count()
        recommended_columns = Column.objects.filter(
            is_recommended=True, status='active').count()

        # 评论统计
        from apps.comments.models import Comment
        total_comments = Comment.objects.count()
        today_new_comments = Comment.objects.filter(
            created_at__gte=today_start).count()
        active_comments = Comment.objects.filter(status='active').count()

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='view_statistics_overview',
            description='查看系统概览统计',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '获取系统概览成功',
            'data': {
                'users': {
                    'total': total_users,
                    'today_new': today_new_users,
                    'active': active_users,
                    'admin': admin_users
                },
                'blogs': {
                    'total': total_blogs,
                    'today_new': today_new_blogs,
                    'published': published_blogs,
                    'draft': draft_blogs
                },
                'columns': {
                    'total': total_columns,
                    'active': active_columns,
                    'recommended': recommended_columns
                },
                'comments': {
                    'total': total_comments,
                    'today_new': today_new_comments,
                    'active': active_comments
                },
                'generated_at': timezone.now().isoformat()
            }
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取系统概览失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_statistics_user_growth(request):
    """
    用户增长趋势统计接口

    GET /api/v1/admin/statistics/user-growth

    返回最近30天的用户增长数据

    需要管理员权限
    """
    try:
        from datetime import datetime, timedelta
        from django.db.models import Count
        from django.db.models.functions import TruncDate

        # 获取30天前的日期
        thirty_days_ago = timezone.now() - timedelta(days=30)

        # 按日期分组统计用户注册数
        user_growth_data = User.objects.filter(
            created_at__gte=thirty_days_ago
        ).annotate(
            date=TruncDate('created_at')
        ).values('date').annotate(
            count=Count('id')
        ).order_by('date')

        # 生成完整的30天数据（包括没有注册用户的日期）
        growth_data = []
        current_date = thirty_days_ago.date()
        end_date = timezone.now().date()

        # 将查询结果转换为字典，便于查找
        # 注意：不同数据库返回的 date 类型可能不同，统一转换为字符串
        data_dict = {}
        for item in user_growth_data:
            date_key = item['date']
            if hasattr(date_key, 'strftime'):
                date_key = date_key.strftime('%Y-%m-%d')
            data_dict[str(date_key)] = item['count']

        while current_date <= end_date:
            date_str = current_date.strftime('%Y-%m-%d')
            count = data_dict.get(date_str, 0)
            growth_data.append({
                'date': date_str,
                'count': count
            })
            current_date += timedelta(days=1)

        # 计算总增长数和平均日增长
        total_growth = sum(item['count'] for item in growth_data)
        avg_daily_growth = total_growth / 30 if total_growth > 0 else 0

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='view_user_growth_statistics',
            description='查看用户增长趋势统计',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '获取用户增长趋势成功',
            'data': {
                'growth_data': growth_data,
                'summary': {
                    'total_growth': total_growth,
                    'avg_daily_growth': round(avg_daily_growth, 2),
                    'period_days': 30
                },
                'generated_at': timezone.now().isoformat()
            }
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取用户增长趋势失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_statistics_content_growth(request):
    """
    内容增长趋势统计接口

    GET /api/v1/admin/statistics/content-growth

    返回最近30天的内容（博客文章和问题）增长数据

    需要管理员权限
    """
    try:
        from datetime import datetime, timedelta
        from django.db.models import Count
        from django.db.models.functions import TruncDate

        # 获取30天前的日期
        thirty_days_ago = timezone.now() - timedelta(days=30)

        # 按日期分组统计博客文章创建数
        blog_growth_data = BlogPost.objects.filter(
            created_at__gte=thirty_days_ago
        ).annotate(
            date=TruncDate('created_at')
        ).values('date').annotate(
            count=Count('id')
        ).order_by('date')

        # 生成完整的30天数据
        blog_data = []
        current_date = thirty_days_ago.date()
        end_date = timezone.now().date()

        # 将查询结果转换为字典
        blog_dict = {}
        for item in blog_growth_data:
            date_key = item['date']
            if hasattr(date_key, 'strftime'):
                date_key = date_key.strftime('%Y-%m-%d')
            blog_dict[str(date_key)] = item['count']

        while current_date <= end_date:
            date_str = current_date.strftime('%Y-%m-%d')
            blog_count = blog_dict.get(date_str, 0)

            blog_data.append({
                'date': date_str,
                'count': blog_count
            })

            current_date += timedelta(days=1)

        # 计算统计数据
        total_blog_growth = sum(item['count'] for item in blog_data)
        avg_daily_blog_growth = total_blog_growth / 30 if total_blog_growth > 0 else 0

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='view_content_growth_statistics',
            description='查看内容增长趋势统计',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '获取内容增长趋势成功',
            'data': {
                'blog_growth': blog_data,
                'summary': {
                    'total_blog_growth': total_blog_growth,
                    'total_content_growth': total_blog_growth,
                    'avg_daily_blog_growth': round(avg_daily_blog_growth, 2),
                    'period_days': 30
                },
                'generated_at': timezone.now().isoformat()
            }
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取内容增长趋势失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_statistics_active_users(request):
    """
    活跃用户排行榜统计接口

    GET /api/v1/admin/statistics/active-users

    查询参数：
    - limit: 返回数量限制（默认20，最大100）
    - sort_by: 排序方式（post_count/follower_count，默认post_count）

    返回按发帖数或粉丝数排序的用户列表

    需要管理员权限
    """
    try:
        from django.db.models import Count, Sum, Subquery, OuterRef, IntegerField
        from django.db.models.functions import Coalesce
        from apps.interactions.models import Follow

        # 获取查询参数
        limit = int(request.GET.get('limit', 20))
        sort_by = request.GET.get('sort_by', 'post_count').strip()

        # 限制返回数量
        if limit > 100:
            limit = 100
        if limit < 1:
            limit = 20

        # 验证排序方式
        if sort_by not in ['post_count', 'follower_count']:
            sort_by = 'post_count'

        blog_stats_subquery = BlogPost.objects.filter(
            author_id=OuterRef('pk'),
            status='published'
        ).values('author').annotate(
            post_count=Count('id'),
            total_views=Coalesce(Sum('view_count'), 0)
        )
        post_count_subquery = blog_stats_subquery.values('post_count')[:1]
        total_views_subquery = blog_stats_subquery.values('total_views')[:1]
        follower_count_subquery = Follow.objects.filter(
            following_id=OuterRef('pk')
        ).values('following').annotate(
            count=Count('id')
        ).values('count')[:1]

        users_queryset = User.objects.filter(status='active').annotate(
            blog_count=Coalesce(
                Subquery(post_count_subquery, output_field=IntegerField()),
                0
            ),
            total_post_count=Coalesce(
                Subquery(post_count_subquery, output_field=IntegerField()),
                0
            ),
            follower_count=Coalesce(
                Subquery(follower_count_subquery, output_field=IntegerField()),
                0
            ),
            total_views=Coalesce(
                Subquery(total_views_subquery, output_field=IntegerField()),
                0
            )
        )

        if sort_by == 'post_count':
            users_queryset = users_queryset.order_by(
                '-total_post_count', '-id')
        else:
            users_queryset = users_queryset.order_by('-follower_count', '-id')

        users = users_queryset[:limit]

        user_data = [
            {
                'id': user.id,
                'username': user.username,
                'nickname': user.nickname,
                'avatar_url': user.avatar_url,
                'blog_count': user.blog_count,
                'total_post_count': user.total_post_count,
                'follower_count': user.follower_count,
                'total_views': user.total_views,
                'created_at': user.created_at.isoformat()
            }
            for user in users
        ]

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='view_active_users_statistics',
            description=f'查看活跃用户排行榜，排序：{sort_by}，数量：{limit}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '获取活跃用户排行榜成功',
            'data': {
                'users': user_data,
                'sort_by': sort_by,
                'limit': limit,
                'total_count': len(user_data),
                'generated_at': timezone.now().isoformat()
            }
        })

    except ValueError as e:
        return Response({
            'code': 400,
            'message': '请求参数错误',
            'data': None
        }, status=status.HTTP_400_BAD_REQUEST)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取活跃用户排行榜失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_statistics_hot_content(request):
    """
    热门内容排行榜统计接口

    GET /api/v1/admin/statistics/hot-content

    查询参数：
    - limit: 返回数量限制（默认20，最大100）
    - content_type: 内容类型（blog，默认blog）
    - sort_by: 排序方式（hot_score/view_count/collection_count/comment_count，默认hot_score）
    - days: 时间范围（7/30/90，默认30天内的内容）

    热度算法说明：
    hot_score = view_count * 1 + comment_count * 5 + collection_count * 10
    然后应用时间衰减因子：score * (days_since_publish + 1) ^ -0.5

    返回按热度评分排序的内容列表

    需要管理员权限
    """
    try:
        from datetime import timedelta
        import math

        # 获取查询参数
        limit = int(request.GET.get('limit', 20))
        content_type = request.GET.get('content_type', 'blog').strip()
        sort_by = request.GET.get('sort_by', 'hot_score').strip()
        days = int(request.GET.get('days', 30))

        # 参数验证
        if limit > 100:
            limit = 100
        if limit < 1:
            limit = 20

        # 只支持blog类型
        if content_type != 'blog':
            content_type = 'blog'

        if sort_by not in ['hot_score', 'view_count', 'collection_count', 'comment_count']:
            sort_by = 'hot_score'

        if days not in [7, 30, 90]:
            days = 30

        # 计算时间范围
        time_threshold = timezone.now() - timedelta(days=days)

        # 构建查询
        queryset = BlogPost.objects.filter(
            status='published',
            published_at__gte=time_threshold
        ).select_related('author', 'column')

        # 获取所有符合条件的内容
        content_list = list(queryset)

        # 计算热度评分
        now = timezone.now()
        content_with_score = []

        for item in content_list:
            # 基础热度评分
            # 浏览量权重: 1, 评论权重: 5, 收藏权重: 10
            base_score = (
                item.view_count * 1 +
                item.comment_count * 5 +
                item.collection_count * 10
            )

            # 时间衰减因子
            # 使用幂律衰减: score * (days + 1) ^ -0.5
            if item.published_at:
                days_since_publish = (now - item.published_at).days
            else:
                days_since_publish = (now - item.created_at).days

            time_decay = math.pow(days_since_publish + 1, -0.5)
            hot_score = base_score * time_decay

            content_with_score.append({
                'item': item,
                'hot_score': round(hot_score, 2),
                'base_score': base_score,
            })

        # 排序
        if sort_by == 'hot_score':
            content_with_score.sort(key=lambda x: x['hot_score'], reverse=True)
        elif sort_by == 'view_count':
            content_with_score.sort(
                key=lambda x: x['item'].view_count, reverse=True)
        elif sort_by == 'comment_count':
            content_with_score.sort(
                key=lambda x: x['item'].comment_count, reverse=True)
        else:
            content_with_score.sort(
                key=lambda x: x['item'].collection_count, reverse=True)

        # 限制数量
        content_with_score = content_with_score[:limit]

        # 构建返回数据
        content_data = []
        for entry in content_with_score:
            item = entry['item']
            content_data.append({
                'id': item.id,
                'title': item.title,
                'summary': item.summary,
                'author': {
                    'id': item.author.id,
                    'username': item.author.username,
                    'nickname': item.author.nickname
                },
                'column': {
                    'id': item.column.id,
                    'name': item.column.name
                } if item.column else None,
                'view_count': item.view_count,
                'comment_count': item.comment_count,
                'collection_count': item.collection_count,
                'hot_score': entry['hot_score'],
                'base_score': entry['base_score'],
                'published_at': item.published_at.isoformat() if item.published_at else None,
                'created_at': item.created_at.isoformat()
            })

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='view_hot_content_statistics',
            description=f'查看热门内容排行榜，类型：{content_type}，排序：{sort_by}，天数：{days}，数量：{limit}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '获取热门内容排行榜成功',
            'data': {
                'content': content_data,
                'content_type': content_type,
                'sort_by': sort_by,
                'days': days,
                'limit': limit,
                'total_count': len(content_data),
                'algorithm': {
                    'name': 'weighted_time_decay',
                    'formula': 'hot_score = (views*1 + comments*5 + collections*10) * (days+1)^-0.5',
                    'weights': {
                        'view': 1,
                        'comment': 5,
                        'collection': 10
                    }
                },
                'generated_at': timezone.now().isoformat()
            }
        })

    except ValueError as e:
        return Response({
            'code': 400,
            'message': '请求参数错误',
            'data': None
        }, status=status.HTTP_400_BAD_REQUEST)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取热门内容排行榜失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_operation_logs(request):
    """
    操作日志列表接口

    GET /api/v1/admin/logs/

    查询参数：
    - page: 页码（默认1）
    - page_size: 每页数量（默认20）
    - search: 搜索关键词（操作者或操作类型）
    - action_type: 操作类型过滤
    - operator_id: 操作者ID过滤
    - date_from: 开始日期（YYYY-MM-DD）
    - date_to: 结束日期（YYYY-MM-DD）

    需要管理员权限
    """
    try:
        # 获取查询参数
        page = int(request.GET.get('page', 1))
        page_size = int(request.GET.get('page_size', 20))
        search = request.GET.get('search', '').strip()
        action_type = request.GET.get('action_type', '').strip()
        operator_id = request.GET.get('operator_id', '').strip()
        date_from = request.GET.get('date_from', '').strip()
        date_to = request.GET.get('date_to', '').strip()

        # 限制每页数量
        if page_size > 100:
            page_size = 100
        if page_size < 1:
            page_size = 20

        # 构建查询条件
        queryset = OperationLog.objects.select_related('operator').all()

        # 搜索过滤
        if search:
            queryset = queryset.filter(
                Q(operator__username__icontains=search) |
                Q(action_type__icontains=search) |
                Q(description__icontains=search)
            )

        # 操作类型过滤
        if action_type:
            queryset = queryset.filter(action_type=action_type)

        # 操作者过滤
        if operator_id and operator_id.isdigit():
            queryset = queryset.filter(operator_id=int(operator_id))

        # 日期范围过滤
        if date_from:
            try:
                from datetime import datetime
                date_from_obj = datetime.strptime(date_from, '%Y-%m-%d')
                queryset = queryset.filter(created_at__gte=date_from_obj)
            except ValueError:
                pass

        if date_to:
            try:
                from datetime import datetime, timedelta
                date_to_obj = datetime.strptime(date_to, '%Y-%m-%d')
                # 包含当天的所有时间
                date_to_obj = date_to_obj + timedelta(days=1)
                queryset = queryset.filter(created_at__lt=date_to_obj)
            except ValueError:
                pass

        # 排序
        queryset = queryset.order_by('-created_at')

        # 分页
        paginator = Paginator(queryset, page_size)

        if page > paginator.num_pages:
            page = paginator.num_pages if paginator.num_pages > 0 else 1

        page_obj = paginator.get_page(page)

        # 序列化数据
        data = []
        for log in page_obj.object_list:
            data.append({
                'id': log.id,
                'operator': {
                    'id': log.operator.id,
                    'username': log.operator.username,
                    'nickname': log.operator.nickname
                },
                'action_type': log.action_type,
                'target_type': log.target_type,
                'target_id': log.target_id,
                'description': log.description,
                'ip_address': log.ip_address,
                'created_at': log.created_at.strftime('%Y-%m-%d %H:%M:%S')
            })

        return Response({
            'code': 200,
            'message': '获取操作日志列表成功',
            'data': {
                'items': data,
                'total': paginator.count,
                'page': page,
                'page_size': page_size,
                'total_pages': paginator.num_pages
            }
        })

    except ValueError as e:
        return Response({
            'code': 400,
            'message': '请求参数错误',
            'data': None
        }, status=status.HTTP_400_BAD_REQUEST)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取操作日志列表失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_operation_log_statistics(request):
    """
    操作日志统计接口

    GET /api/v1/admin/logs/statistics/

    返回操作日志的统计数据：
    - 按操作类型统计
    - 按操作者统计
    - 最近7天的操作趋势

    需要管理员权限
    """
    try:
        from datetime import datetime, timedelta
        from django.db.models import Count
        from django.db.models.functions import TruncDate

        # 获取统计数据

        # 1. 按操作类型统计
        action_type_stats = OperationLog.objects.values('action_type').annotate(
            count=Count('id')
        ).order_by('-count')

        # 2. 按操作者统计
        operator_stats = OperationLog.objects.values('operator_id', 'operator__username').annotate(
            count=Count('id')
        ).order_by('-count')

        # 3. 最近7天的操作趋势
        seven_days_ago = timezone.now() - timedelta(days=7)
        daily_stats = OperationLog.objects.filter(
            created_at__gte=seven_days_ago
        ).annotate(
            date=TruncDate('created_at')
        ).values('date').annotate(
            count=Count('id')
        ).order_by('date')

        # 生成完整的7天数据
        daily_data = []
        current_date = seven_days_ago.date()
        end_date = timezone.now().date()

        # 将查询结果转换为字典
        stats_dict = {}
        for item in daily_stats:
            date_key = item['date']
            if hasattr(date_key, 'strftime'):
                date_key = date_key.strftime('%Y-%m-%d')
            stats_dict[str(date_key)] = item['count']

        while current_date <= end_date:
            date_str = current_date.strftime('%Y-%m-%d')
            count = stats_dict.get(date_str, 0)
            daily_data.append({
                'date': date_str,
                'count': count
            })
            current_date += timedelta(days=1)

        # 构建返回数据
        action_type_data = []
        for item in action_type_stats[:20]:  # 限制前20个
            action_type_data.append({
                'action_type': item['action_type'],
                'count': item['count']
            })

        operator_data = []
        for item in operator_stats[:20]:  # 限制前20个
            operator_data.append({
                'operator_id': item['operator_id'],
                'operator_username': item['operator__username'],
                'count': item['count']
            })

        return Response({
            'code': 200,
            'message': '获取操作日志统计数据成功',
            'data': {
                'action_type_stats': action_type_data,
                'operator_stats': operator_data,
                'daily_stats': daily_data,
                'summary': {
                    'total_logs': OperationLog.objects.count(),
                    'total_operators': OperationLog.objects.values('operator_id').distinct().count(),
                    'total_action_types': OperationLog.objects.values('action_type').distinct().count(),
                    'period_days': 7
                },
                'generated_at': timezone.now().isoformat()
            }
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取操作日志统计数据失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ==================== 标签管理接口 ====================

@api_view(['GET', 'POST'])
@permission_classes([IsAdminUser])
def admin_tag_list_create(request):
    """
    标签列表和创建接口（管理）

    GET /api/v1/admin/tags/ - 获取标签列表
    POST /api/v1/admin/tags/ - 创建新标签

    需要管理员权限
    """
    if request.method == 'GET':
        # 获取标签列表逻辑
        try:
            # 获取查询参数
            page = int(request.GET.get('page', 1))
            page_size = int(request.GET.get('page_size', 20))
            search = request.GET.get('search', '').strip()
            sort = request.GET.get('sort', 'usage_count').strip()
            order = request.GET.get('order', 'desc').strip()

            # 限制每页数量
            if page_size > 100:
                page_size = 100
            if page_size < 1:
                page_size = 20

            # 验证排序参数
            if sort not in ['usage_count', 'name', 'created_at']:
                sort = 'usage_count'

            if order not in ['asc', 'desc']:
                order = 'desc'

            # 构建查询条件
            queryset = Tag.objects.all()

            # 搜索过滤
            if search:
                queryset = queryset.filter(name__icontains=search)

            # 排序
            order_prefix = '-' if order == 'desc' else ''
            queryset = queryset.order_by(f'{order_prefix}{sort}')

            # 分页
            from django.core.paginator import Paginator
            paginator = Paginator(queryset, page_size)

            if page > paginator.num_pages:
                page = paginator.num_pages if paginator.num_pages > 0 else 1

            page_obj = paginator.get_page(page)

            # 序列化数据
            serializer = AdminTagListSerializer(
                page_obj.object_list, many=True)

            # 记录操作日志
            log_admin_operation(
                operator=request.user,
                action_type='view_tag_list',
                description=f'查看标签列表，页码：{page}，搜索：{search}，排序：{sort}',
                ip_address=get_client_ip(request)
            )

            return Response({
                'code': 200,
                'message': '获取标签列表成功',
                'data': {
                    'items': serializer.data,
                    'total': paginator.count,
                    'page': page,
                    'page_size': page_size,
                    'total_pages': paginator.num_pages
                }
            })

        except ValueError as e:
            return Response({
                'code': 400,
                'message': '请求参数错误',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'获取标签列表失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    elif request.method == 'POST':
        # 创建标签逻辑
        try:
            # 验证请求数据
            serializer = AdminTagCreateSerializer(data=request.data)
            if not serializer.is_valid():
                return Response({
                    'code': 400,
                    'message': serializer.errors,
                    'errors': serializer.errors
                }, status=status.HTTP_400_BAD_REQUEST)

            # 创建标签
            tag = serializer.save()

            # 记录操作日志
            log_admin_operation(
                operator=request.user,
                action_type='create_tag',
                target_type='tag',
                target_id=tag.id,
                description=f'创建标签：{tag.name}',
                ip_address=get_client_ip(request)
            )

            # 返回创建的标签信息
            response_serializer = AdminTagDetailSerializer(tag)

            return Response({
                'code': 201,
                'message': '标签创建成功',
                'data': response_serializer.data
            }, status=status.HTTP_201_CREATED)

        except Exception as e:
            return Response({
                'code': 500,
                'message': f'创建标签失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminUser])
def admin_tag_detail_update_delete(request, tag_id):
    """
    标签详情、更新和删除接口（管理）

    GET /api/v1/admin/tags/{tag_id}/ - 获取标签详情
    PUT /api/v1/admin/tags/{tag_id}/ - 更新标签
    DELETE /api/v1/admin/tags/{tag_id}/ - 删除标签

    需要管理员权限
    """
    if request.method == 'GET':
        # 获取标签详情逻辑
        try:
            # 查找标签
            tag = Tag.objects.get(id=tag_id)

            # 序列化数据
            serializer = AdminTagDetailSerializer(tag)

            # 记录操作日志
            log_admin_operation(
                operator=request.user,
                action_type='view_tag_detail',
                target_type='tag',
                target_id=tag_id,
                description=f'查看标签详情：{tag.name}',
                ip_address=get_client_ip(request)
            )

            return Response({
                'code': 200,
                'message': '获取标签详情成功',
                'data': serializer.data
            })

        except Tag.DoesNotExist:
            return Response({
                'code': 404,
                'message': '标签不存在',
                'data': None
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'获取标签详情失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    elif request.method == 'PUT':
        # 更新标签逻辑
        try:
            # 查找标签
            tag = Tag.objects.get(id=tag_id)

            # 保存原始名称
            old_name = tag.name

            # 验证请求数据
            serializer = AdminTagUpdateSerializer(tag, data=request.data)
            if not serializer.is_valid():
                return Response({
                    'code': 400,
                    'message': serializer.errors,
                    'errors': serializer.errors
                }, status=status.HTTP_400_BAD_REQUEST)

            # 更新标签
            updated_tag = serializer.save()

            # 记录操作日志
            log_admin_operation(
                operator=request.user,
                action_type='update_tag',
                target_type='tag',
                target_id=tag_id,
                description=f'更新标签：{old_name} -> {updated_tag.name}',
                ip_address=get_client_ip(request)
            )

            # 返回更新后的标签信息
            response_serializer = AdminTagDetailSerializer(updated_tag)

            return Response({
                'code': 200,
                'message': '标签更新成功',
                'data': response_serializer.data
            })

        except Tag.DoesNotExist:
            return Response({
                'code': 404,
                'message': '标签不存在',
                'data': None
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'更新标签失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    elif request.method == 'DELETE':
        # 删除标签逻辑
        try:
            # 查找标签
            tag = Tag.objects.get(id=tag_id)

            # 保存标签信息用于日志
            tag_name = tag.name
            blog_count = BlogPostTag.objects.filter(tag=tag).count()

            # 删除所有关联关系
            BlogPostTag.objects.filter(tag=tag).delete()

            # 删除标签
            tag.delete()

            # 记录操作日志
            log_admin_operation(
                operator=request.user,
                action_type='delete_tag',
                target_type='tag',
                target_id=tag_id,
                description=f'删除标签：{tag_name}，移除了{blog_count}个博客的关联',
                ip_address=get_client_ip(request)
            )

            return Response({
                'code': 200,
                'message': '标签删除成功',
                'data': {
                    'tag_id': tag_id,
                    'tag_name': tag_name,
                    'removed_blog_associations': blog_count
                }
            })

        except Tag.DoesNotExist:
            return Response({
                'code': 404,
                'message': '标签不存在',
                'data': None
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'删除标签失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_tag_list(request):
    """
    获取标签列表接口（管理）

    GET /api/v1/admin/tags

    查询参数：
    - page: 页码（默认1）
    - page_size: 每页数量（默认20）
    - search: 搜索关键词（标签名称）
    - sort: 排序方式（usage_count/name/created_at，默认usage_count）
    - order: 排序顺序（asc/desc，默认desc）

    需要管理员权限
    """
    try:
        # 获取查询参数
        page = int(request.GET.get('page', 1))
        page_size = int(request.GET.get('page_size', 20))
        search = request.GET.get('search', '').strip()
        sort = request.GET.get('sort', 'usage_count').strip()
        order = request.GET.get('order', 'desc').strip()

        # 限制每页数量
        if page_size > 100:
            page_size = 100
        if page_size < 1:
            page_size = 20

        # 验证排序参数
        if sort not in ['usage_count', 'name', 'created_at']:
            sort = 'usage_count'

        if order not in ['asc', 'desc']:
            order = 'desc'

        # 构建查询条件
        queryset = Tag.objects.all()

        # 搜索过滤
        if search:
            queryset = queryset.filter(name__icontains=search)

        # 排序
        order_prefix = '-' if order == 'desc' else ''
        queryset = queryset.order_by(f'{order_prefix}{sort}')

        # 分页
        paginator = Paginator(queryset, page_size)

        if page > paginator.num_pages:
            page = paginator.num_pages if paginator.num_pages > 0 else 1

        page_obj = paginator.get_page(page)

        # 序列化数据
        serializer = AdminTagListSerializer(page_obj.object_list, many=True)

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='view_tag_list',
            description=f'查看标签列表，页码：{page}，搜索：{search}，排序：{sort}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '获取标签列表成功',
            'data': {
                'items': serializer.data,
                'total': paginator.count,
                'page': page,
                'page_size': page_size,
                'total_pages': paginator.num_pages
            }
        })

    except ValueError as e:
        return Response({
            'code': 400,
            'message': '请求参数错误',
            'data': None
        }, status=status.HTTP_400_BAD_REQUEST)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取标签列表失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_tag_detail(request, tag_id):
    """
    获取标签详情接口（管理）

    GET /api/v1/admin/tags/{tag_id}

    返回标签的详细信息和使用情况

    需要管理员权限
    """
    try:
        # 查找标签
        tag = Tag.objects.get(id=tag_id)

        # 序列化数据
        serializer = AdminTagDetailSerializer(tag)

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='view_tag_detail',
            target_type='tag',
            target_id=tag_id,
            description=f'查看标签详情：{tag.name}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '获取标签详情成功',
            'data': serializer.data
        })

    except Tag.DoesNotExist:
        return Response({
            'code': 404,
            'message': '标签不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取标签详情失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_create_tag(request):
    """
    创建标签接口（管理）

    POST /api/v1/admin/tags

    请求体：
    - name: 标签名称

    需要管理员权限
    """
    try:
        # 验证请求数据
        serializer = AdminTagCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response({
                'code': 400,
                'message': '请求参数错误',
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        # 创建标签
        tag = serializer.save()

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='create_tag',
            target_type='tag',
            target_id=tag.id,
            description=f'创建标签：{tag.name}',
            ip_address=get_client_ip(request)
        )

        # 返回创建的标签信息
        response_serializer = AdminTagDetailSerializer(tag)

        return Response({
            'code': 201,
            'message': '标签创建成功',
            'data': response_serializer.data
        }, status=status.HTTP_201_CREATED)

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'创建标签失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['PUT'])
@permission_classes([IsAdminUser])
def admin_update_tag(request, tag_id):
    """
    更新标签接口（管理）

    PUT /api/v1/admin/tags/{tag_id}

    请求体：
    - name: 标签名称

    需要管理员权限
    """
    try:
        # 查找标签
        tag = Tag.objects.get(id=tag_id)

        # 保存原始名称
        old_name = tag.name

        # 验证请求数据
        serializer = AdminTagUpdateSerializer(tag, data=request.data)
        if not serializer.is_valid():
            return Response({
                'code': 400,
                'message': '请求参数错误',
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        # 更新标签
        updated_tag = serializer.save()

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='update_tag',
            target_type='tag',
            target_id=tag_id,
            description=f'更新标签：{old_name} -> {updated_tag.name}',
            ip_address=get_client_ip(request)
        )

        # 返回更新后的标签信息
        response_serializer = AdminTagDetailSerializer(updated_tag)

        return Response({
            'code': 200,
            'message': '标签更新成功',
            'data': response_serializer.data
        })

    except Tag.DoesNotExist:
        return Response({
            'code': 404,
            'message': '标签不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'更新标签失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['DELETE'])
@permission_classes([IsAdminUser])
def admin_delete_tag(request, tag_id):
    """
    删除标签接口（管理）

    DELETE /api/v1/admin/tags/{tag_id}

    删除标签并移除所有关联内容的该标签

    需要管理员权限
    """
    try:
        # 查找标签
        tag = Tag.objects.get(id=tag_id)

        # 保存标签信息用于日志
        tag_name = tag.name
        blog_count = BlogPostTag.objects.filter(tag=tag).count()

        # 删除所有关联关系
        BlogPostTag.objects.filter(tag=tag).delete()

        # 删除标签
        tag.delete()

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='delete_tag',
            target_type='tag',
            target_id=tag_id,
            description=f'删除标签：{tag_name}，移除了{blog_count}个博客的关联',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '标签删除成功',
            'data': {
                'tag_id': tag_id,
                'tag_name': tag_name,
                'removed_blog_associations': blog_count
            }
        })

    except Tag.DoesNotExist:
        return Response({
            'code': 404,
            'message': '标签不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'删除标签失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_merge_tag(request, source_tag_id):
    """
    合并标签接口（管理）

    POST /api/v1/admin/tags/{source_tag_id}/merge/

    请求体：
    - target_tag_id: 目标标签ID

    将源标签的所有关联内容转移到目标标签，然后删除源标签

    需要管理员权限
    """
    try:
        # 查找源标签
        source_tag = Tag.objects.get(id=source_tag_id)

        # 验证请求数据
        serializer = AdminTagMergeSerializer(
            data=request.data,
            context={'source_tag_id': source_tag_id}
        )
        if not serializer.is_valid():
            return Response({
                'code': 400,
                'message': '请求参数错误',
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        target_tag_id = serializer.validated_data['target_tag_id']

        # 查找目标标签
        target_tag = Tag.objects.get(id=target_tag_id)

        # 保存信息用于日志和响应
        source_tag_name = source_tag.name
        target_tag_name = target_tag.name

        # 统计要转移的关联数量
        blog_associations = BlogPostTag.objects.filter(tag=source_tag)

        blog_count = blog_associations.count()

        # 使用数据库事务确保数据一致性
        from django.db import transaction

        with transaction.atomic():
            # 转移博客标签关联
            for blog_tag in blog_associations:
                # 检查目标标签是否已经关联到该博客
                if not BlogPostTag.objects.filter(
                    blog_post=blog_tag.blog_post,
                    tag=target_tag
                ).exists():
                    # 更新关联到目标标签
                    blog_tag.tag = target_tag
                    blog_tag.save()
                else:
                    # 如果已经存在关联，直接删除源关联
                    blog_tag.delete()

            # 更新目标标签的使用计数
            target_tag.usage_count = BlogPostTag.objects.filter(
                tag=target_tag).count()
            target_tag.save()

            # 删除源标签
            source_tag.delete()

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='merge_tag',
            target_type='tag',
            target_id=target_tag_id,
            description=f'合并标签：{source_tag_name} -> {target_tag_name}，转移了{blog_count}个博客的关联',
            ip_address=get_client_ip(request)
        )

        # 返回合并后的目标标签信息
        response_serializer = AdminTagDetailSerializer(target_tag)

        return Response({
            'code': 200,
            'message': '标签合并成功',
            'data': {
                'merged_tag': response_serializer.data,
                'merge_info': {
                    'source_tag_name': source_tag_name,
                    'target_tag_name': target_tag_name,
                    'transferred_blog_associations': blog_count
                }
            }
        })

    except Tag.DoesNotExist:
        return Response({
            'code': 404,
            'message': '标签不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'合并标签失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET', 'PUT'])
@permission_classes([IsAdminUser])
def admin_system_configs(request):
    """
    系统配置管理接口（管理）

    GET /api/v1/admin/configs - 获取所有系统配置
    PUT /api/v1/admin/configs - 更新系统配置

    支持配置：
    - site_name: 网站名称
    - site_description: 网站描述
    - contact_email: 联系邮箱
    - allow_registration: 是否允许用户注册 (true/false)
    - content_review_mode: 内容审核模式 (auto/manual)
    - max_upload_size: 最大上传文件大小（字节）
    - allowed_file_types: 允许的文件类型（逗号分隔）

    需要管理员权限
    """
    if request.method == 'GET':
        try:
            # 获取所有系统配置
            configs = SystemConfig.objects.all()

            # 如果没有配置，创建默认配置
            if not configs.exists():
                default_configs = [
                    {'key': 'site_name', 'value': '社区博客系统', 'description': '网站名称'},
                    {'key': 'site_description',
                        'value': '一个基于Django和Vue3的社区博客系统', 'description': '网站描述'},
                    {'key': 'contact_email', 'value': 'admin@example.com',
                        'description': '联系邮箱'},
                    {'key': 'allow_registration', 'value': 'true',
                        'description': '是否允许用户注册'},
                    {'key': 'content_review_mode',
                        'value': 'auto', 'description': '内容审核模式'},
                    {'key': 'max_upload_size', 'value': '5242880',
                        'description': '最大上传文件大小（字节）'},
                    {'key': 'allowed_file_types', 'value': 'jpg,jpeg,png,gif,webp',
                        'description': '允许的文件类型（逗号分隔）'},
                    {'key': 'password_min_length',
                        'value': '6', 'description': '密码最小长度'},
                    {'key': 'password_max_length',
                        'value': '50', 'description': '密码最大长度'},
                    {'key': 'password_require_letter',
                        'value': 'true', 'description': '密码是否需要字母'},
                    {'key': 'password_require_number',
                        'value': 'true', 'description': '密码是否需要数字'},
                    {'key': 'password_require_symbol',
                        'value': 'false', 'description': '密码是否需要符号'},
                    {'key': 'password_min_types', 'value': '2',
                        'description': '密码最少需要包含的字符类型数量（字母、数字、符号）'},
                ]

                for config_data in default_configs:
                    SystemConfig.objects.create(**config_data)

                configs = SystemConfig.objects.all()

            # 序列化配置数据
            serializer = AdminSystemConfigSerializer(configs, many=True)

            # 转换为字典格式便于前端使用
            config_dict = {}
            for config in serializer.data:
                config_dict[config['key']] = {
                    'value': config['value'],
                    'description': config['description'],
                    'updated_at': config['updated_at']
                }

            return Response({
                'code': 200,
                'message': '获取系统配置成功',
                'data': {
                    'configs': config_dict,
                    'total': len(config_dict)
                }
            })

        except Exception as e:
            return Response({
                'code': 500,
                'message': f'获取系统配置失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    elif request.method == 'PUT':
        try:
            # 验证请求数据
            serializer = AdminSystemConfigUpdateSerializer(data=request.data)
            if not serializer.is_valid():
                return Response({
                    'code': 400,
                    'message': '请求参数错误',
                    'errors': serializer.errors
                }, status=status.HTTP_400_BAD_REQUEST)

            validated_configs = serializer.validated_data['configs']

            # 使用数据库事务确保数据一致性
            from django.db import transaction

            updated_configs = []

            with transaction.atomic():
                for key, value in validated_configs.items():
                    # 获取配置描述
                    config_descriptions = {
                        'site_name': '网站名称',
                        'site_description': '网站描述',
                        'contact_email': '联系邮箱',
                        'allow_registration': '是否允许用户注册',
                        'content_review_mode': '内容审核模式',
                        'max_upload_size': '最大上传文件大小（字节）',
                        'allowed_file_types': '允许的文件类型（逗号分隔）',
                        'password_min_length': '密码最小长度',
                        'password_max_length': '密码最大长度',
                        'password_require_letter': '密码是否需要字母',
                        'password_require_number': '密码是否需要数字',
                        'password_require_symbol': '密码是否需要符号',
                        'password_min_types': '密码最少需要包含的字符类型数量',
                    }

                    # 更新或创建配置
                    config, created = SystemConfig.objects.update_or_create(
                        key=key,
                        defaults={
                            'value': value,
                            'description': config_descriptions.get(key, '')
                        }
                    )

                    updated_configs.append({
                        'key': config.key,
                        'value': config.value,
                        'description': config.description,
                        'updated_at': config.updated_at.isoformat(),
                        'action': 'created' if created else 'updated'
                    })

            # 记录操作日志
            log_admin_operation(
                operator=request.user,
                action_type='update_system_config',
                target_type='system_config',
                target_id=None,
                description=f'更新了{len(updated_configs)}个系统配置项: {", ".join(validated_configs.keys())}',
                ip_address=get_client_ip(request)
            )

            return Response({
                'code': 200,
                'message': '更新系统配置成功',
                'data': {
                    'updated_configs': updated_configs,
                    'total_updated': len(updated_configs)
                }
            })

        except Exception as e:
            return Response({
                'code': 500,
                'message': f'更新系统配置失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET', 'PUT'])
@permission_classes([IsAdminUser])
def admin_moderation_config(request):
    """
    审核配置管理接口

    GET /api/v1/admin/moderation-config - 获取审核配置
    PUT /api/v1/admin/moderation-config - 更新审核配置

    支持配置：
    - admin_emails: 管理员邮箱列表（逗号分隔）
    - auto_block_levels: 自动拦截的风险等级（逗号分隔）
    - warn_levels: 警告的风险等级（逗号分隔）
    - enable_email_notification: 是否启用邮件通知
    - enable_websocket_notification: 是否启用 WebSocket 通知
    """
    if request.method == 'GET':
        try:
            config_keys = [
                'moderation_admin_emails',
                'moderation_auto_block_levels',
                'moderation_warn_levels',
                'moderation_enable_email_notification',
                'moderation_enable_websocket_notification',
            ]

            configs = SystemConfig.objects.filter(key__in=config_keys)
            config_dict = {config.key: config.value for config in configs}

            default_descriptions = {
                'moderation_admin_emails': '审核通知邮箱列表（多个邮箱用逗号分隔）',
                'moderation_auto_block_levels': '自动拦截的风险等级（HIGH,CRITICAL）',
                'moderation_warn_levels': '警告的风险等级（LOW,MEDIUM）',
                'moderation_enable_email_notification': '是否启用邮件通知',
                'moderation_enable_websocket_notification': '是否启用 WebSocket 实时通知',
            }

            if not config_dict.get('moderation_admin_emails'):
                from django.conf import settings
                default_emails = getattr(
                    settings, 'MODERATION_ADMIN_EMAILS', [])
                config_dict['moderation_admin_emails'] = ','.join(
                    default_emails) if default_emails else ''

            if not config_dict.get('moderation_auto_block_levels'):
                config_dict['moderation_auto_block_levels'] = 'HIGH,CRITICAL'

            if not config_dict.get('moderation_warn_levels'):
                config_dict['moderation_warn_levels'] = 'LOW,MEDIUM'

            if not config_dict.get('moderation_enable_email_notification'):
                config_dict['moderation_enable_email_notification'] = 'true'

            if not config_dict.get('moderation_enable_websocket_notification'):
                config_dict['moderation_enable_websocket_notification'] = 'true'

            return Response({
                'code': 200,
                'message': '获取审核配置成功',
                'data': {
                    'admin_emails': config_dict.get('moderation_admin_emails', ''),
                    'auto_block_levels': config_dict.get('moderation_auto_block_levels', 'HIGH,CRITICAL'),
                    'warn_levels': config_dict.get('moderation_warn_levels', 'LOW,MEDIUM'),
                    'enable_email_notification': config_dict.get('moderation_enable_email_notification', 'true') == 'true',
                    'enable_websocket_notification': config_dict.get('moderation_enable_websocket_notification', 'true') == 'true',
                    'descriptions': default_descriptions
                }
            })

        except Exception as e:
            return Response({
                'code': 500,
                'message': f'获取审核配置失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    elif request.method == 'PUT':
        try:
            data = request.data
            updated_configs = []

            config_mapping = {
                'admin_emails': ('moderation_admin_emails', '审核通知邮箱列表（多个邮箱用逗号分隔）'),
                'auto_block_levels': ('moderation_auto_block_levels', '自动拦截的风险等级'),
                'warn_levels': ('moderation_warn_levels', '警告的风险等级'),
                'enable_email_notification': ('moderation_enable_email_notification', '是否启用邮件通知'),
                'enable_websocket_notification': ('moderation_enable_websocket_notification', '是否启用 WebSocket 实时通知'),
            }

            with transaction.atomic():
                for field, (key, description) in config_mapping.items():
                    if field in data:
                        value = data[field]
                        if isinstance(value, bool):
                            value = 'true' if value else 'false'
                        elif isinstance(value, list):
                            value = ','.join(value)

                        config, created = SystemConfig.objects.update_or_create(
                            key=key,
                            defaults={
                                'value': str(value),
                                'description': description
                            }
                        )

                        updated_configs.append({
                            'key': key,
                            'value': str(value),
                            'created': created
                        })

            log_admin_operation(
                operator=request.user,
                action_type='update_moderation_config',
                target_type='moderation_config',
                description=f'更新了审核配置: {", ".join([c["key"] for c in updated_configs])}',
                ip_address=get_client_ip(request)
            )

            return Response({
                'code': 200,
                'message': '更新审核配置成功',
                'data': {
                    'updated_configs': updated_configs,
                    'total_updated': len(updated_configs)
                }
            })

        except Exception as e:
            return Response({
                'code': 500,
                'message': f'更新审核配置失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([AllowAny])
def get_password_policy(request):
    """
    获取密码策略配置（公开接口）

    GET /api/v1/admin/password-policy/

    返回密码策略配置，供前端注册页面使用
    """
    try:
        password_keys = [
            'password_min_length',
            'password_max_length',
            'password_require_letter',
            'password_require_number',
            'password_require_symbol',
            'password_min_types',
        ]

        configs = SystemConfig.objects.filter(key__in=password_keys)

        policy = {
            'min_length': 6,
            'max_length': 50,
            'require_letter': True,
            'require_number': True,
            'require_symbol': False,
            'min_types': 2,
        }

        for config in configs:
            if config.key == 'password_min_length':
                policy['min_length'] = int(config.value)
            elif config.key == 'password_max_length':
                policy['max_length'] = int(config.value)
            elif config.key == 'password_require_letter':
                policy['require_letter'] = config.value.lower() == 'true'
            elif config.key == 'password_require_number':
                policy['require_number'] = config.value.lower() == 'true'
            elif config.key == 'password_require_symbol':
                policy['require_symbol'] = config.value.lower() == 'true'
            elif config.key == 'password_min_types':
                policy['min_types'] = int(config.value)

        return Response({
            'code': 200,
            'message': '获取密码策略成功',
            'data': policy
        })

    except Exception as e:
        return Response({
            'code': 200,
            'message': '获取密码策略成功（使用默认值）',
            'data': {
                'min_length': 6,
                'max_length': 50,
                'require_letter': True,
                'require_number': True,
                'require_symbol': False,
                'min_types': 2,
            }
        })


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_operation_logs(request):
    """
    获取操作日志列表接口（管理）

    查询参数:
    - page: 页码（默认1）
    - page_size: 每页数量（默认20，最大100）
    - operator_id: 操作者ID过滤
    - action_type: 操作类型过滤
    - target_type: 目标类型过滤
    - date_from: 开始日期过滤（YYYY-MM-DD格式）
    - date_to: 结束日期过滤（YYYY-MM-DD格式）
    - search: 搜索关键词（搜索操作者用户名和描述）

    需要管理员权限
    """
    try:
        # 获取查询参数
        page = int(request.GET.get('page', 1))
        page_size = min(int(request.GET.get('page_size', 20)), 100)
        operator_id = request.GET.get('operator_id')
        action_type = request.GET.get('action_type')
        target_type = request.GET.get('target_type')
        date_from = request.GET.get('date_from')
        date_to = request.GET.get('date_to')
        search = request.GET.get('search', '').strip()

        # 构建查询
        queryset = OperationLog.objects.select_related('operator').all()

        # 操作者过滤
        if operator_id:
            queryset = queryset.filter(operator_id=operator_id)

        # 操作类型过滤
        if action_type:
            queryset = queryset.filter(action_type=action_type)

        # 目标类型过滤
        if target_type:
            queryset = queryset.filter(target_type=target_type)

        # 日期范围过滤
        if date_from:
            try:
                from datetime import datetime
                date_from_obj = datetime.strptime(date_from, '%Y-%m-%d').date()
                queryset = queryset.filter(created_at__date__gte=date_from_obj)
            except ValueError:
                pass

        if date_to:
            try:
                from datetime import datetime
                date_to_obj = datetime.strptime(date_to, '%Y-%m-%d').date()
                queryset = queryset.filter(created_at__date__lte=date_to_obj)
            except ValueError:
                pass

        # 搜索过滤
        if search:
            from django.db.models import Q
            queryset = queryset.filter(
                Q(operator__username__icontains=search) |
                Q(description__icontains=search)
            )

        # 排序
        queryset = queryset.order_by('-created_at')

        # 分页
        from django.core.paginator import Paginator
        paginator = Paginator(queryset, page_size)

        if page > paginator.num_pages:
            page = paginator.num_pages if paginator.num_pages > 0 else 1

        page_obj = paginator.get_page(page)

        # 序列化数据
        logs_data = []
        for log in page_obj:
            log_data = {
                'id': log.id,
                'operator': {
                    'id': log.operator.id,
                    'username': log.operator.username,
                    'nickname': log.operator.nickname or log.operator.username
                },
                'action_type': log.action_type,
                'target_type': log.target_type,
                'target_id': log.target_id,
                'description': log.description,
                'ip_address': log.ip_address,
                'created_at': log.created_at.strftime('%Y-%m-%d %H:%M:%S')
            }
            logs_data.append(log_data)

        return Response({
            'code': 200,
            'message': '获取操作日志成功',
            'data': {
                'items': logs_data,
                'total': paginator.count,
                'page': page,
                'page_size': page_size,
                'total_pages': paginator.num_pages
            }
        })

    except ValueError as e:
        return Response({
            'code': 400,
            'message': '请求参数错误',
            'data': None
        }, status=status.HTTP_400_BAD_REQUEST)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取操作日志失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_operation_log_statistics(request):
    """
    获取操作日志统计信息接口（管理）

    返回操作类型统计、操作者统计等信息

    需要管理员权限
    """
    try:
        from django.db.models import Count
        from datetime import timedelta
        from django.db.models.functions import TruncDate

        # 获取最近30天的日志
        thirty_days_ago = timezone.now() - timedelta(days=30)
        recent_logs = OperationLog.objects.filter(
            created_at__gte=thirty_days_ago)

        # 操作类型统计
        action_type_stats = list(
            recent_logs.values('action_type')
            .annotate(count=Count('id'))
            .order_by('-count')[:10]
        )

        # 操作者统计
        operator_stats = list(
            recent_logs.select_related('operator')
            .values('operator__id', 'operator__username', 'operator__nickname')
            .annotate(count=Count('id'))
            .order_by('-count')[:10]
        )

        # 格式化操作者统计数据
        formatted_operator_stats = []
        for stat in operator_stats:
            formatted_operator_stats.append({
                'operator_id': stat['operator__id'],
                'username': stat['operator__username'],
                'nickname': stat['operator__nickname'] or stat['operator__username'],
                'count': stat['count']
            })

        # 每日操作统计（最近7天）
        end_date = timezone.now().date()
        start_date = end_date - timedelta(days=6)
        daily_query = OperationLog.objects.filter(
            created_at__date__gte=start_date
        ).annotate(
            date=TruncDate('created_at')
        ).values('date').annotate(
            count=Count('id')
        ).order_by('date')

        daily_map = {}
        for item in daily_query:
            date_key = item['date']
            if hasattr(date_key, 'strftime'):
                date_key = date_key.strftime('%Y-%m-%d')
            daily_map[str(date_key)] = item['count']

        daily_stats = []
        for offset in range(7):
            current_date = start_date + timedelta(days=offset)
            date_str = current_date.strftime('%Y-%m-%d')
            daily_stats.append({
                'date': date_str,
                'count': daily_map.get(date_str, 0)
            })

        return Response({
            'code': 200,
            'message': '获取操作日志统计成功',
            'data': {
                'action_type_stats': action_type_stats,
                'operator_stats': formatted_operator_stats,
                'daily_stats': daily_stats,
                'total_logs_30_days': recent_logs.count()
            }
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取操作日志统计失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ==================== 公告管理接口 ====================

@api_view(['GET', 'POST'])
@permission_classes([IsAdminUser])
def admin_announcements(request):
    """
    公告管理接口（管理）

    GET /api/v1/admin/announcements - 获取公告列表
    POST /api/v1/admin/announcements - 创建公告

    GET 查询参数：
    - page: 页码（默认1）
    - page_size: 每页数量（默认20）
    - status: 状态过滤（draft/published/deleted）
    - type: 类型过滤（notice/warning/important）
    - search: 搜索关键词（标题）

    POST 参数：
    - title: 标题
    - content: 内容
    - type: 类型（notice/warning/important）
    - start_time: 开始时间（可选）
    - end_time: 结束时间（可选）

    返回：
    - 公告列表或创建的公告信息
    """
    if request.method == 'GET':
        try:
            # 获取查询参数
            page = int(request.GET.get('page', 1))
            page_size = int(request.GET.get('page_size', 20))
            status_filter = request.GET.get('status', '')
            type_filter = request.GET.get('type', '')
            search = request.GET.get('search', '').strip()

            # 验证参数
            if page < 1:
                page = 1
            if page_size < 1 or page_size > 100:
                page_size = 20

            # 构建查询
            queryset = Announcement.objects.select_related('creator').all()

            # 状态过滤
            if status_filter and status_filter in ['draft', 'published', 'deleted']:
                queryset = queryset.filter(status=status_filter)

            # 类型过滤
            if type_filter and type_filter in ['notice', 'warning', 'important']:
                queryset = queryset.filter(type=type_filter)

            # 搜索过滤
            if search:
                queryset = queryset.filter(title__icontains=search)

            # 排序
            queryset = queryset.order_by('-created_at')

            # 分页
            paginator = Paginator(queryset, page_size)
            page_obj = paginator.get_page(page)

            # 序列化数据
            serializer = AdminAnnouncementListSerializer(
                page_obj.object_list, many=True)

            return Response({
                'code': 200,
                'message': '获取公告列表成功',
                'data': {
                    'items': serializer.data,
                    'pagination': {
                        'current_page': page,
                        'page_size': page_size,
                        'total_pages': paginator.num_pages,
                        'total_count': paginator.count,
                        'has_next': page_obj.has_next(),
                        'has_previous': page_obj.has_previous()
                    }
                }
            })

        except ValueError as e:
            return Response({
                'code': 400,
                'message': '请求参数错误',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'获取公告列表失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    elif request.method == 'POST':
        try:
            # 验证数据
            serializer = AdminAnnouncementCreateSerializer(data=request.data)
            if not serializer.is_valid():
                return Response({
                    'code': 400,
                    'message': '请求参数错误',
                    'errors': serializer.errors
                }, status=status.HTTP_400_BAD_REQUEST)

            # 创建公告
            announcement = serializer.save(creator=request.user)

            # 记录操作日志
            log_admin_operation(
                operator=request.user,
                action_type='create_announcement',
                target_type='announcement',
                target_id=announcement.id,
                description=f'创建公告: {announcement.title}',
                ip_address=get_client_ip(request)
            )

            # 返回创建的公告信息
            response_serializer = AdminAnnouncementDetailSerializer(
                announcement)

            return Response({
                'code': 201,
                'message': '创建公告成功',
                'data': response_serializer.data
            }, status=status.HTTP_201_CREATED)

        except Exception as e:
            return Response({
                'code': 500,
                'message': f'创建公告失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminUser])
def admin_announcement_detail(request, announcement_id):
    """
    公告详情管理接口（管理）

    GET /api/v1/admin/announcements/{announcement_id} - 获取公告详情
    PUT /api/v1/admin/announcements/{announcement_id} - 更新公告
    DELETE /api/v1/admin/announcements/{announcement_id} - 删除公告

    PUT 参数：
    - title: 标题
    - content: 内容
    - type: 类型（notice/warning/important）
    - start_time: 开始时间（可选）
    - end_time: 结束时间（可选）

    返回：
    - 公告详情信息
    """
    try:
        # 获取公告
        announcement = Announcement.objects.select_related(
            'creator').get(id=announcement_id)
    except Announcement.DoesNotExist:
        return Response({
            'code': 404,
            'message': '公告不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        try:
            serializer = AdminAnnouncementDetailSerializer(announcement)
            return Response({
                'code': 200,
                'message': '获取公告详情成功',
                'data': serializer.data
            })
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'获取公告详情失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    elif request.method == 'PUT':
        try:
            # 验证数据
            serializer = AdminAnnouncementUpdateSerializer(
                announcement, data=request.data)
            if not serializer.is_valid():
                return Response({
                    'code': 400,
                    'message': '请求参数错误',
                    'errors': serializer.errors
                }, status=status.HTTP_400_BAD_REQUEST)

            # 更新公告
            updated_announcement = serializer.save()

            # 记录操作日志
            log_admin_operation(
                operator=request.user,
                action_type='update_announcement',
                target_type='announcement',
                target_id=updated_announcement.id,
                description=f'更新公告: {updated_announcement.title}',
                ip_address=get_client_ip(request)
            )

            # 返回更新后的公告信息
            response_serializer = AdminAnnouncementDetailSerializer(
                updated_announcement)

            return Response({
                'code': 200,
                'message': '更新公告成功',
                'data': response_serializer.data
            })

        except Exception as e:
            return Response({
                'code': 500,
                'message': f'更新公告失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    elif request.method == 'DELETE':
        try:
            # 软删除公告
            announcement.status = 'deleted'
            announcement.save()

            # 记录操作日志
            log_admin_operation(
                operator=request.user,
                action_type='delete_announcement',
                target_type='announcement',
                target_id=announcement.id,
                description=f'删除公告: {announcement.title}',
                ip_address=get_client_ip(request)
            )

            return Response({
                'code': 200,
                'message': '删除公告成功',
                'data': None
            })

        except Exception as e:
            return Response({
                'code': 500,
                'message': f'删除公告失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_announcement_publish(request, announcement_id):
    """
    发布公告接口（管理）

    POST /api/v1/admin/announcements/{announcement_id}/publish - 发布公告

    返回：
    - 发布结果
    """
    try:
        # 获取公告
        announcement = Announcement.objects.get(id=announcement_id)
    except Announcement.DoesNotExist:
        return Response({
            'code': 404,
            'message': '公告不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)

    try:
        # 检查公告状态
        if announcement.status == 'deleted':
            return Response({
                'code': 400,
                'message': '已删除的公告无法发布',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        if announcement.status == 'published':
            return Response({
                'code': 400,
                'message': '公告已经是发布状态',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        # 发布公告
        announcement.status = 'published'
        announcement.save()

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='publish_announcement',
            target_type='announcement',
            target_id=announcement.id,
            description=f'发布公告: {announcement.title}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '发布公告成功',
            'data': None
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'发布公告失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ==================== 举报管理接口 ====================

@api_view(['POST'])
def submit_report(request):
    """
    提交举报接口（用户）

    POST /api/v1/reports/ - 提交举报

    请求体：
    {
        "content_type": "blog",  # blog/comment/user
        "content_id": 1,
        "reason": "spam",  # spam/inappropriate/plagiarism/harassment/false_info/other
        "description": "详细说明"  # 可选
    }

    返回：
    - 举报记录信息
    """
    # 检查用户是否已登录
    if not request.user or not request.user.is_authenticated:
        return Response({
            'code': 401,
            'message': '请先登录',
            'data': None
        }, status=status.HTTP_401_UNAUTHORIZED)

    serializer = ReportCreateSerializer(
        data=request.data, context={'request': request})

    if not serializer.is_valid():
        # 检查是否是重复举报错误
        errors = serializer.errors
        error_messages = []

        # 提取所有错误信息
        for field, messages in errors.items():
            if isinstance(messages, list):
                error_messages.extend(messages)
            else:
                error_messages.append(str(messages))

        # 检查是否包含"已经举报过"的错误
        is_duplicate = any('已经举报过' in str(msg) for msg in error_messages)

        if is_duplicate:
            return Response({
                'code': 409,  # 使用409 Conflict状态码表示重复
                'message': '您已经举报过该内容，我们会尽快处理',
                'data': None,
                'error_type': 'duplicate_report'
            }, status=status.HTTP_409_CONFLICT)

        # 其他验证错误
        return Response({
            'code': 400,
            'message': '参数验证失败',
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)

    try:
        # 创建举报记录（序列化器中已处理重复检查）
        report = serializer.save()

        return Response({
            'code': 201,
            'message': '举报提交成功，我们会尽快处理',
            'data': {
                'report_id': report.id,
                'status': report.status
            }
        }, status=status.HTTP_201_CREATED)

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'提交举报失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


def _normalize_report_status(status_value):
    """兼容历史状态值，统一为当前状态枚举。"""
    alias_map = {
        'processed': 'resolved',
        'ignored': 'rejected',
    }
    return alias_map.get(status_value, status_value)


def _build_report_content_title_map(report_list):
    """
    批量查询举报关联内容标题，避免序列化时逐条查询导致 N+1。
    返回格式: {(content_type, content_id): title}
    """
    report_items = list(report_list)
    grouped_ids = defaultdict(set)
    for report in report_items:
        grouped_ids[report.content_type].add(report.content_id)

    content_title_map = {}

    blog_ids = grouped_ids.get('blog', set())
    if blog_ids:
        for blog_id, title in BlogPost.objects.filter(id__in=blog_ids).values_list('id', 'title'):
            content_title_map[('blog', blog_id)] = title

    comment_ids = grouped_ids.get('comment', set())
    if comment_ids:
        for comment_id, content in Comment.objects.filter(id__in=comment_ids).values_list('id', 'content'):
            snippet = (content or '').strip()
            content_title_map[(
                'comment', comment_id)] = f"评论：{snippet[:30]}{'...' if len(snippet) > 30 else ''}" if snippet else f"评论 #{comment_id}"

    user_ids = grouped_ids.get('user', set())
    if user_ids:
        for user_id, username in User.objects.filter(id__in=user_ids).values_list('id', 'username'):
            content_title_map[('user', user_id)] = f'用户 {username}'

    column_ids = grouped_ids.get('column', set())
    if column_ids:
        for column_id, name in Column.objects.filter(id__in=column_ids).values_list('id', 'name'):
            content_title_map[('column', column_id)] = name

    dynamic_ids = grouped_ids.get('dynamic', set())
    if dynamic_ids:
        for dynamic_id, content in Dynamic.objects.filter(id__in=dynamic_ids).values_list('id', 'content'):
            snippet = (content or '').strip()
            content_title_map[(
                'dynamic', dynamic_id)] = f"动态：{snippet[:30]}{'...' if len(snippet) > 30 else ''}" if snippet else f"动态 #{dynamic_id}"

    return content_title_map


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_report_list(request):
    """
    获取举报列表接口（管理）

    GET /api/v1/admin/reports/ - 获取举报列表

    查询参数：
    - page: 页码（默认1）
    - page_size: 每页数量（默认20）
    - status: 状态筛选（pending/reviewing/resolved/rejected）
    - content_type: 内容类型筛选（blog/comment/user/column/dynamic）

    返回：
    - 举报列表（分页）
    """
    try:
        # 获取查询参数
        page = max(int(request.GET.get('page', 1)), 1)
        page_size = min(max(int(request.GET.get('page_size', 20)), 1), 100)
        status_filter = _normalize_report_status(request.GET.get('status', ''))
        content_type_filter = request.GET.get('content_type', '')

        # 构建查询
        reports = Report.objects.select_related(
            'reporter', 'handler', 'content_author').all()

        # 状态筛选
        if status_filter:
            reports = reports.filter(status=status_filter)

        # 内容类型筛选
        if content_type_filter:
            reports = reports.filter(content_type=content_type_filter)

        # 分页
        paginator = Paginator(reports, page_size)
        page_obj = paginator.get_page(page)

        # 序列化
        report_items = list(page_obj.object_list)
        content_title_map = _build_report_content_title_map(report_items)
        serializer = AdminReportListSerializer(
            report_items,
            many=True,
            context={'content_title_map': content_title_map}
        )

        return Response({
            'code': 200,
            'message': '获取举报列表成功',
            'data': {
                'items': serializer.data,
                'total': paginator.count,
                'page': page,
                'page_size': page_size,
                'total_pages': paginator.num_pages
            }
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取举报列表失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_report_detail(request, report_id):
    """
    获取举报详情接口（管理）

    GET /api/v1/admin/reports/{report_id} - 获取举报详情

    返回：
    - 举报详细信息
    """
    try:
        # 获取举报记录
        report = Report.objects.select_related(
            'reporter', 'handler', 'content_author').get(id=report_id)

        # 序列化
        serializer = AdminReportDetailSerializer(report)

        return Response({
            'code': 200,
            'message': '获取举报详情成功',
            'data': serializer.data
        })

    except Report.DoesNotExist:
        return Response({
            'code': 404,
            'message': '举报记录不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取举报详情失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


def _apply_report_action(report, handle_result):
    """根据处理结果执行内容状态变更，返回默认处理说明。"""
    if handle_result == 'warn':
        return '已警告内容作者'
    if handle_result == 'reject':
        return '举报不成立，已驳回'

    is_delete_action = handle_result == 'delete'

    if report.content_type == 'blog':
        try:
            blog = BlogPost.objects.get(id=report.content_id)
        except BlogPost.DoesNotExist:
            return '被举报的博客已不存在'

        blog.status = 'deleted' if is_delete_action else 'pending_review'
        blog.save(update_fields=['status'])
        return f"已{'删除' if is_delete_action else '下线'}博客：{blog.title}"

    if report.content_type == 'comment':
        try:
            comment = Comment.objects.get(id=report.content_id)
        except Comment.DoesNotExist:
            return '被举报的评论已不存在'

        comment.status = 'deleted' if is_delete_action else 'pending_review'
        comment.save(update_fields=['status'])
        return f"已{'删除' if is_delete_action else '下线'}评论"

    if report.content_type == 'dynamic':
        try:
            dynamic = Dynamic.objects.get(id=report.content_id)
        except Dynamic.DoesNotExist:
            return '被举报的动态已不存在'

        dynamic.status = 'deleted' if is_delete_action else 'pending_review'
        dynamic.save(update_fields=['status'])
        return f"已{'删除' if is_delete_action else '下线'}动态"

    if report.content_type == 'column':
        try:
            column = Column.objects.get(id=report.content_id)
        except Column.DoesNotExist:
            return '被举报的专栏已不存在'

        if is_delete_action:
            column.status = 'deleted'
            column.save(update_fields=['status'])
            return f'已删除专栏：{column.name}'
        return '专栏不支持隐藏状态，已记录并标记举报为已处理'

    if report.content_type == 'user':
        try:
            target_user = User.objects.get(id=report.content_id)
        except User.DoesNotExist:
            return '被举报的用户已不存在'

        if target_user.role == 'admin':
            return '目标用户为管理员，已记录处理结果但未自动变更账号状态'

        target_user.status = 'deleted' if is_delete_action else 'disabled'
        target_user.save(update_fields=['status'])
        return f"已将用户账号设为{'已删除' if is_delete_action else '禁用'}"

    return '已完成举报处理'


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_handle_report(request, report_id):
    """
    处理举报接口（管理）

    POST /api/v1/admin/reports/{report_id}/handle/ - 处理举报

    请求体：
    {
        "handle_result": "delete",  # delete/hide/warn/reject
        "handle_note": "处理说明"
    }

    返回：
    - 处理结果
    """
    serializer = ReportHandleSerializer(data=request.data)

    if not serializer.is_valid():
        return Response({
            'code': 400,
            'message': serializer.errors,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)

    try:
        handle_result = serializer.validated_data['handle_result']
        handle_note = serializer.validated_data.get('handle_note', '').strip()

        with transaction.atomic():
            try:
                report = (
                    Report.objects
                    .select_for_update()
                    .select_related('reporter', 'content_author')
                    .get(id=report_id)
                )
            except Report.DoesNotExist:
                return Response({
                    'code': 404,
                    'message': '举报记录不存在',
                    'data': None
                }, status=status.HTTP_404_NOT_FOUND)

            if _normalize_report_status(report.status) != 'pending':
                return Response({
                    'code': 409,
                    'message': '该举报已经被处理',
                    'data': None
                }, status=status.HTTP_409_CONFLICT)

            default_note = _apply_report_action(report, handle_result)
            if not handle_note:
                handle_note = default_note

            report.status = 'rejected' if handle_result == 'reject' else 'resolved'
            report.handler = request.user
            report.handle_result = handle_result
            report.handle_note = handle_note
            report.handled_at = timezone.now()
            report.save(update_fields=[
                        'status', 'handler', 'handle_result', 'handle_note', 'handled_at'])

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='handle_report',
            target_type='report',
            target_id=report.id,
            description=f'处理举报: {handle_result} - {handle_note}',
            ip_address=get_client_ip(request)
        )

        # 通知举报者处理结果
        notify_reporter_about_result(report)

        return Response({
            'code': 200,
            'message': '处理举报成功',
            'data': {
                'id': report.id,
                'status': report.status,
                'handle_result': report.handle_result,
                'handle_note': report.handle_note,
                'handled_at': report.handled_at.isoformat()
            }
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'处理举报失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
def my_reports(request):
    """
    获取我的举报记录接口（用户）

    GET /api/v1/reports/my-reports/ - 获取我的举报记录

    返回：
    - 我的举报列表
    """
    # 检查用户是否已登录
    if not request.user or not request.user.is_authenticated:
        return Response({
            'code': 401,
            'message': '请先登录',
            'data': None
        }, status=status.HTTP_401_UNAUTHORIZED)

    try:
        # 获取用户的举报记录
        reports = Report.objects.filter(
            reporter=request.user).order_by('-created_at')

        # 序列化
        serializer = AdminReportListSerializer(reports, many=True)

        return Response({
            'code': 200,
            'message': 'success',
            'data': {
                'items': serializer.data,
                'total': reports.count()
            }
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取举报记录失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
def check_report(request):
    """
    检查是否已举报接口（用户）

    GET /api/v1/reports/check/?content_type=blog&content_id=1 - 检查是否已举报

    返回：
    - 是否已举报
    """
    # 检查用户是否已登录
    if not request.user or not request.user.is_authenticated:
        return Response({
            'code': 401,
            'message': '请先登录',
            'data': None
        }, status=status.HTTP_401_UNAUTHORIZED)

    content_type = request.GET.get('content_type')
    content_id = request.GET.get('content_id')

    if not content_type or not content_id:
        return Response({
            'code': 400,
            'message': '缺少必要参数',
            'data': None
        }, status=status.HTTP_400_BAD_REQUEST)

    try:
        # 检查是否已举报
        exists = Report.objects.filter(
            reporter=request.user,
            content_type=content_type,
            content_id=content_id
        ).exists()

        return Response({
            'code': 200,
            'message': 'success',
            'data': {
                'reported': exists
            }
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'检查失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_report_stats(request):
    """
    获取举报统计接口（管理）

    GET /api/v1/admin/reports/stats/ - 获取举报统计

    返回：
    - 举报统计数据
    """
    try:
        total = Report.objects.count()

        status_counts = Report.objects.aggregate(
            pending=Count('id', filter=Q(status='pending')),
            reviewing=Count('id', filter=Q(status='reviewing')),
            resolved=Count('id', filter=Q(status='resolved')),
            rejected=Count('id', filter=Q(status='rejected')),
            legacy_processed=Count('id', filter=Q(status='processed')),
            legacy_ignored=Count('id', filter=Q(status='ignored')),
        )
        pending = status_counts.get('pending', 0)
        reviewing = status_counts.get('reviewing', 0)
        resolved = status_counts.get(
            'resolved', 0) + status_counts.get('legacy_processed', 0)
        rejected = status_counts.get(
            'rejected', 0) + status_counts.get('legacy_ignored', 0)

        # 统计各类型数量
        type_count_map = {
            item['content_type']: item['count']
            for item in Report.objects.values('content_type').annotate(count=Count('id'))
        }
        by_type = {
            content_type: type_count_map.get(content_type, 0)
            for content_type, _ in Report.CONTENT_TYPE_CHOICES
        }

        # 统计各原因数量
        reason_count_map = {
            item['reason']: item['count']
            for item in Report.objects.values('reason').annotate(count=Count('id'))
        }
        reason_stats = {
            reason_code: {
                'name': reason_name,
                'count': reason_count_map.get(reason_code, 0),
            }
            for reason_code, reason_name in Report.REASON_CHOICES
        }

        return Response({
            'code': 200,
            'message': 'success',
            'data': {
                'total': total,
                'pending': pending,
                'reviewing': reviewing,
                'resolved': resolved,
                'rejected': rejected,
                'by_status': {
                    'pending': pending,
                    'reviewing': reviewing,
                    'resolved': resolved,
                    'rejected': rejected,
                    # 保留历史字段，兼容旧客户端
                    'processed': resolved,
                },
                'by_type': by_type,
                'by_reason': reason_stats
            }
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取统计失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# --- 反馈建议相关视图 ---

@api_view(['POST'])
@permission_classes([AllowAny])
def submit_feedback(request):
    """
    提交反馈建议接口（用户）

    POST /api/v1/feedback/

    参数：
    - type: 反馈类型 (suggestion/bug/complaint/other)
    - content: 详细内容
    - email: 联系邮箱 (可选)
    """
    try:
        serializer = FeedbackCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response({
                'code': 400,
                'message': '请求参数错误',
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        # 保存反馈，关联当前用户（如果已登录）
        user = request.user if request.user.is_authenticated else None
        feedback = serializer.save(user=user)

        # 发送通知邮件给管理员
        notify_admin_about_feedback(feedback)

        return Response({
            'code': 200,
            'message': '感谢您的反馈，我们会尽快处理！',
            'data': {
                'id': feedback.id,
                'created_at': feedback.created_at
            }
        })

    except Exception as e:
        logger.error(f"提交反馈失败: {str(e)}")
        return Response({
            'code': 500,
            'message': f'提交反馈失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_feedback_list(request):
    """
    获取反馈列表接口（管理）

    GET /api/v1/admin/feedbacks/
    """
    try:
        # 获取查询参数
        page = int(request.GET.get('page', 1))
        page_size = int(request.GET.get('page_size', 20))
        status_filter = request.GET.get('status', '')
        type_filter = request.GET.get('type', '')

        # 构建查询
        queryset = Feedback.objects.select_related('user').all()

        if status_filter:
            queryset = queryset.filter(status=status_filter)
        if type_filter:
            queryset = queryset.filter(type=type_filter)

        # 排序
        queryset = queryset.order_by('-created_at')

        # 分页
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)

        # 序列化
        serializer = AdminFeedbackListSerializer(
            page_obj.object_list, many=True)

        return Response({
            'code': 200,
            'message': '获取反馈列表成功',
            'data': {
                'items': serializer.data,
                'total': paginator.count,
                'page': page,
                'page_size': page_size,
                'total_pages': paginator.num_pages
            }
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取反馈列表失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_feedback_detail(request, feedback_id):
    """
    获取反馈详情接口（管理）
    """
    try:
        feedback = Feedback.objects.get(id=feedback_id)
        serializer = AdminFeedbackDetailSerializer(feedback)
        return Response({
            'code': 200,
            'message': '获取反馈详情成功',
            'data': serializer.data
        })
    except Feedback.DoesNotExist:
        return Response({
            'code': 404,
            'message': '反馈不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_handle_feedback(request, feedback_id):
    """
    处理反馈建议接口（管理）

    POST /api/v1/admin/feedbacks/{feedback_id}/handle/

    参数：
    - status: 新状态 (reviewing/resolved/ignored)
    - note: 处理说明
    """
    try:
        feedback = Feedback.objects.get(id=feedback_id)

        new_status = request.data.get('status')
        note = request.data.get('note', '')

        if new_status not in ['reviewing', 'resolved', 'ignored']:
            return Response({
                'code': 400,
                'message': '非法的处理状态',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        # 更新反馈
        feedback.status = new_status
        feedback.handle_note = note
        feedback.handler = request.user
        feedback.handled_at = timezone.now()
        feedback.save()

        # 记录操作日志
        log_admin_operation(
            operator=request.user,
            action_type='handle_feedback',
            target_type='feedback',
            target_id=feedback_id,
            description=f'处理反馈建议，新状态：{feedback.get_status_display()}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '反馈处理成功',
            'data': {
                'id': feedback.id,
                'status': feedback.status
            }
        })

    except Feedback.DoesNotExist:
        return Response({
            'code': 404,
            'message': '反馈不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'处理反馈失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ==================== 敏感词管理接口 ====================


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_sensitive_word_stats(request):
    """
    获取敏感词统计信息

    GET /api/v1/admin/sensitive-words/stats
    """
    try:
        stats = sensitive_word_service.get_stats()
        return Response({
            'code': 200,
            'message': '获取统计信息成功',
            'data': stats
        })
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取统计信息失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET', 'POST'])
@permission_classes([IsAdminUser])
def admin_sensitive_word_category_list(request):
    """
    敏感词分类列表 / 创建分类

    GET /api/v1/admin/sensitive-word-categories
    POST /api/v1/admin/sensitive-word-categories
    """
    if request.method == 'GET':
        try:
            categories = SensitiveWordCategory.objects.all()
            serializer = SensitiveWordCategorySerializer(categories, many=True)
            return Response({
                'code': 200,
                'message': '获取分类列表成功',
                'data': serializer.data
            })
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'获取分类列表失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    elif request.method == 'POST':
        serializer = SensitiveWordCategoryCreateSerializer(data=request.data)

        if not serializer.is_valid():
            return Response({
                'code': 400,
                'message': '数据验证失败',
                'data': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            category = serializer.save()
            log_admin_operation(
                operator=request.user,
                action_type='create_sensitive_word_category',
                target_type='sensitive_word_category',
                target_id=category.id,
                description=f'创建敏感词分类：{category.name}',
                ip_address=get_client_ip(request)
            )
            return Response({
                'code': 200,
                'message': '创建分类成功',
                'data': SensitiveWordCategorySerializer(category).data
            })
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'创建分类失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminUser])
def admin_sensitive_word_category_detail(request, category_id):
    """
    敏感词分类详情 / 更新 / 删除

    GET /api/v1/admin/sensitive-word-categories/{id}
    PUT /api/v1/admin/sensitive-word-categories/{id}
    DELETE /api/v1/admin/sensitive-word-categories/{id}
    """
    try:
        category = SensitiveWordCategory.objects.get(id=category_id)
    except SensitiveWordCategory.DoesNotExist:
        return Response({
            'code': 404,
            'message': '分类不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = SensitiveWordCategorySerializer(category)
        return Response({
            'code': 200,
            'message': '获取分类详情成功',
            'data': serializer.data
        })

    elif request.method == 'PUT':
        serializer = SensitiveWordCategoryCreateSerializer(
            category, data=request.data, partial=True
        )

        if not serializer.is_valid():
            return Response({
                'code': 400,
                'message': '数据验证失败',
                'data': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            category = serializer.save()
            log_admin_operation(
                operator=request.user,
                action_type='update_sensitive_word_category',
                target_type='sensitive_word_category',
                target_id=category.id,
                description=f'更新敏感词分类：{category.name}',
                ip_address=get_client_ip(request)
            )
            return Response({
                'code': 200,
                'message': '更新分类成功',
                'data': SensitiveWordCategorySerializer(category).data
            })
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'更新分类失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    elif request.method == 'DELETE':
        try:
            category_name = category.name
            category.delete()
            log_admin_operation(
                operator=request.user,
                action_type='delete_sensitive_word_category',
                target_type='sensitive_word_category',
                target_id=category_id,
                description=f'删除敏感词分类：{category_name}',
                ip_address=get_client_ip(request)
            )
            return Response({
                'code': 200,
                'message': '删除分类成功',
                'data': None
            })
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'删除分类失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET', 'POST'])
@permission_classes([IsAdminUser])
def admin_sensitive_word_list(request):
    """
    敏感词列表 / 创建敏感词

    GET /api/v1/admin/sensitive-words
    POST /api/v1/admin/sensitive-words
    """
    if request.method == 'GET':
        try:
            page = int(request.GET.get('page', 1))
            page_size = int(request.GET.get('page_size', 20))
            keyword = request.GET.get('keyword', '')
            category_id = request.GET.get('category', '')
            level = request.GET.get('level', '')
            status_filter = request.GET.get('status', 'active')

            words = SensitiveWord.objects.select_related(
                'category', 'created_by').all()

            if keyword:
                words = words.filter(word__icontains=keyword)

            if category_id:
                words = words.filter(category_id=category_id)

            if level:
                words = words.filter(level=level)

            if status_filter:
                words = words.filter(status=status_filter)

            total_count = words.count()

            paginator = Paginator(words, page_size)
            page_obj = paginator.get_page(page)

            serializer = SensitiveWordSerializer(
                page_obj.object_list, many=True)

            return Response({
                'code': 200,
                'message': '获取敏感词列表成功',
                'data': {
                    'items': serializer.data,
                    'total': total_count,
                    'page': page,
                    'page_size': page_size,
                    'total_pages': paginator.num_pages
                }
            })
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'获取敏感词列表失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    elif request.method == 'POST':
        serializer = SensitiveWordCreateSerializer(data=request.data)

        if not serializer.is_valid():
            return Response({
                'code': 400,
                'message': '数据验证失败',
                'data': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        word_text = serializer.validated_data['word']

        if SensitiveWord.objects.filter(word=word_text).exists():
            return Response({
                'code': 400,
                'message': '该敏感词已存在',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            word = serializer.save(created_by=request.user)
            sensitive_word_service.reload(force=True)

            log_admin_operation(
                operator=request.user,
                action_type='create_sensitive_word',
                target_type='sensitive_word',
                target_id=word.id,
                description=f'创建敏感词：{word.word}',
                ip_address=get_client_ip(request)
            )

            return Response({
                'code': 200,
                'message': '创建敏感词成功',
                'data': SensitiveWordSerializer(word).data
            })
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'创建敏感词失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminUser])
def admin_sensitive_word_detail(request, word_id):
    """
    敏感词详情 / 更新 / 删除

    GET /api/v1/admin/sensitive-words/{id}
    PUT /api/v1/admin/sensitive-words/{id}
    DELETE /api/v1/admin/sensitive-words/{id}
    """
    try:
        word = SensitiveWord.objects.select_related(
            'category', 'created_by').get(id=word_id)
    except SensitiveWord.DoesNotExist:
        return Response({
            'code': 404,
            'message': '敏感词不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = SensitiveWordSerializer(word)
        return Response({
            'code': 200,
            'message': '获取敏感词详情成功',
            'data': serializer.data
        })

    elif request.method == 'PUT':
        serializer = SensitiveWordUpdateSerializer(
            word, data=request.data, partial=True
        )

        if not serializer.is_valid():
            return Response({
                'code': 400,
                'message': '数据验证失败',
                'data': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            word = serializer.save()
            sensitive_word_service.reload(force=True)

            log_admin_operation(
                operator=request.user,
                action_type='update_sensitive_word',
                target_type='sensitive_word',
                target_id=word.id,
                description=f'更新敏感词：{word.word}',
                ip_address=get_client_ip(request)
            )

            return Response({
                'code': 200,
                'message': '更新敏感词成功',
                'data': SensitiveWordSerializer(word).data
            })
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'更新敏感词失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    elif request.method == 'DELETE':
        try:
            word_text = word.word
            word.delete()
            sensitive_word_service.reload(force=True)

            log_admin_operation(
                operator=request.user,
                action_type='delete_sensitive_word',
                target_type='sensitive_word',
                target_id=word_id,
                description=f'删除敏感词：{word_text}',
                ip_address=get_client_ip(request)
            )

            return Response({
                'code': 200,
                'message': '删除敏感词成功',
                'data': None
            })
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'删除敏感词失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_sensitive_word_batch_import(request):
    """
    批量导入敏感词

    POST /api/v1/admin/sensitive-words/batch-import
    """
    serializer = SensitiveWordBatchImportSerializer(data=request.data)

    if not serializer.is_valid():
        return Response({
            'code': 400,
            'message': '数据验证失败',
            'data': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)

    words = serializer.validated_data['words']
    category_id = serializer.validated_data.get('category_id')
    level = serializer.validated_data['level']
    action = serializer.validated_data['action']
    source = serializer.validated_data.get('source', '')

    created_count = 0
    skipped_count = 0
    created_words = []

    try:
        for word_text in words:
            if SensitiveWord.objects.filter(word=word_text).exists():
                skipped_count += 1
                continue

            word = SensitiveWord.objects.create(
                word=word_text,
                category_id=category_id,
                level=level,
                action=action,
                source=source or '批量导入',
                created_by=request.user
            )
            created_words.append(word_text)
            created_count += 1

        if created_count > 0:
            sensitive_word_service.reload(force=True)

        log_admin_operation(
            operator=request.user,
            action_type='batch_import_sensitive_words',
            target_type='sensitive_word',
            description=f'批量导入敏感词：成功{created_count}个，跳过{skipped_count}个',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': f'批量导入完成：成功{created_count}个，跳过{skipped_count}个',
            'data': {
                'created_count': created_count,
                'skipped_count': skipped_count,
                'created_words': created_words[:100]
            }
        })
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'批量导入失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_sensitive_word_test(request):
    """
    测试敏感词检测

    POST /api/v1/admin/sensitive-words/test
    """
    serializer = SensitiveWordTestSerializer(data=request.data)

    if not serializer.is_valid():
        return Response({
            'code': 400,
            'message': '数据验证失败',
            'data': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)

    text = serializer.validated_data['text']

    try:
        detected_words = sensitive_word_service.find_all(
            text, include_position=True)
        replaced_text = sensitive_word_service.replace(text)
        is_valid, error_msg, risk_level, _ = sensitive_word_service.validate(
            text)

        return Response({
            'code': 200,
            'message': '检测完成',
            'data': {
                'original_text': text,
                'replaced_text': replaced_text,
                'detected_words': detected_words,
                'detected_count': len(detected_words),
                'is_valid': is_valid,
                'error_msg': error_msg,
                'risk_level': risk_level
            }
        })
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'检测失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_sensitive_word_reload(request):
    """
    重新加载敏感词库

    POST /api/v1/admin/sensitive-words/reload
    """
    try:
        sensitive_word_service.reload(force=True)
        stats = sensitive_word_service.get_stats()

        return Response({
            'code': 200,
            'message': '敏感词库重新加载成功',
            'data': stats
        })
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'重新加载失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET', 'POST'])
@permission_classes([IsAdminUser])
def admin_sensitive_word_whitelist_list(request):
    """
    白名单列表 / 添加白名单

    GET /api/v1/admin/sensitive-words/whitelist
    POST /api/v1/admin/sensitive-words/whitelist
    """
    if request.method == 'GET':
        try:
            whitelist = SensitiveWordWhitelist.objects.select_related(
                'created_by').all()
            serializer = SensitiveWordWhitelistSerializer(whitelist, many=True)
            return Response({
                'code': 200,
                'message': '获取白名单列表成功',
                'data': serializer.data
            })
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'获取白名单列表失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    elif request.method == 'POST':
        serializer = SensitiveWordWhitelistCreateSerializer(data=request.data)

        if not serializer.is_valid():
            return Response({
                'code': 400,
                'message': '数据验证失败',
                'data': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        word_text = serializer.validated_data['word']

        if SensitiveWordWhitelist.objects.filter(word=word_text).exists():
            return Response({
                'code': 400,
                'message': '该词汇已在白名单中',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            whitelist = serializer.save(created_by=request.user)
            sensitive_word_service.reload(force=True)

            return Response({
                'code': 200,
                'message': '添加白名单成功',
                'data': SensitiveWordWhitelistSerializer(whitelist).data
            })
        except Exception as e:
            return Response({
                'code': 500,
                'message': f'添加白名单失败: {str(e)}',
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['DELETE'])
@permission_classes([IsAdminUser])
def admin_sensitive_word_whitelist_delete(request, whitelist_id):
    """
    删除白名单

    DELETE /api/v1/admin/sensitive-words/whitelist/{id}
    """
    try:
        whitelist = SensitiveWordWhitelist.objects.get(id=whitelist_id)
        word_text = whitelist.word
        whitelist.delete()
        sensitive_word_service.reload(force=True)

        return Response({
            'code': 200,
            'message': f'已从白名单移除：{word_text}',
            'data': None
        })
    except SensitiveWordWhitelist.DoesNotExist:
        return Response({
            'code': 404,
            'message': '白名单记录不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'删除白名单失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_moderation_log_list(request):
    """
    文本审查日志列表

    GET /api/v1/admin/moderation-logs
    """
    try:
        page = int(request.GET.get('page', 1))
        page_size = int(request.GET.get('page_size', 20))
        result_filter = request.GET.get('result', '')
        risk_level = request.GET.get('risk_level', '')
        content_type = request.GET.get('content_type', '')

        logs = TextModerationLog.objects.select_related('user', 'moderator').all()

        if result_filter:
            logs = logs.filter(result=result_filter)

        if risk_level:
            logs = logs.filter(risk_level=risk_level)

        if content_type:
            logs = logs.filter(content_type=content_type)

        total_count = logs.count()

        paginator = Paginator(logs, page_size)
        page_obj = paginator.get_page(page)

        serializer = TextModerationLogSerializer(
            page_obj.object_list, many=True)

        # 计算全局统计数据
        all_logs = TextModerationLog.objects.all()
        stats = {
            'total': all_logs.count(),
            'reviewing': all_logs.filter(result='reviewing').count(),
            'rejected': all_logs.filter(result='rejected').count(),
            'approved': all_logs.filter(result='approved').count(),
        }

        return Response({
            'code': 200,
            'message': '获取审查日志成功',
            'data': {
                'items': serializer.data,
                'total': total_count,
                'page': page,
                'page_size': page_size,
                'total_pages': paginator.num_pages,
                'stats': stats
            }
        })
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取审查日志失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_pending_review_list(request):
    """
    获取待审核内容列表

    GET /api/v1/admin/moderation/pending

    查询参数:
    - content_type: 内容类型 (blog, comment, dynamic)
    - page: 页码 (默认1)
    - page_size: 每页数量 (默认20)
    """
    try:
        content_type_filter = request.GET.get('content_type', '')
        page = int(request.GET.get('page', 1))
        page_size = int(request.GET.get('page_size', 20))

        # 初始化结果集
        all_items = []
        total_count = 0

        # 获取博客待审核内容
        if not content_type_filter or content_type_filter == 'blog':
            from apps.blogs.models import BlogPost
            blogs = BlogPost.objects.filter(status='pending_review').select_related('author')
            for blog in blogs:
                all_items.append({
                    'id': blog.id,
                    'content_type': 'blog',
                    'title': blog.title,
                    'content_preview': blog.summary or blog.content_markdown[:200] if blog.content_markdown else '',
                    'author': {
                        'id': blog.author.id,
                        'username': blog.author.username,
                        'avatar': blog.author.avatar_url
                    } if blog.author else None,
                    'created_at': blog.created_at,
                    'updated_at': blog.updated_at
                })

        # 获取评论待审核内容
        if not content_type_filter or content_type_filter == 'comment':
            from apps.comments.models import Comment
            comments = Comment.objects.filter(status='pending_review').select_related('author')
            for comment in comments:
                all_items.append({
                    'id': comment.id,
                    'content_type': 'comment',
                    'title': f'评论: {comment.content[:100]}...',
                    'content_preview': comment.content[:200],
                    'author': {
                        'id': comment.author.id,
                        'username': comment.author.username,
                        'avatar': comment.author.avatar_url
                    } if comment.author else None,
                    'created_at': comment.created_at,
                    'updated_at': comment.updated_at
                })

        # 获取动态待审核内容
        if not content_type_filter or content_type_filter == 'dynamic':
            from apps.dynamics.models import Dynamic
            dynamics = Dynamic.objects.filter(status='pending_review').select_related('user')
            for dynamic in dynamics:
                all_items.append({
                    'id': dynamic.id,
                    'content_type': 'dynamic',
                    'title': f'动态: {dynamic.content[:100]}...',
                    'content_preview': dynamic.content[:200],
                    'author': {
                        'id': dynamic.user.id,
                        'username': dynamic.user.username,
                        'avatar': dynamic.user.avatar_url
                    } if dynamic.user else None,
                    'created_at': dynamic.created_at,
                    'updated_at': dynamic.updated_at
                })

        # 按创建时间倒序排序
        all_items.sort(key=lambda x: x['created_at'], reverse=True)

        total_count = len(all_items)

        # 分页
        start = (page - 1) * page_size
        end = start + page_size
        paginated_items = all_items[start:end]

        return Response({
            'code': 200,
            'message': '获取待审核内容成功',
            'data': {
                'items': paginated_items,
                'total': total_count,
                'page': page,
                'page_size': page_size,
                'total_pages': (total_count + page_size - 1) // page_size
            }
        })
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取待审核内容失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_moderation_action(request):
    """
    执行审核操作（批准/拒绝）

    POST /api/v1/admin/moderation/action

    请求体:
    - content_type: 内容类型 (blog, comment, dynamic)
    - content_id: 内容ID
    - action: 操作 (approve, reject)
    - reason: 拒绝理由（可选）
    """
    try:
        content_type = request.data.get('content_type')
        content_id = request.data.get('content_id')
        action = request.data.get('action')  # 'approve' or 'reject'
        reason = request.data.get('reason', '')

        if not content_type or not content_id or not action:
            return Response({
                'code': 400,
                'message': '缺少必要参数: content_type, content_id, action',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        if action not in ['approve', 'reject']:
            return Response({
                'code': 400,
                'message': 'action参数必须是approve或reject',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        # 根据内容类型获取内容对象
        if content_type == 'blog':
            from apps.blogs.models import BlogPost
            try:
                content = BlogPost.objects.get(id=content_id)
            except BlogPost.DoesNotExist:
                return Response({
                    'code': 404,
                    'message': '博客不存在',
                    'data': None
                }, status=status.HTTP_404_NOT_FOUND)

            # 检查内容状态是否为待审核
            if content.status != 'pending_review':
                return Response({
                    'code': 400,
                    'message': '该博客当前不是待审核状态',
                    'data': None
                }, status=status.HTTP_400_BAD_REQUEST)

            # 执行审核操作
            if action == 'approve':
                content.status = 'published'
                if not content.published_at:
                    from django.utils import timezone
                    content.published_at = timezone.now()
                message = '博客已批准发布'
            else:  # reject
                content.status = 'deleted'
                message = f'博客已拒绝: {reason}' if reason else '博客已拒绝'

            content.save()

        elif content_type == 'comment':
            from apps.comments.models import Comment
            try:
                content = Comment.objects.get(id=content_id)
            except Comment.DoesNotExist:
                return Response({
                    'code': 404,
                    'message': '评论不存在',
                    'data': None
                }, status=status.HTTP_404_NOT_FOUND)

            if content.status != 'pending_review':
                return Response({
                    'code': 400,
                    'message': '该评论当前不是待审核状态',
                    'data': None
                }, status=status.HTTP_400_BAD_REQUEST)

            if action == 'approve':
                content.status = 'active'
                message = '评论已批准'
            else:  # reject
                content.status = 'deleted'
                message = f'评论已拒绝: {reason}' if reason else '评论已拒绝'

            content.save()

        elif content_type == 'dynamic':
            from apps.dynamics.models import Dynamic
            try:
                content = Dynamic.objects.get(id=content_id)
            except Dynamic.DoesNotExist:
                return Response({
                    'code': 404,
                    'message': '动态不存在',
                    'data': None
                }, status=status.HTTP_404_NOT_FOUND)

            if content.status != 'pending_review':
                return Response({
                    'code': 400,
                    'message': '该动态当前不是待审核状态',
                    'data': None
                }, status=status.HTTP_400_BAD_REQUEST)

            if action == 'approve':
                content.status = 'active'
                message = '动态已批准'
            else:  # reject
                content.status = 'deleted'
                message = f'动态已拒绝: {reason}' if reason else '动态已拒绝'

            content.save()

        else:
            return Response({
                'code': 400,
                'message': f'不支持的内容类型: {content_type}',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        # 记录操作日志
        from .models import OperationLog, TextModerationLog
        from django.utils import timezone
        OperationLog.objects.create(
            operator=request.user,
            action_type=f'moderation_{action}',
            target_type=content_type,
            target_id=content_id,
            description=f'审核{content_type}: {message}',
            ip_address=request.META.get('REMOTE_ADDR')
        )

        # 获取内容预览和作者信息
        content_preview = ''
        content_user = None
        try:
            if content_type == 'blog':
                from apps.blogs.models import BlogPost
                blog = BlogPost.objects.get(id=content_id)
                content_preview = blog.summary or blog.content_markdown[:200] if blog.content_markdown else ''
                content_user = blog.author
            elif content_type == 'comment':
                from apps.comments.models import Comment
                comment = Comment.objects.get(id=content_id)
                content_preview = comment.content[:200]
                content_user = comment.author
            elif content_type == 'dynamic':
                from apps.dynamics.models import Dynamic
                dynamic = Dynamic.objects.get(id=content_id)
                content_preview = dynamic.content[:200]
                content_user = dynamic.user
        except Exception:
            pass

        # 记录文本审查日志
        TextModerationLog.objects.create(
            content_type=content_type,
            content_id=content_id,
            content_preview=content_preview,
            user=content_user,
            moderator=request.user,
            ip_address=request.META.get('REMOTE_ADDR'),
            result='approved' if action == 'approve' else 'rejected',
            reason=reason if action == 'reject' else None,
            risk_level='LOW',
            detected_words=[],
            violations=[]
        )

        return Response({
            'code': 200,
            'message': message,
            'data': {
                'content_type': content_type,
                'content_id': content_id,
                'action': action,
                'new_status': content.status
            }
        })
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'审核操作失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ==================== 备份管理接口 ====================

@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_backup_list(request):
    """
    获取备份列表接口
    
    GET /api/v1/admin/backups/
    
    查询参数：
    - page: 页码（默认1）
    - page_size: 每页数量（默认20）
    - status: 状态过滤
    - backup_type: 备份类型过滤
    
    需要管理员权限
    """
    try:
        page = int(request.GET.get('page', 1))
        page_size = int(request.GET.get('page_size', 20))
        status_filter = request.GET.get('status', '').strip()
        backup_type_filter = request.GET.get('backup_type', '').strip()
        
        if page_size > 100:
            page_size = 100
        if page_size < 1:
            page_size = 20
        
        queryset = Backup.objects.select_related('created_by').all()
        
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        
        if backup_type_filter:
            queryset = queryset.filter(backup_type=backup_type_filter)
        
        queryset = queryset.order_by('-created_at')
        
        paginator = Paginator(queryset, page_size)
        
        if page > paginator.num_pages:
            page = paginator.num_pages if paginator.num_pages > 0 else 1
        
        page_obj = paginator.get_page(page)
        serializer = BackupSerializer(page_obj.object_list, many=True)
        
        log_admin_operation(
            operator=request.user,
            action_type='view_backup_list',
            description=f'查看备份列表，页码：{page}',
            ip_address=get_client_ip(request)
        )
        
        return Response({
            'code': 200,
            'message': '获取备份列表成功',
            'data': {
                'items': serializer.data,
                'total': paginator.count,
                'page': page,
                'page_size': page_size,
                'total_pages': paginator.num_pages
            }
        })
        
    except ValueError as e:
        return Response({
            'code': 400,
            'message': '请求参数错误',
            'data': None
        }, status=status.HTTP_400_BAD_REQUEST)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取备份列表失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


def check_celery_workers():
    """
    检查 Celery Worker 是否在线
    
    Returns:
        bool: Worker 是否在线
    """
    try:
        from celery.task.control import inspect
        inspector = inspect(timeout=1.0)
        active_workers = inspector.active()
        return active_workers is not None and len(active_workers) > 0
    except Exception as e:
        logger.warning(f'检查 Celery Worker 状态失败: {str(e)}')
        return False


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_celery_status(request):
    """
    获取 Celery Worker 状态接口
    
    GET /api/v1/admin/backups/celery-status/
    
    需要管理员权限
    """
    try:
        workers_online = check_celery_workers()
        
        worker_count = 0
        active_count = 0
        scheduled_count = 0
        reserved_count = 0
        
        if workers_online:
            try:
                from celery.task.control import inspect
                inspector = inspect(timeout=2.0)
                
                active_tasks = inspector.active() or {}
                scheduled_tasks = inspector.scheduled() or {}
                reserved_tasks = inspector.reserved() or {}
                
                worker_count = len(active_tasks)
                active_count = sum(len(tasks) for tasks in active_tasks.values()) if active_tasks else 0
                scheduled_count = sum(len(tasks) for tasks in scheduled_tasks.values()) if scheduled_tasks else 0
                reserved_count = sum(len(tasks) for tasks in reserved_tasks.values()) if reserved_tasks else 0
            except Exception as e:
                logger.warning(f'获取详细任务信息失败: {str(e)}')
        
        return Response({
            'code': 200,
            'message': '获取 Celery 状态成功',
            'data': {
                'workers_online': workers_online,
                'worker_count': worker_count,
                'active_tasks': active_count,
                'scheduled_tasks': scheduled_count,
                'reserved_tasks': reserved_count
            }
        })
    except Exception as e:
        logger.error(f'获取 Celery 状态失败: {str(e)}', exc_info=True)
        return Response({
            'code': 200,
            'message': '获取 Celery 状态成功',
            'data': {
                'workers_online': False,
                'worker_count': 0,
                'active_tasks': 0,
                'scheduled_tasks': 0,
                'reserved_tasks': 0
            }
        })


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_create_backup(request):
    """
    创建备份接口
    
    POST /api/v1/admin/backups/
    
    请求体：
    - backup_type: 备份类型 (full/database/media)
    - sync: 是否同步执行 (true/false, 可选)
    
    需要管理员权限
    """
    try:
        import shutil
        from django.db import transaction
        
        serializer = BackupCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response({
                'code': 400,
                'message': '数据验证失败',
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)
        
        backup_type = serializer.validated_data['backup_type']
        force_sync = request.data.get('sync', False)
        
        running_backups = Backup.objects.filter(status='running').count()
        if running_backups >= 3:
            return Response({
                'code': 400,
                'message': '当前已有 3 个备份任务正在运行，请稍后再试',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            total_space, used_space, free_space = shutil.disk_usage(settings.BACKUP_DIR)
            min_required_space = 1 * 1024 * 1024 * 1024
            
            if free_space < min_required_space:
                return Response({
                    'code': 400,
                    'message': f'磁盘空间不足，需要至少 1GB 可用空间，当前剩余 {free_space / (1024*1024*1024):.2f}GB',
                    'data': None
                }, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.warning(f'无法检查磁盘空间：{str(e)}')
        
        workers_online = check_celery_workers()
        use_sync = force_sync or not workers_online
        
        with transaction.atomic():
            backup = Backup.objects.create(
                file_name=f'backup_{backup_type}_{timezone.now().strftime("%Y%m%d_%H%M%S")}',
                file_path='',
                backup_type=backup_type,
                status='pending',
                created_by=request.user
            )
            
            if use_sync:
                logger.info(f'使用同步模式执行备份，Worker 在线: {workers_online}, 强制同步: {force_sync}')
                backup.status = 'running'
                backup.save()
                execute_backup_sync(backup.id)
                backup.refresh_from_db()
                message = '备份已完成' if backup.status == 'completed' else '备份失败'
                status_code = status.HTTP_200_OK
            else:
                logger.info(f'使用异步模式执行备份')
                create_backup_task.delay(backup.id)
                message = '备份任务已提交，正在处理中'
                status_code = status.HTTP_202_ACCEPTED
        
        log_admin_operation(
            operator=request.user,
            action_type='create_backup',
            target_type='backup',
            target_id=backup.id,
            description=f'创建备份：{backup_type}，模式：{"同步" if use_sync else "异步"}',
            ip_address=get_client_ip(request)
        )
        
        return Response({
            'code': 200,
            'message': message,
            'data': {
                'backup': BackupDetailSerializer(backup).data,
                'execution_mode': 'sync' if use_sync else 'async',
                'workers_online': workers_online
            }
        }, status=status_code)
        
    except Exception as e:
        logger.error(f'创建备份失败: {str(e)}', exc_info=True)
        return Response({
            'code': 500,
            'message': f'创建备份失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_backup_detail(request, backup_id):
    """
    获取备份详情接口
    
    GET /api/v1/admin/backups/{backup_id}/
    
    需要管理员权限
    """
    try:
        backup = Backup.objects.select_related('created_by').get(id=backup_id)
        serializer = BackupDetailSerializer(backup)
        
        log_admin_operation(
            operator=request.user,
            action_type='view_backup_detail',
            target_type='backup',
            target_id=backup_id,
            description=f'查看备份详情',
            ip_address=get_client_ip(request)
        )
        
        return Response({
            'code': 200,
            'message': '获取备份详情成功',
            'data': serializer.data
        })
        
    except Backup.DoesNotExist:
        return Response({
            'code': 404,
            'message': '备份不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取备份详情失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_backup_download(request, backup_id):
    """
    下载备份文件接口
    
    GET /api/v1/admin/backups/{backup_id}/download/
    
    需要管理员权限
    """
    try:
        backup = Backup.objects.get(id=backup_id)
        
        if backup.status != 'completed':
            return Response({
                'code': 400,
                'message': '只有已完成的备份才能下载',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)
        
        if not os.path.exists(backup.file_path):
            return Response({
                'code': 404,
                'message': '备份文件不存在',
                'data': None
            }, status=status.HTTP_404_NOT_FOUND)
        
        log_admin_operation(
            operator=request.user,
            action_type='download_backup',
            target_type='backup',
            target_id=backup_id,
            description=f'下载备份文件：{backup.file_name}',
            ip_address=get_client_ip(request)
        )
        
        def generate_file_chunks(file_path, chunk_size=8192):
            """生成文件块以支持流式下载"""
            with open(file_path, 'rb') as f:
                while True:
                    chunk = f.read(chunk_size)
                    if not chunk:
                        break
                    yield chunk

        response = FileResponse(
            generate_file_chunks(backup.file_path),
            content_type='application/gzip',
            as_attachment=True,
            filename=f'{backup.file_name}.tar.gz'
        )
        response['Content-Disposition'] = f'attachment; filename="{backup.file_name}.tar.gz"'
        return response
        
    except Backup.DoesNotExist:
        return Response({
            'code': 404,
            'message': '备份不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'下载备份失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['DELETE'])
@permission_classes([IsAdminUser])
def admin_backup_delete(request, backup_id):
    """
    删除备份接口
    
    DELETE /api/v1/admin/backups/{backup_id}/
    
    需要管理员权限
    """
    try:
        backup = Backup.objects.get(id=backup_id)
        
        file_path = backup.file_path
        
        if backup.status == 'running':
            return Response({
                'code': 400,
                'message': '进行中的备份无法删除',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)
        
        backup.delete()
        
        if os.path.exists(file_path):
            try:
                os.remove(file_path)
            except Exception as e:
                logger.warning(f"删除备份文件失败: {str(e)}")
        
        log_admin_operation(
            operator=request.user,
            action_type='delete_backup',
            target_type='backup',
            target_id=backup_id,
            description=f'删除备份',
            ip_address=get_client_ip(request)
        )
        
        return Response({
            'code': 200,
            'message': '删除备份成功',
            'data': None
        })
        
    except Backup.DoesNotExist:
        return Response({
            'code': 404,
            'message': '备份不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'删除备份失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_backup_stats(request):
    """
    获取备份统计接口
    
    GET /api/v1/admin/backups/stats/
    
    需要管理员权限
    """
    try:
        stats = backup_service.get_backup_stats()
        
        log_admin_operation(
            operator=request.user,
            action_type='view_backup_stats',
            description='查看备份统计',
            ip_address=get_client_ip(request)
        )
        
        return Response({
            'code': 200,
            'message': '获取备份统计成功',
            'data': stats
        })
        
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取备份统计失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ========== 敏感词申诉相关接口 ==========

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_sensitive_word_appeal(request):
    """
    创建敏感词申诉

    POST /api/v1/appeals/

    请求体:
    - replacement_log: 替换日志ID
    - appeal_reason: 申诉理由
    - original_word: 被替换的原始词
    - suggested_word: 建议替换词（可选）
    """
    try:
        serializer = SensitiveWordAppealCreateSerializer(
            data=request.data,
            context={'request': request}
        )

        if serializer.is_valid():
            appeal = serializer.save(user=request.user)

            # 发送通知
            from apps.notifications.utils import create_appeal_submitted_notification
            create_appeal_submitted_notification(
                recipient=request.user,
                appeal_id=appeal.id,
                original_word=appeal.original_word
            )

            # 发送管理员通知
            from apps.notifications.utils import create_system_notification
            from apps.users.models import User
            admin_users = User.objects.filter(role='admin', status='active')
            for admin in admin_users:
                create_system_notification(
                    recipient=admin,
                    title='新申诉待处理',
                    content=f'用户 {request.user.username} 提交了敏感词申诉，请及时处理。',
                    link=f'/admin/appeals/{appeal.id}'
                )

            log_admin_operation(
                operator=request.user,
                action_type='create_appeal',
                target_type='appeal',
                target_id=appeal.id,
                description=f'提交敏感词申诉：{appeal.original_word}',
                ip_address=get_client_ip(request)
            )

            return Response({
                'code': 201,
                'message': '申诉提交成功',
                'data': SensitiveWordAppealDetailSerializer(appeal).data
            }, status=status.HTTP_201_CREATED)

        return Response({
            'code': 400,
            'message': '申诉提交失败',
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'提交申诉失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_my_appeals(request):
    """
    获取我的申诉列表

    GET /api/v1/appeals/my-appeals/

    查询参数:
    - status: 状态过滤（可选）
    - page: 页码（可选）
    - page_size: 每页数量（可选）
    """
    try:
        status_filter = request.GET.get('status')
        page = int(request.GET.get('page', 1))
        page_size = int(request.GET.get('page_size', 20))

        appeals = SensitiveWordAppeal.objects.filter(user=request.user)

        if status_filter:
            appeals = appeals.filter(status=status_filter)

        appeals = appeals.select_related('replacement_log', 'reviewed_by')
        appeals = appeals.order_by('-created_at')

        # 分页
        paginator = Paginator(appeals, page_size)
        page_obj = paginator.get_page(page)

        serializer = SensitiveWordAppealListSerializer(page_obj, many=True)

        return Response({
            'code': 200,
            'message': '获取申诉列表成功',
            'data': {
                'appeals': serializer.data,
                'total': paginator.count,
                'page': page,
                'page_size': page_size,
                'total_pages': paginator.num_pages
            }
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取申诉列表失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_appeal_detail(request, appeal_id):
    """
    获取申诉详情

    GET /api/v1/appeals/{appeal_id}/
    """
    try:
        appeal = SensitiveWordAppeal.objects.select_related(
            'replacement_log', 'reviewed_by'
        ).get(id=appeal_id, user=request.user)

        serializer = SensitiveWordAppealDetailSerializer(appeal)

        return Response({
            'code': 200,
            'message': '获取申诉详情成功',
            'data': serializer.data
        })

    except SensitiveWordAppeal.DoesNotExist:
        return Response({
            'code': 404,
            'message': '申诉不存在或无权访问',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取申诉详情失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def withdraw_appeal(request, appeal_id):
    """
    撤回申诉

    PUT /api/v1/appeals/{appeal_id}/withdraw/
    """
    try:
        appeal = SensitiveWordAppeal.objects.get(id=appeal_id, user=request.user)

        if appeal.status != 'pending':
            return Response({
                'code': 400,
                'message': '只能撤回待处理的申诉',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        appeal.status = 'withdrawn'
        appeal.save(update_fields=['status', 'updated_at'])

        log_admin_operation(
            operator=request.user,
            action_type='withdraw_appeal',
            target_type='appeal',
            target_id=appeal_id,
            description='撤回敏感词申诉',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '申诉撤回成功',
            'data': SensitiveWordAppealDetailSerializer(appeal).data
        })

    except SensitiveWordAppeal.DoesNotExist:
        return Response({
            'code': 404,
            'message': '申诉不存在或无权访问',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'撤回申诉失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_get_appeals(request):
    """
    管理员获取申诉列表

    GET /api/v1/admin/appeals/

    查询参数:
    - status: 状态过滤（可选）
    - user_id: 用户ID过滤（可选）
    - page: 页码（可选）
    - page_size: 每页数量（可选）
    """
    try:
        status_filter = request.GET.get('status')
        user_id = request.GET.get('user_id')
        page = int(request.GET.get('page', 1))
        page_size = int(request.GET.get('page_size', 20))

        appeals = SensitiveWordAppeal.objects.all()

        if status_filter:
            appeals = appeals.filter(status=status_filter)
        if user_id:
            appeals = appeals.filter(user_id=user_id)

        appeals = appeals.select_related('user', 'replacement_log', 'reviewed_by')
        appeals = appeals.order_by('-created_at')

        # 分页
        paginator = Paginator(appeals, page_size)
        page_obj = paginator.get_page(page)

        serializer = SensitiveWordAppealListSerializer(page_obj, many=True)

        log_admin_operation(
            operator=request.user,
            action_type='view_appeals',
            description=f'查看申诉列表，过滤条件：status={status_filter}, user_id={user_id}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '获取申诉列表成功',
            'data': {
                'appeals': serializer.data,
                'total': paginator.count,
                'page': page,
                'page_size': page_size,
                'total_pages': paginator.num_pages
            }
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取申诉列表失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['PUT'])
@permission_classes([IsAdminUser])
def admin_review_appeal(request, appeal_id):
    """
    管理员处理申诉

    PUT /api/v1/admin/appeals/{appeal_id}/review/

    请求体:
    - status: 处理状态（approved/rejected）
    - review_note: 审核意见
    """
    try:
        appeal = SensitiveWordAppeal.objects.select_related(
            'user', 'replacement_log'
        ).get(id=appeal_id)

        if appeal.status not in ['pending', 'reviewing']:
            return Response({
                'code': 400,
                'message': '该申诉已处理，无法重复处理',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        serializer = SensitiveWordAppealReviewSerializer(
            appeal,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save(
                reviewed_by=request.user,
                reviewed_at=timezone.now()
            )

            # 发送通知给用户
            from apps.notifications.utils import create_appeal_processed_notification
            create_appeal_processed_notification(
                recipient=appeal.user,
                appeal_id=appeal.id,
                original_word=appeal.original_word,
                status=appeal.status,
                review_note=appeal.review_note
            )

            # 如果申诉通过，可以更新相关内容
            if appeal.status == 'approved':
                # 这里可以添加更新内容的逻辑
                # 例如：恢复原始词，更新替换日志等
                pass

            log_admin_operation(
                operator=request.user,
                action_type='review_appeal',
                target_type='appeal',
                target_id=appeal_id,
                description=f'处理敏感词申诉，结果：{appeal.get_status_display()}',
                ip_address=get_client_ip(request)
            )

            return Response({
                'code': 200,
                'message': '申诉处理成功',
                'data': SensitiveWordAppealDetailSerializer(appeal).data
            })

        return Response({
            'code': 400,
            'message': '申诉处理失败',
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)

    except SensitiveWordAppeal.DoesNotExist:
        return Response({
            'code': 404,
            'message': '申诉不存在',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'处理申诉失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_my_replacement_logs(request):
    """
    获取我的内容替换日志

    GET /api/v1/content-replacements/my-logs/

    查询参数:
    - content_type: 内容类型过滤（可选）
    - page: 页码（可选）
    - page_size: 每页数量（可选）
    """
    try:
        content_type_filter = request.GET.get('content_type')
        page = int(request.GET.get('page', 1))
        page_size = int(request.GET.get('page_size', 20))

        logs = ContentReplacementLog.objects.filter(user=request.user)

        if content_type_filter:
            logs = logs.filter(content_type=content_type_filter)

        logs = logs.order_by('-created_at')

        # 分页
        paginator = Paginator(logs, page_size)
        page_obj = paginator.get_page(page)

        serializer = ContentReplacementLogSerializer(page_obj, many=True)

        return Response({
            'code': 200,
            'message': '获取替换日志成功',
            'data': {
                'logs': serializer.data,
                'total': paginator.count,
                'page': page,
                'page_size': page_size,
                'total_pages': paginator.num_pages
            }
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取替换日志失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_replacement_log_detail(request, log_id):
    """
    获取替换日志详情

    GET /api/v1/content-replacements/{log_id}/
    """
    try:
        log = ContentReplacementLog.objects.get(id=log_id, user=request.user)
        serializer = ContentReplacementLogSerializer(log)

        return Response({
            'code': 200,
            'message': '获取替换日志详情成功',
            'data': serializer.data
        })

    except ContentReplacementLog.DoesNotExist:
        return Response({
            'code': 404,
            'message': '替换日志不存在或无权访问',
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取替换日志详情失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def submit_replacement_feedback(request, log_id):
    """
    提交替换日志反馈

    POST /api/v1/content-replacements/{log_id}/feedback/

    请求体:
    - feedback: 反馈类型 (agree, disagree, report)
    - appeal_reason: 申诉理由（如果feedback是disagree或report）
    """
    try:
        from apps.common.sensitive_word_utils import submit_replacement_feedback as submit_feedback

        feedback = request.data.get('feedback')
        appeal_reason = request.data.get('appeal_reason')

        if not feedback:
            return Response({
                'code': 400,
                'message': '反馈类型不能为空',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        result = submit_feedback(
            replacement_log_id=log_id,
            user=request.user,
            feedback=feedback,
            appeal_reason=appeal_reason
        )

        if result['success']:
            log_admin_operation(
                operator=request.user,
                action_type='submit_replacement_feedback',
                target_type='replacement_log',
                target_id=log_id,
                description=f'提交替换反馈：{feedback}',
                ip_address=get_client_ip(request)
            )

            return Response({
                'code': 200,
                'message': '反馈提交成功',
                'data': result
            })
        else:
            return Response({
                'code': 400,
                'message': result.get('error', '反馈提交失败'),
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'提交反馈失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_get_pending_appeals(request):
    """
    管理员获取待处理申诉列表

    GET /api/v1/admin/appeals/pending/
    """
    try:
        appeals = SensitiveWordAppeal.objects.filter(status='pending')
        appeals = appeals.select_related('user', 'replacement_log')
        appeals = appeals.order_by('-created_at')

        serializer = SensitiveWordAppealListSerializer(appeals[:50], many=True)

        return Response({
            'code': 200,
            'message': '获取待处理申诉成功',
            'data': {
                'appeals': serializer.data,
                'total': appeals.count()
            }
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取待处理申诉失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_appeal_stats(request):
    """
    管理员获取申诉统计

    GET /api/v1/admin/appeals/stats/
    """
    try:
        from django.db.models import Count

        stats = SensitiveWordAppeal.objects.aggregate(
            total=Count('id'),
            pending=Count('id', filter=Q(status='pending')),
            reviewing=Count('id', filter=Q(status='reviewing')),
            approved=Count('id', filter=Q(status='approved')),
            rejected=Count('id', filter=Q(status='rejected'))
        )

        return Response({
            'code': 200,
            'message': '获取申诉统计成功',
            'data': stats
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取申诉统计失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_batch_review_appeals(request):
    """
    管理员批量处理申诉

    POST /api/v1/admin/appeals/batch-review/

    请求体:
    - appeal_ids: 申诉ID列表
    - status: 处理状态（approved/rejected）
    - review_note: 审核意见
    """
    try:
        appeal_ids = request.data.get('appeal_ids', [])
        new_status = request.data.get('status')
        review_note = request.data.get('review_note', '')

        if not appeal_ids:
            return Response({
                'code': 400,
                'message': '申诉ID列表不能为空',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        if new_status not in ['approved', 'rejected']:
            return Response({
                'code': 400,
                'message': '处理状态无效',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        appeals = list(SensitiveWordAppeal.objects.filter(
            id__in=appeal_ids,
            status__in=['pending', 'reviewing']
        ).select_related('user'))

        if not appeals:
            return Response({
                'code': 400,
                'message': '没有符合条件的申诉需要处理',
                'data': None
            }, status=status.HTTP_400_BAD_REQUEST)

        updated_count = 0
        processed_appeals = []

        for appeal in appeals:
            appeal.status = new_status
            appeal.reviewed_by = request.user
            appeal.reviewed_at = timezone.now()
            appeal.review_note = review_note
            appeal.save(update_fields=['status', 'reviewed_by', 'reviewed_at', 'review_note', 'updated_at'])
            updated_count += 1
            processed_appeals.append(appeal)

        for appeal in processed_appeals:
            from apps.notifications.utils import create_appeal_processed_notification
            create_appeal_processed_notification(
                recipient=appeal.user,
                appeal_id=appeal.id,
                original_word=appeal.original_word,
                status=new_status,
                review_note=review_note
            )

        log_admin_operation(
            operator=request.user,
            action_type='batch_review_appeals',
            target_type='appeal',
            description=f'批量处理申诉，共{updated_count}条，结果：{new_status}',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': f'成功处理{updated_count}条申诉',
            'data': {'updated_count': updated_count}
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'批量处理申诉失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_replacement_stats(request):
    """
    管理员获取替换统计

    GET /api/v1/admin/content-replacements/stats/
    """
    try:
        from django.db.models import Count
        from datetime import timedelta

        today = timezone.now().date()
        week_ago = today - timedelta(days=7)

        stats = {
            'total': ContentReplacementLog.objects.count(),
            'today': ContentReplacementLog.objects.filter(created_at__date=today).count(),
            'week': ContentReplacementLog.objects.filter(created_at__date__gte=week_ago).count(),
            'by_risk_level': {},
            'by_content_type': {}
        }

        for level in ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']:
            stats['by_risk_level'][level] = ContentReplacementLog.objects.filter(risk_level=level).count()

        for ct in ['blog', 'comment', 'dynamic']:
            stats['by_content_type'][ct] = ContentReplacementLog.objects.filter(content_type=ct).count()

        return Response({
            'code': 200,
            'message': '获取替换统计成功',
            'data': stats
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取替换统计失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_sensitive_word_statistics(request):
    """
    管理员获取敏感词统计

    GET /api/v1/admin/sensitive-words/statistics/

    查询参数:
    - start_date: 开始日期
    - end_date: 结束日期
    - category: 分类过滤
    """
    try:
        from apps.admin_panel.models import SensitiveWordStatistics
        from datetime import timedelta

        end_date = request.GET.get('end_date')
        start_date = request.GET.get('start_date')
        category = request.GET.get('category')

        if end_date:
            from datetime import datetime
            end_date = datetime.strptime(end_date, '%Y-%m-%d').date()
        else:
            end_date = timezone.now().date()

        if start_date:
            from datetime import datetime
            start_date = datetime.strptime(start_date, '%Y-%m-%d').date()
        else:
            start_date = end_date - timedelta(days=30)

        queryset = SensitiveWordStatistics.objects.filter(
            date__gte=start_date,
            date__lte=end_date
        )

        if category:
            queryset = queryset.filter(category=category)

        from django.db.models import Sum
        aggregated = queryset.aggregate(
            total_hits=Sum('hit_count'),
            total_replaces=Sum('replace_count'),
            total_blocks=Sum('block_count'),
            total_appeals=Sum('appeal_count'),
            total_false_positives=Sum('false_positive_count')
        )

        top_words = queryset.values('word').annotate(
            total_hits=Sum('hit_count')
        ).order_by('-total_hits')[:20]

        return Response({
            'code': 200,
            'message': '获取敏感词统计成功',
            'data': {
                'summary': aggregated,
                'top_words': list(top_words),
                'date_range': {
                    'start': str(start_date),
                    'end': str(end_date)
                }
            }
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取敏感词统计失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_sensitive_word_trends(request):
    """
    管理员获取敏感词趋势

    GET /api/v1/admin/sensitive-words/statistics/trends/

    查询参数:
    - start_date: 开始日期
    - end_date: 结束日期
    - category: 分类过滤
    - limit: 返回数量限制
    """
    try:
        from apps.common.sensitive_word_utils import get_sensitive_word_trends

        start_date = request.GET.get('start_date')
        end_date = request.GET.get('end_date')
        category = request.GET.get('category')
        limit = int(request.GET.get('limit', 20))

        if start_date:
            from datetime import datetime
            start_date = datetime.strptime(start_date, '%Y-%m-%d').date()
        if end_date:
            from datetime import datetime
            end_date = datetime.strptime(end_date, '%Y-%m-%d').date()

        trends = get_sensitive_word_trends(
            start_date=start_date,
            end_date=end_date,
            category=category,
            limit=limit
        )

        return Response({
            'code': 200,
            'message': '获取敏感词趋势成功',
            'data': trends
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取敏感词趋势失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_false_positives_analysis(request):
    """
    管理员获取误判分析

    GET /api/v1/admin/sensitive-words/false-positives/

    查询参数:
    - days: 分析天数，默认30天
    """
    try:
        from apps.admin_panel.models import SensitiveWordStatistics
        from datetime import timedelta
        from django.db.models import Sum

        days = int(request.GET.get('days', 30))
        end_date = timezone.now().date()
        start_date = end_date - timedelta(days=days)

        queryset = SensitiveWordStatistics.objects.filter(
            date__gte=start_date,
            date__lte=end_date
        )

        false_positives = queryset.filter(false_positive_count__gt=0).values('word', 'category').annotate(
            total_hits=Sum('hit_count'),
            total_false_positives=Sum('false_positive_count'),
            total_appeals=Sum('appeal_count'),
            total_approved=Sum('appeal_approved_count')
        ).order_by('-total_false_positives')[:50]

        for item in false_positives:
            if item['total_hits'] > 0:
                item['false_positive_rate'] = item['total_false_positives'] / item['total_hits']
            else:
                item['false_positive_rate'] = 0

        return Response({
            'code': 200,
            'message': '获取误判分析成功',
            'data': {
                'false_positives': list(false_positives),
                'date_range': {
                    'start': str(start_date),
                    'end': str(end_date),
                    'days': days
                }
            }
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取误判分析失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_update_sensitive_word_weights(request):
    """
    管理员更新敏感词权重

    POST /api/v1/admin/sensitive-words/update-weights/

    根据统计数据自动调整敏感词权重
    """
    try:
        from apps.common.sensitive_word_utils import update_sensitive_word_weights

        result = update_sensitive_word_weights()

        if result['success']:
            log_admin_operation(
                operator=request.user,
                action_type='update_sensitive_word_weights',
                description=f'更新敏感词权重，分析了{result.get("analyzed_words", 0)}个词',
                ip_address=get_client_ip(request)
            )

            return Response({
                'code': 200,
                'message': '更新敏感词权重成功',
                'data': result
            })
        else:
            return Response({
                'code': 500,
                'message': result.get('error', '更新失败'),
                'data': None
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'更新敏感词权重失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_sensitive_word_trends(request):
    """
    用户获取敏感词趋势

    GET /api/v1/sensitive-words/statistics/trends/

    查询参数:
    - start_date: 开始日期
    - end_date: 结束日期
    - limit: 返回数量限制
    """
    try:
        from apps.common.sensitive_word_utils import get_sensitive_word_trends as get_trends

        start_date = request.GET.get('start_date')
        end_date = request.GET.get('end_date')
        limit = int(request.GET.get('limit', 10))

        if start_date:
            from datetime import datetime
            start_date = datetime.strptime(start_date, '%Y-%m-%d').date()
        if end_date:
            from datetime import datetime
            end_date = datetime.strptime(end_date, '%Y-%m-%d').date()

        trends = get_trends(
            start_date=start_date,
            end_date=end_date,
            limit=limit
        )

        return Response({
            'code': 200,
            'message': '获取敏感词趋势成功',
            'data': trends
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取敏感词趋势失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_get_replacement_logs(request):
    """
    管理员获取内容替换日志

    GET /api/v1/admin/content-replacements/

    查询参数:
    - content_type: 内容类型过滤（可选）
    - user_id: 用户ID过滤（可选）
    - risk_level: 风险等级过滤（可选）
    - page: 页码（可选）
    - page_size: 每页数量（可选）
    """
    try:
        content_type_filter = request.GET.get('content_type')
        user_id_filter = request.GET.get('user_id')
        risk_level_filter = request.GET.get('risk_level')
        page = int(request.GET.get('page', 1))
        page_size = int(request.GET.get('page_size', 20))

        logs = ContentReplacementLog.objects.all()

        if content_type_filter:
            logs = logs.filter(content_type=content_type_filter)
        if user_id_filter:
            logs = logs.filter(user_id=user_id_filter)
        if risk_level_filter:
            logs = logs.filter(risk_level=risk_level_filter)

        logs = logs.select_related('user')
        logs = logs.order_by('-created_at')

        # 分页
        paginator = Paginator(logs, page_size)
        page_obj = paginator.get_page(page)

        serializer = ContentReplacementLogSerializer(page_obj, many=True)

        log_admin_operation(
            operator=request.user,
            action_type='view_replacement_logs',
            description=f'查看内容替换日志',
            ip_address=get_client_ip(request)
        )

        return Response({
            'code': 200,
            'message': '获取替换日志成功',
            'data': {
                'logs': serializer.data,
                'total': paginator.count,
                'page': page,
                'page_size': page_size,
                'total_pages': paginator.num_pages
            }
        })

    except Exception as e:
        return Response({
            'code': 500,
            'message': f'获取替换日志失败: {str(e)}',
            'data': None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
