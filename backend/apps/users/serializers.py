"""
用户相关序列化器
"""

from rest_framework import serializers
from .models import User
from .password_utils import PasswordUtils
from apps.common.default_images import DefaultImageManager
from apps.common.models import EmailVerificationCode


class UserRegisterSerializer(serializers.Serializer):
    """用户注册序列化器"""

    username = serializers.CharField(
        max_length=50,
        required=True,
        error_messages={
            'required': '用户名不能为空',
            'max_length': '用户名长度不能超过50个字符'
        }
    )
    real_name = serializers.CharField(
        max_length=100,
        required=True,
        error_messages={
            'required': '真实姓名不能为空',
            'max_length': '真实姓名长度不能超过100个字符'
        }
    )
    email = serializers.EmailField(
        required=True,
        error_messages={
            'required': '邮箱不能为空',
            'invalid': '邮箱格式不正确'
        }
    )
    verification_code = serializers.CharField(
        max_length=6,
        required=True,
        error_messages={
            'required': '验证码不能为空',
            'max_length': '验证码格式不正确'
        }
    )
    password = serializers.CharField(
        min_length=6,
        max_length=128,
        write_only=True,
        required=True,
        error_messages={
            'required': '密码不能为空',
            'min_length': '密码长度不能少于6个字符',
            'max_length': '密码长度不能超过128个字符'
        }
    )

    def validate_username(self, value):
        """验证用户名唯一性"""
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError('用户名已存在')
        return value

    def validate_email(self, value):
        """验证邮箱唯一性"""
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError('邮箱已被注册')
        return value

    def validate_verification_code(self, value):
        """验证邮箱验证码"""
        email = self.initial_data.get('email')
        from apps.common.redis_verification import verify_verification_code
        if not verify_verification_code(email, value, 'register'):
            raise serializers.ValidationError('验证码无效或已过期')
        return value

    def create(self, validated_data):
        """创建用户"""
        # 哈希密码
        password = validated_data.pop('password')
        password_hash = PasswordUtils.hash_password(password)

        # 移除验证码字段，因为不需要存储
        validated_data.pop('verification_code', None)

        # 分配随机默认头像
        avatar_url = DefaultImageManager.get_random_avatar()

        # 创建用户
        user = User.objects.create(
            username=validated_data['username'],
            real_name=validated_data.get('real_name', ''),
            email=validated_data['email'],
            password_hash=password_hash,
            avatar_url=avatar_url,
            role='user',  # 默认角色为普通用户
            status='active'
        )

        return user


class UserLoginSerializer(serializers.Serializer):
    """用户登录序列化器"""

    username = serializers.CharField(
        required=True,
        error_messages={'required': '用户名不能为空'}
    )
    password = serializers.CharField(
        required=True,
        write_only=True,
        error_messages={'required': '密码不能为空'}
    )


class UserBasicSerializer(serializers.ModelSerializer):
    """用户基本信息序列化器（用于嵌套显示）"""

    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'nickname', 'avatar_url']
        read_only_fields = fields

    def get_avatar_url(self, obj):
        """获取头像URL，如果没有则返回默认头像"""
        if obj.avatar_url:
            return DefaultImageManager.get_avatar_url(obj.avatar_url)
        return DefaultImageManager.get_avatar_url()


class UserSerializer(serializers.ModelSerializer):
    """用户信息序列化器"""

    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'real_name', 'email', 'nickname',
                  'bio', 'avatar_url', 'role', 'created_at']
        read_only_fields = ['id', 'username', 'email', 'role', 'created_at']

    def get_avatar_url(self, obj):
        """获取头像URL，如果没有则返回默认头像"""
        if obj.avatar_url:
            return DefaultImageManager.get_avatar_url(obj.avatar_url)
        return DefaultImageManager.get_avatar_url()


class UserDetailSerializer(serializers.ModelSerializer):
    """用户详细信息序列化器（包含统计数据）"""

    stats = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'real_name', 'email', 'nickname',
                  'bio', 'avatar_url', 'role', 'created_at', 'stats']
        read_only_fields = ['id', 'username', 'email', 'role', 'created_at']

    def get_avatar_url(self, obj):
        """获取头像URL，如果没有则返回默认头像"""
        if obj.avatar_url:
            return DefaultImageManager.get_avatar_url(obj.avatar_url)
        return DefaultImageManager.get_avatar_url()

    def get_stats(self, obj):
        """获取用户统计数据"""
        # 导入模型（避免循环导入）
        from apps.blogs.models import BlogPost
        from apps.interactions.models import Follow

        # 统计文章数（只统计已发布的）
        post_count = BlogPost.objects.filter(
            author_id=obj.id, status='published').count()

        # 统计粉丝数
        follower_count = Follow.objects.filter(following_id=obj.id).count()

        # 统计关注数
        following_count = Follow.objects.filter(follower_id=obj.id).count()

        return {
            'post_count': post_count,
            'follower_count': follower_count,
            'following_count': following_count
        }


class UserUpdateSerializer(serializers.ModelSerializer):
    """用户信息更新序列化器"""

    class Meta:
        model = User
        fields = ['real_name', 'nickname', 'bio']

    def validate_real_name(self, value):
        """验证真实姓名"""
        if value is None:
            return value

        # 清理空白字符
        value = value.strip()

        # 检查是否包含空字符
        if '\x00' in value:
            raise serializers.ValidationError('真实姓名不能包含空字符')

        # 验证长度
        if len(value) > 100:
            raise serializers.ValidationError('真实姓名长度不能超过100个字符')

        return value

    def validate_nickname(self, value):
        """验证昵称"""
        if value is None:
            return value

        # 清理空白字符
        value = value.strip()

        # 检查是否包含空字符
        if '\x00' in value:
            raise serializers.ValidationError('昵称不能包含空字符')

        # 验证长度
        if len(value) > 50:
            raise serializers.ValidationError('昵称长度不能超过50个字符')

        return value

    def validate_bio(self, value):
        """验证个人简介"""
        if value is None:
            return value

        # 清理空白字符
        value = value.strip()

        # 检查是否包含空字符
        if '\x00' in value:
            raise serializers.ValidationError('个人简介不能包含空字符')

        return value


class UserPublicSerializer(serializers.ModelSerializer):
    """用户公开信息序列化器（不包含邮箱等私密信息）- 用于列表嵌套"""

    avatar_url = serializers.SerializerMethodField()
    blog_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = User
        fields = ['id', 'username', 'nickname', 'bio', 'avatar_url', 'created_at', 'blog_count']
        read_only_fields = fields

    def get_avatar_url(self, obj):
        """获取头像URL，如果没有则返回默认头像"""
        if obj.avatar_url:
            return DefaultImageManager.get_avatar_url(obj.avatar_url)
        return DefaultImageManager.get_avatar_url()


class UserPublicDetailSerializer(serializers.ModelSerializer):
    """用户公开详情序列化器（包含统计数据）- 用于用户详情页"""

    stats = serializers.SerializerMethodField()
    blog_count = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'nickname', 'bio', 'avatar_url',
                  'created_at', 'stats', 'blog_count', 'is_following']
        read_only_fields = fields

    def get_avatar_url(self, obj):
        """获取头像URL，如果没有则返回默认头像"""
        if obj.avatar_url:
            return DefaultImageManager.get_avatar_url(obj.avatar_url)
        return DefaultImageManager.get_avatar_url()

    def get_blog_count(self, obj):
        """获取用户博客数量"""
        from apps.blogs.models import BlogPost
        return BlogPost.objects.filter(author_id=obj.id, status='published').count()

    def get_is_following(self, obj):
        """获取当前用户是否关注了该用户"""
        request = self.context.get('request')
        if request and hasattr(request, 'user') and request.user and request.user.is_authenticated:
            from apps.interactions.models import Follow
            return Follow.objects.filter(
                follower=request.user,
                following=obj
            ).exists()
        return False

    def get_stats(self, obj):
        """获取用户统计数据"""
        # 导入模型（避免循环导入）
        from apps.blogs.models import BlogPost
        from apps.interactions.models import Follow

        # 统计文章数（只统计已发布的）
        post_count = BlogPost.objects.filter(
            author_id=obj.id, status='published').count()

        # 统计粉丝数
        follower_count = Follow.objects.filter(following_id=obj.id).count()

        # 统计关注数
        following_count = Follow.objects.filter(follower_id=obj.id).count()

        return {
            'post_count': post_count,
            'follower_count': follower_count,
            'following_count': following_count
        }




class UserDeleteAccountSerializer(serializers.Serializer):
    """用户账号注销序列化器"""

    password = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'},
        error_messages={
            'required': '密码不能为空'
        }
    )

    confirmation = serializers.BooleanField(
        required=True,
        error_messages={
            'required': '必须确认您了解此操作的后果'
        }
    )

    def validate(self, data):
        """验证密码和确认信息"""
        user = self.context['request'].user

        # 验证密码
        if not PasswordUtils.verify_password(data['password'], user.password_hash):
            raise serializers.ValidationError({'password': '密码错误'})

        # 验证确认信息
        if not data['confirmation']:
            raise serializers.ValidationError({'confirmation': '必须确认您了解此操作的后果'})

        return data
