"""
用户认证相关视图
"""

import os
from django.conf import settings
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from django.utils.decorators import method_decorator

from .serializers import (
    UserRegisterSerializer,
    UserLoginSerializer,
    UserSerializer,
    UserDetailSerializer,
    UserUpdateSerializer,
    UserPublicSerializer
)
from .models import User
from .models_session import UserSession
from .jwt_utils import JWTUtils
from .password_utils import PasswordUtils
from .login_log_utils import log_login_success, log_login_failed
from apps.common.utils import validate_image, process_image, generate_unique_filename
from apps.common.pagination import StandardPagination
from apps.common.ratelimit import api_ratelimit, get_rate_limit
from apps.blogs.models import BlogPost
from apps.blogs.serializers import BlogPostListSerializer
from apps.qa.models import Question
from apps.qa.serializers import QuestionListSerializer
from apps.dynamics.models import Dynamic
from apps.dynamics.serializers import DynamicSerializer


class RegisterView(APIView):
    """
    用户注册接口
    POST /api/v1/auth/register
    """
    permission_classes = [AllowAny]
    
    @method_decorator(api_ratelimit(key='ip', rate=get_rate_limit('auth_register'), method='POST'))
    def post(self, request):
        """处理用户注册请求"""
        serializer = UserRegisterSerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response({
                'code': 400,
                'message': serializer.errors,
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 创建用户
        user = serializer.save()
        
        # 生成JWT令牌
        token = JWTUtils.generate_token(user.id, user.username, user.role)
        
        # 解析token获取jti
        payload = JWTUtils.verify_token(token)
        jti = payload.get('jti') if payload else None
        
        # 创建会话记录
        if jti:
            # 获取设备类型（从请求头判断）
            user_agent = request.META.get('HTTP_USER_AGENT', '')
            device_type = 'miniprogram' if 'MicroMessenger' in user_agent else 'web'
            
            # 获取IP地址
            ip_address = request.META.get('HTTP_X_FORWARDED_FOR', '').split(',')[0].strip() or \
                        request.META.get('REMOTE_ADDR', '127.0.0.1')
            
            UserSession.objects.create(
                user=user,
                device_type=device_type,
                token_jti=jti,
                ip_address=ip_address,
                user_agent=user_agent
            )
        
        # 返回用户信息和令牌
        user_data = UserSerializer(user).data
        
        return Response({
            'code': 201,
            'message': '注册成功',
            'data': {
                'user': user_data,
                'token': token
            }
        }, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    """
    用户登录接口
    POST /api/v1/auth/login
    """
    permission_classes = [AllowAny]
    
    @method_decorator(api_ratelimit(key='ip', rate=get_rate_limit('auth_login'), method='POST'))
    def post(self, request):
        """处理用户登录请求"""
        serializer = UserLoginSerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response({
                'code': 400,
                'message': serializer.errors,
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)
        
        username = serializer.validated_data['username']
        password = serializer.validated_data['password']
        
        # 查找用户
        try:
            user = User.objects.get(username=username)
        except User.DoesNotExist:
            # 记录登录失败
            log_login_failed(request, username, '用户不存在')
            return Response({
                'code': 401,
                'message': '用户名或密码错误'
            }, status=status.HTTP_401_UNAUTHORIZED)
        
        # 验证密码
        if not PasswordUtils.verify_password(password, user.password_hash):
            # 记录登录失败
            log_login_failed(request, username, '密码错误')
            return Response({
                'code': 401,
                'message': '用户名或密码错误'
            }, status=status.HTTP_401_UNAUTHORIZED)
        
        # 检查用户状态
        if user.status != 'active':
            # 记录登录失败
            log_login_failed(request, username, f'账户状态异常: {user.status}')
            return Response({
                'code': 403,
                'message': '用户账户已被禁用'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # 记录登录成功
        log_login_success(request, username)
        
        # 生成JWT令牌
        token = JWTUtils.generate_token(user.id, user.username, user.role)
        
        # 解析token获取jti
        payload = JWTUtils.verify_token(token)
        jti = payload.get('jti') if payload else None
        
        # 创建会话记录
        if jti:
            # 获取设备类型（从请求头判断）
            user_agent = request.META.get('HTTP_USER_AGENT', '')
            device_type = 'miniprogram' if 'MicroMessenger' in user_agent else 'web'
            
            # 获取IP地址
            ip_address = request.META.get('HTTP_X_FORWARDED_FOR', '').split(',')[0].strip() or \
                        request.META.get('REMOTE_ADDR', '127.0.0.1')
            
            UserSession.objects.create(
                user=user,
                device_type=device_type,
                token_jti=jti,
                ip_address=ip_address,
                user_agent=user_agent
            )
        
        # 返回用户信息和令牌
        user_data = UserSerializer(user).data
        
        # 计算token过期时间（秒）
        from django.conf import settings
        expires_in = settings.JWT_EXPIRATION_HOURS * 3600
        
        return Response({
            'code': 200,
            'message': '登录成功',
            'data': {
                'user': user_data,
                'token': token,
                'expires_in': expires_in  # 添加过期时间（秒）
            }
        }, status=status.HTTP_200_OK)


class LogoutView(APIView):
    """
    用户登出接口
    POST /api/v1/auth/logout
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """处理用户登出请求"""
        # 获取当前令牌
        auth_header = request.META.get('HTTP_AUTHORIZATION', '')
        if auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
            # 将令牌加入黑名单
            JWTUtils.blacklist_token(token)
        
        return Response({
            'code': 200,
            'message': '登出成功'
        }, status=status.HTTP_200_OK)


class RefreshTokenView(APIView):
    """
    刷新令牌接口
    POST /api/v1/auth/refresh
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """处理令牌刷新请求"""
        # 获取当前令牌
        auth_header = request.META.get('HTTP_AUTHORIZATION', '')
        if not auth_header.startswith('Bearer '):
            return Response({
                'code': 400,
                'message': '认证头格式错误'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        old_token = auth_header.split(' ')[1]
        
        # 刷新令牌
        new_token = JWTUtils.refresh_token(old_token)
        
        if not new_token:
            return Response({
                'code': 401,
                'message': '令牌刷新失败'
            }, status=status.HTTP_401_UNAUTHORIZED)
        
        # 计算token过期时间（秒）
        from django.conf import settings
        expires_in = settings.JWT_EXPIRATION_HOURS * 3600
        
        return Response({
            'code': 200,
            'message': '刷新成功',
            'data': {
                'token': new_token,
                'expires_in': expires_in  # 添加过期时间（秒）
            }
        }, status=status.HTTP_200_OK)


class CurrentUserView(APIView):
    """
    获取/更新当前用户信息接口
    GET /api/v1/users/me
    PUT /api/v1/users/me
    """
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """获取当前用户信息"""
        user = request.user
        serializer = UserDetailSerializer(user)
        
        return Response({
            'code': 200,
            'message': '获取成功',
            'data': serializer.data
        }, status=status.HTTP_200_OK)
    
    def put(self, request):
        """更新当前用户信息"""
        user = request.user
        serializer = UserUpdateSerializer(user, data=request.data, partial=True)
        
        if not serializer.is_valid():
            return Response({
                'code': 400,
                'message': serializer.errors,
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 保存更新
        serializer.save()
        
        # 返回更新后的用户信息
        user_data = UserDetailSerializer(user).data
        
        return Response({
            'code': 200,
            'message': '更新成功',
            'data': user_data
        }, status=status.HTTP_200_OK)


class AvatarUploadView(APIView):
    """
    头像上传接口
    POST /api/v1/users/me/avatar
    """
    permission_classes = [IsAuthenticated]
    
    @method_decorator(api_ratelimit(key='user', rate=get_rate_limit('file_upload'), method='POST'))
    def post(self, request):
        """处理头像上传"""
        # 检查是否有文件
        if 'file' not in request.FILES:
            return Response({
                'code': 400,
                'message': '请选择要上传的文件'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        file = request.FILES['file']
        
        # 验证图片
        try:
            validate_image(file)
        except DjangoValidationError as e:
            return Response({
                'code': 400,
                'message': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 处理图片
        try:
            processed_file = process_image(file, max_width=400, max_height=400)
        except Exception as e:
            return Response({
                'code': 500,
                'message': '图片处理失败'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        
        # 生成唯一文件名
        unique_filename = generate_unique_filename(file.name)
        
        # 确保目录存在
        avatar_dir = os.path.join(settings.MEDIA_ROOT, 'avatars')
        os.makedirs(avatar_dir, exist_ok=True)
        
        # 保存文件
        file_path = os.path.join(avatar_dir, unique_filename)
        with open(file_path, 'wb+') as destination:
            for chunk in processed_file.chunks():
                destination.write(chunk)
        
        # 更新用户头像URL（只保存相对路径，不包含 /media/ 前缀）
        user = request.user
        avatar_url = f'avatars/{unique_filename}'
        user.avatar_url = avatar_url
        user.save()
        
        # 返回完整URL
        full_avatar_url = f'{settings.MEDIA_URL}{avatar_url}'
        
        return Response({
            'code': 200,
            'message': '上传成功',
            'data': {
                'avatar_url': full_avatar_url
            }
        }, status=status.HTTP_200_OK)


class UserListView(APIView):
    """
    获取用户列表接口
    GET /api/v1/users
    """
    permission_classes = [AllowAny]
    pagination_class = StandardPagination
    
    def get(self, request):
        """获取用户列表"""
        from django.db.models import Q, Count
        
        # 获取查询参数
        sort = request.GET.get('sort', 'latest')  # latest, active, popular
        search = request.GET.get('search', '').strip()
        
        # 基础查询：只返回活跃用户
        queryset = User.objects.filter(status='active')
        
        # 搜索过滤
        if search:
            queryset = queryset.filter(
                Q(username__icontains=search) |
                Q(nickname__icontains=search) |
                Q(bio__icontains=search)
            )
        
        # 排序
        if sort == 'active':
            # 按博客数量排序（活跃度）
            queryset = queryset.annotate(
                blog_count=Count('blog_posts', filter=Q(blog_posts__status='published'))
            ).order_by('-blog_count', '-created_at')
        elif sort == 'popular':
            # 按粉丝数排序
            queryset = queryset.annotate(
                follower_count=Count('followers')
            ).order_by('-follower_count', '-created_at')
        else:  # latest
            queryset = queryset.order_by('-created_at')
        
        # 分页
        paginator = self.pagination_class()
        paginated_users = paginator.paginate_queryset(queryset, request)
        
        # 序列化
        serializer = UserPublicSerializer(paginated_users, many=True)
        
        # 返回分页响应
        return Response({
            'code': 200,
            'message': 'success',
            'data': {
                'items': serializer.data,
                'total': paginator.page.paginator.count,
                'page': paginator.page.number,
                'page_size': paginator.page_size,
                'total_pages': paginator.page.paginator.num_pages,
            }
        }, status=status.HTTP_200_OK)


class UserPublicInfoView(APIView):
    """
    获取用户公开信息接口
    GET /api/v1/users/{user_id}
    """
    permission_classes = [AllowAny]
    
    def get(self, request, user_id):
        """获取用户公开信息"""
        # 查找用户
        try:
            user = User.objects.get(id=user_id, status='active')
        except User.DoesNotExist:
            return Response({
                'code': 404,
                'message': '用户不存在'
            }, status=status.HTTP_404_NOT_FOUND)
        
        # 返回公开信息（传递request上下文以获取is_following状态）
        serializer = UserPublicSerializer(user, context={'request': request})
        
        return Response({
            'code': 200,
            'message': '获取成功',
            'data': serializer.data
        }, status=status.HTTP_200_OK)


class UserBlogListView(APIView):
    """
    获取用户博客列表接口
    GET /api/v1/users/{user_id}/blogs
    """
    permission_classes = [AllowAny]
    pagination_class = StandardPagination
    
    def get(self, request, user_id):
        """获取用户的博客列表"""
        # 查找用户
        try:
            user = User.objects.get(id=user_id, status='active')
        except User.DoesNotExist:
            return Response({
                'code': 404,
                'message': '用户不存在'
            }, status=status.HTTP_404_NOT_FOUND)
        
        # 获取状态过滤参数
        status_filter = request.GET.get('status', 'published')
        
        # 如果查询草稿，需要验证是否是本人
        if status_filter == 'draft':
            if not request.user.is_authenticated or request.user.id != user_id:
                return Response({
                    'code': 403,
                    'message': '无权查看草稿'
                }, status=status.HTTP_403_FORBIDDEN)
        
        # 查询用户的博客
        blogs = BlogPost.objects.filter(
            author_id=user_id,
            status=status_filter
        ).select_related('author')
        
        # 根据状态排序
        if status_filter == 'published':
            blogs = blogs.order_by('-published_at')
        else:
            blogs = blogs.order_by('-created_at')
        
        # 分页
        paginator = self.pagination_class()
        paginated_blogs = paginator.paginate_queryset(blogs, request)
        
        # 序列化
        serializer = BlogPostListSerializer(paginated_blogs, many=True)
        
        # 返回分页响应
        return paginator.get_paginated_response(serializer.data)


class UserQuestionListView(APIView):
    """
    获取用户问题列表接口
    GET /api/v1/users/{user_id}/questions
    """
    permission_classes = [AllowAny]
    pagination_class = StandardPagination
    
    def get(self, request, user_id):
        """获取用户的问题列表"""
        # 查找用户
        try:
            user = User.objects.get(id=user_id, status='active')
        except User.DoesNotExist:
            return Response({
                'code': 404,
                'message': '用户不存在'
            }, status=status.HTTP_404_NOT_FOUND)
        
        # 查询用户的问题
        questions = Question.objects.filter(
            author_id=user_id,
            status='active'
        ).select_related('author').order_by('-created_at')
        
        # 分页
        paginator = self.pagination_class()
        paginated_questions = paginator.paginate_queryset(questions, request)
        
        # 序列化
        serializer = QuestionListSerializer(paginated_questions, many=True)
        
        # 返回分页响应
        return paginator.get_paginated_response(serializer.data)


class UserDynamicListView(APIView):
    """
    获取用户动态列表接口
    GET /api/v1/users/{user_id}/dynamics
    """
    permission_classes = [AllowAny]
    pagination_class = StandardPagination
    
    def get(self, request, user_id):
        """获取用户的动态列表"""
        # 查找用户
        try:
            user = User.objects.get(id=user_id, status='active')
        except User.DoesNotExist:
            return Response({
                'code': 404,
                'message': '用户不存在'
            }, status=status.HTTP_404_NOT_FOUND)
        
        # 查询用户的动态
        dynamics = Dynamic.objects.filter(
            user_id=user_id,
            visibility='public'  # 只返回公开动态
        ).select_related('user').order_by('-created_at')
        
        # 分页
        paginator = self.pagination_class()
        paginated_dynamics = paginator.paginate_queryset(dynamics, request)
        
        # 序列化
        serializer = DynamicSerializer(paginated_dynamics, many=True, context={'request': request})
        
        # 返回分页响应
        return paginator.get_paginated_response(serializer.data)


class UserFollowingListView(APIView):
    """
    获取用户关注列表接口
    GET /api/v1/users/{user_id}/following
    """
    permission_classes = [AllowAny]
    pagination_class = StandardPagination
    
    def get(self, request, user_id):
        """获取用户的关注列表"""
        # 查找用户
        try:
            user = User.objects.get(id=user_id, status='active')
        except User.DoesNotExist:
            return Response({
                'code': 404,
                'message': '用户不存在'
            }, status=status.HTTP_404_NOT_FOUND)
        
        # 查询关注关系
        from apps.interactions.models import Follow
        follows = Follow.objects.filter(
            follower_id=user_id
        ).select_related('following').order_by('-created_at')
        
        # 分页
        paginator = self.pagination_class()
        paginated_follows = paginator.paginate_queryset(follows, request)
        
        # 序列化关注的用户信息
        following_users = []
        for follow in paginated_follows:
            following_user = follow.following
            following_users.append({
                'id': following_user.id,
                'username': following_user.username,
                'nickname': following_user.nickname,
                'avatar_url': following_user.avatar_url,
                'bio': following_user.bio,
                'followed_at': follow.created_at
            })
        
        # 返回分页响应
        return Response({
            'code': 200,
            'message': 'success',
            'data': {
                'items': following_users,
                'total': paginator.page.paginator.count,
                'page': paginator.page.number,
                'page_size': paginator.page_size,
                'total_pages': paginator.page.paginator.num_pages,
            }
        }, status=status.HTTP_200_OK)


class UserFollowersListView(APIView):
    """
    获取用户粉丝列表接口
    GET /api/v1/users/{user_id}/followers
    """
    permission_classes = [AllowAny]
    pagination_class = StandardPagination
    
    def get(self, request, user_id):
        """获取用户的粉丝列表"""
        # 查找用户
        try:
            user = User.objects.get(id=user_id, status='active')
        except User.DoesNotExist:
            return Response({
                'code': 404,
                'message': '用户不存在'
            }, status=status.HTTP_404_NOT_FOUND)
        
        # 查询粉丝关系
        from apps.interactions.models import Follow
        follows = Follow.objects.filter(
            following_id=user_id
        ).select_related('follower').order_by('-created_at')
        
        # 分页
        paginator = self.pagination_class()
        paginated_follows = paginator.paginate_queryset(follows, request)
        
        # 序列化粉丝用户信息
        follower_users = []
        for follow in paginated_follows:
            follower_user = follow.follower
            follower_users.append({
                'id': follower_user.id,
                'username': follower_user.username,
                'nickname': follower_user.nickname,
                'avatar_url': follower_user.avatar_url,
                'bio': follower_user.bio,
                'followed_at': follow.created_at
            })
        
        # 返回分页响应
        return Response({
            'code': 200,
            'message': 'success',
            'data': {
                'items': follower_users,
                'total': paginator.page.paginator.count,
                'page': paginator.page.number,
                'page_size': paginator.page_size,
                'total_pages': paginator.page.paginator.num_pages,
            }
        }, status=status.HTTP_200_OK)



class UserColumnSubscriptionsListView(APIView):
    """
    获取用户专栏订阅列表接口
    GET /api/v1/users/{user_id}/column-subscriptions
    """
    permission_classes = [AllowAny]
    pagination_class = StandardPagination
    
    def get(self, request, user_id):
        """获取用户的专栏订阅列表"""
        # 查找用户
        try:
            user = User.objects.get(id=user_id, status='active')
        except User.DoesNotExist:
            return Response({
                'code': 404,
                'message': '用户不存在'
            }, status=status.HTTP_404_NOT_FOUND)
        
        # 查询专栏订阅关系
        from apps.interactions.models import ColumnSubscription
        from apps.columns.models import Column
        
        subscriptions = ColumnSubscription.objects.filter(
            user_id=user_id
        ).select_related('column', 'column__author').order_by('-created_at')
        
        # 只返回活跃的专栏
        subscriptions = subscriptions.filter(column__status='active')
        
        # 分页
        paginator = self.pagination_class()
        paginated_subscriptions = paginator.paginate_queryset(subscriptions, request)
        
        # 序列化专栏信息
        column_list = []
        for subscription in paginated_subscriptions:
            column = subscription.column
            column_list.append({
                'id': column.id,
                'name': column.name,
                'description': column.description,
                'cover_image': column.cover_image,
                'author': {
                    'id': column.author.id,
                    'username': column.author.username,
                    'nickname': column.author.nickname,
                    'avatar_url': column.author.avatar_url,
                },
                'post_count': column.post_count,
                'subscriber_count': column.subscriber_count,
                'subscribed_at': subscription.created_at,
            })
        
        # 返回分页响应
        return Response({
            'code': 200,
            'message': 'success',
            'data': {
                'items': column_list,
                'total': paginator.page.paginator.count,
                'page': paginator.page.number,
                'page_size': paginator.page_size,
                'total_pages': paginator.page.paginator.num_pages,
            }
        }, status=status.HTTP_200_OK)


class FollowUserView(APIView):
    """
    关注/取消关注用户接口
    POST /api/v1/users/<user_id>/follow/
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request, user_id):
        """关注或取消关注用户"""
        from apps.interactions.models import Follow
        from apps.common.response_utils import APIResponse
        
        # 不能关注自己
        if request.user.id == user_id:
            return APIResponse.error(message='不能关注自己', code=400)
        
        # 检查目标用户是否存在
        try:
            target_user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return APIResponse.not_found(message='用户不存在')
        
        # 检查是否已关注
        follow = Follow.objects.filter(
            follower=request.user,
            following=target_user
        ).first()
        
        if follow:
            # 已关注，取消关注
            follow.delete()
            return APIResponse.success(
                data={'following': False},
                message='取消关注成功'
            )
        else:
            # 未关注，添加关注
            Follow.objects.create(
                follower=request.user,
                following=target_user
            )
            return APIResponse.success(
                data={'following': True},
                message='关注成功'
            )
