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
    UserPublicSerializer,
    UserPublicDetailSerializer
)
from .models import User
from .models_session import UserSession
from .jwt_utils import JWTUtils
from .password_utils import PasswordUtils
from .login_log_utils import log_login_success, log_login_failed
from apps.common.utils import validate_image, process_image, generate_unique_filename
from apps.common.pagination import StandardPagination
from apps.common.ratelimit import api_ratelimit, get_rate_limit, ratelimit_key_ip
from apps.blogs.models import BlogPost
from apps.blogs.serializers import BlogPostListSerializer
from apps.dynamics.models import Dynamic
from apps.dynamics.serializers import DynamicSerializer


class RegisterView(APIView):
    """
    用户注册接口
    POST /api/v1/auth/register
    """
    permission_classes = [AllowAny]
    
    @method_decorator(api_ratelimit(key=ratelimit_key_ip, rate=get_rate_limit('auth_register'), method='POST'))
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
    
    @method_decorator(api_ratelimit(key=ratelimit_key_ip, rate=get_rate_limit('auth_login'), method='POST'))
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
        
        response = Response({
            'code': 200,
            'message': '登录成功',
            'data': {
                'user': user_data,
                'token': token,
                'expires_in': expires_in
            }
        }, status=status.HTTP_200_OK)

        # 为管理员设置 HttpOnly Cookie (安全加固 P4)
        if user.role == 'admin':
            response.set_cookie(
                key='admin_token',
                value=token,
                httponly=True,
                max_age=expires_in,
                samesite='Lax',
                secure=not settings.DEBUG # 生产环境开启 Secure
            )
        
        return response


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
    头像上传接口（符合图片处理规范）
    POST /api/v1/users/me/avatar
    
    功能：
    - 自动压缩为WebP格式（质量80%）
    - 生成多尺寸版本（thumbnail: 150x150, medium: 300x300）
    - 使用CompressedImage模型存储
    - 返回完整的图片元数据和多尺寸URL
    - 向后兼容（保留avatar_url字段）
    """
    permission_classes = [IsAuthenticated]
    
    @method_decorator(api_ratelimit(key='user', rate=get_rate_limit('file_upload'), method='POST'))
    def post(self, request):
        """处理头像上传"""
        import logging
        from apps.common.image_utils import ImageUploadHandler, ImageProcessor
        from apps.common.models import CompressedImage
        
        logger = logging.getLogger(__name__)
        
        # 检查是否有文件
        if 'file' not in request.FILES:
            return Response({
                'code': 400,
                'message': '请选择要上传的文件'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        image_file = request.FILES['file']
        
        try:
            # 1. 验证图片（使用标准验证）
            ImageProcessor.validate_image(image_file, max_size_mb=5)
            
            # 2. 获取原始图片信息
            image_info = ImageProcessor.get_image_info(image_file)
            if not image_info:
                return Response({
                    'code': 400,
                    'message': '无效的图片文件'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # 3. 使用标准图片处理工具类处理上传
            # 自动压缩为WebP、生成多尺寸（thumbnail: 150x150, medium: 300x300）
            results = ImageUploadHandler.process_upload(
                image_file,
                upload_type='avatar',
                generate_sizes=True  # 必须生成多尺寸
            )
            
            # 4. 创建CompressedImage记录
            compressed_image = CompressedImage.objects.create(
                name=image_file.name,
                image_type='avatar',
                uploader=request.user,
                original_image=image_file,
                original_size=image_file.size,
                original_width=image_info['width'],
                original_height=image_info['height'],
                original_format=image_info['format'],
                status='processing'
            )
            
            # 5. 保存压缩后的图片
            compressed_file = results['compressed']
            compressed_image.compressed_image.save(
                compressed_file.name,
                compressed_file,
                save=False
            )
            compressed_image.compressed_size = compressed_file.size
            
            # 6. 保存多尺寸图片并记录URL
            size_variants = {}
            for size_name, size_file in results['sizes'].items():
                # 保存文件到media目录
                file_field = compressed_image.compressed_image
                file_path = file_field.storage.save(
                    f'avatars/{size_name}_{size_file.name}',
                    size_file
                )
                # 生成完整URL
                size_url = file_field.storage.url(file_path)
                size_variants[size_name] = size_url
            
            compressed_image.size_variants = size_variants
            compressed_image.status = 'completed'
            compressed_image.save()
            
            # 7. 更新用户头像URL（使用压缩后的WebP图片）
            user = request.user
            # 保存压缩图片的URL（向后兼容）
            user.avatar_url = compressed_image.compressed_image.url
            user.save()
            
            # 8. 构建完整响应（符合图片处理规范）
            response_data = {
                # 向后兼容字段
                'avatar_url': request.build_absolute_uri(compressed_image.compressed_image.url),
                
                # 新增字段：完整的图片元数据
                'image_id': str(compressed_image.id),
                'original_url': request.build_absolute_uri(compressed_image.original_image.url),
                'compressed_url': request.build_absolute_uri(compressed_image.compressed_image.url),
                
                # 多尺寸版本（响应式图片）
                'size_variants': {
                    'thumbnail': request.build_absolute_uri(size_variants.get('thumbnail', '')),
                    'medium': request.build_absolute_uri(size_variants.get('medium', ''))
                },
                
                # 图片元数据
                'metadata': {
                    'original_size': compressed_image.original_size,
                    'compressed_size': compressed_image.compressed_size,
                    'compression_percentage': compressed_image.compression_percentage,
                    'original_width': compressed_image.original_width,
                    'original_height': compressed_image.original_height,
                    'format': 'WEBP',
                    'quality': 80
                }
            }
            
            logger.info(
                f"用户 {user.username} 上传头像成功: "
                f"原始大小 {compressed_image.original_size_mb}MB, "
                f"压缩后 {compressed_image.compressed_size_mb}MB, "
                f"压缩率 {compressed_image.compression_percentage}%"
            )
            
            return Response({
                'code': 200,
                'message': '头像上传成功',
                'data': response_data
            }, status=status.HTTP_200_OK)
            
        except ValueError as e:
            # 验证错误或处理错误
            logger.warning(f"头像上传验证失败: {str(e)}")
            return Response({
                'code': 400,
                'message': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)
            
        except Exception as e:
            # 未预期的错误
            logger.error(f"头像上传失败: {str(e)}", exc_info=True)
            return Response({
                'code': 500,
                'message': '头像上传失败，请稍后重试'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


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
        
        # 返回公开信息（使用详情序列化器，包含统计数据）
        serializer = UserPublicDetailSerializer(user, context={'request': request})
        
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
        try:
            user = User.objects.get(id=user_id, status='active')
        except User.DoesNotExist:
            return Response({
                'code': 404,
                'message': '用户不存在'
            }, status=status.HTTP_404_NOT_FOUND)
        
        status_filter = request.GET.get('status', 'published')
        is_owner = request.user.is_authenticated and request.user.id == user_id
        
        private_statuses = ['draft', 'pending_review']
        if status_filter in private_statuses and not is_owner:
            return Response({
                'code': 403,
                'message': '无权查看该内容'
            }, status=status.HTTP_403_FORBIDDEN)
        
        valid_statuses = ['published', 'draft', 'pending_review']
        if status_filter not in valid_statuses:
            status_filter = 'published'
        
        blogs = BlogPost.objects.filter(
            author_id=user_id,
            status=status_filter
        ).select_related('author')
        
        if status_filter == 'published':
            blogs = blogs.order_by('-published_at')
        else:
            blogs = blogs.order_by('-created_at')
        
        paginator = self.pagination_class()
        paginated_blogs = paginator.paginate_queryset(blogs, request)
        
        serializer = BlogPostListSerializer(paginated_blogs, many=True)
        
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
        try:
            user = User.objects.get(id=user_id, status='active')
        except User.DoesNotExist:
            return Response({
                'code': 404,
                'message': '用户不存在'
            }, status=status.HTTP_404_NOT_FOUND)
        
        status_filter = request.GET.get('status', 'active')
        is_owner = request.user.is_authenticated and request.user.id == user_id
        
        private_statuses = ['pending_review']
        if status_filter in private_statuses and not is_owner:
            return Response({
                'code': 403,
                'message': '无权查看该内容'
            }, status=status.HTTP_403_FORBIDDEN)
        
        valid_statuses = ['active', 'pending_review']
        if status_filter not in valid_statuses:
            status_filter = 'active'
        
        dynamics = Dynamic.objects.filter(
            user_id=user_id,
            status=status_filter
        ).select_related('user').order_by('-created_at')
        
        paginator = self.pagination_class()
        paginated_dynamics = paginator.paginate_queryset(dynamics, request)
        
        serializer = DynamicSerializer(paginated_dynamics, many=True, context={'request': request})
        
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
