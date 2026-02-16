# 后端开发规范与最佳实践

## 一、代码规范

### 1.1 命名规范

#### 模型命名
```python
# 模型类使用大驼峰命名法
class BlogPost(models.Model):
    pass

class UserProfile(models.Model):
    pass
```

#### 字段命名
```python
# 使用小写下划线命名法
class BlogPost(models.Model):
    title = models.CharField(max_length=200)
    created_at = models.DateTimeField(auto_now_add=True)
    is_published = models.BooleanField(default=False)
    view_count = models.IntegerField(default=0)
```

#### 方法命名
```python
class BlogService:
    def create_blog_post(self, data):
        """创建博客文章"""
        pass
    
    def get_popular_blogs(self, limit=10):
        """获取热门博客"""
        pass
    
    def _validate_blog_data(self, data):
        """内部验证方法（私有）"""
        pass
```

### 1.2 文档字符串规范

```python
class BlogPost(models.Model):
    """
    博客文章模型
    
    用于存储用户的博客文章内容，支持Markdown格式
    """
    
    title = models.CharField(max_length=200, verbose_name='标题')
    
    def publish(self):
        """
        发布博客文章
        
        将文章状态从草稿改为已发布，并更新发布时间
        
        Returns:
            bool: 发布是否成功
            
        Raises:
            ValidationError: 当文章不符合发布条件时
        """
        if not self.title or not self.content_markdown:
            raise ValidationError('标题和内容不能为空')
        
        self.status = 'published'
        self.published_at = timezone.now()
        self.save()
        return True
```

### 1.3 导入顺序规范

```python
# 1. 标准库导入
import os
import json
from datetime import datetime

# 2. 第三方库导入
from django.db import models
from django.conf import settings
from rest_framework import serializers

# 3. Django相关导入
from django.contrib.auth.models import User
from django.utils import timezone

# 4. 本地应用导入
from apps.users.models import User
from apps.common.models import Tag
from .models import BlogPost
```

## 二、API设计规范

### 2.1 URL设计规范

```
# RESTful风格
GET    /api/v1/blogs/          # 获取博客列表
POST   /api/v1/blogs/          # 创建博客
GET    /api/v1/blogs/{id}/     # 获取博客详情
PUT    /api/v1/blogs/{id}/     # 更新博客
DELETE /api/v1/blogs/{id}/     # 删除博客

# 嵌套资源
GET    /api/v1/blogs/{id}/comments/     # 获取博客评论
POST   /api/v1/blogs/{id}/comments/     # 创建评论

# 动作端点
POST   /api/v1/blogs/{id}/publish/      # 发布博客
POST   /api/v1/blogs/{id}/unpublish/    # 取消发布
```

### 2.2 响应格式规范

```python
# 成功响应
{
    "code": 200,
    "message": "success",
    "data": {
        "id": 1,
        "title": "博客标题"
    }
}

# 分页响应
{
    "code": 200,
    "message": "success",
    "data": {
        "items": [...],
        "pagination": {
            "page": 1,
            "page_size": 20,
            "total": 100,
            "total_pages": 5
        }
    }
}

# 错误响应
{
    "code": 400,
    "message": "参数错误",
    "errors": {
        "title": ["标题不能为空"],
        "content": ["内容长度不能少于10个字符"]
    }
}
```

### 2.3 错误码规范

```python
# HTTP状态码映射
SUCCESS = 200
CREATED = 201
BAD_REQUEST = 400
UNAUTHORIZED = 401
FORBIDDEN = 403
NOT_FOUND = 404
SERVER_ERROR = 500

# 业务错误码
VALIDATION_ERROR = 1001      # 参数验证错误
PERMISSION_DENIED = 1002     # 权限不足
RESOURCE_NOT_FOUND = 1003    # 资源不存在
DUPLICATE_ENTRY = 1004       # 重复记录
OPERATION_FAILED = 1005      # 操作失败
```

## 三、数据库设计规范

### 3.1 模型设计

```python
class BlogPost(models.Model):
    """博客文章模型"""
    
    # 基础字段
    title = models.CharField(max_length=200, verbose_name='标题')
    content = models.TextField(verbose_name='内容')
    
    # 关联字段
    author = models.ForeignKey(
        'users.User',
        on_delete=models.CASCADE,
        related_name='blog_posts',
        db_index=True,
        verbose_name='作者'
    )
    
    # 状态字段
    STATUS_CHOICES = [
        ('draft', '草稿'),
        ('published', '已发布'),
        ('deleted', '已删除'),
    ]
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='draft',
        db_index=True,
        verbose_name='状态'
    )
    
    # 统计字段
    view_count = models.IntegerField(default=0, db_index=True, verbose_name='浏览量')
    like_count = models.IntegerField(default=0, verbose_name='点赞数')
    
    # 时间字段
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='创建时间')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新时间')
    published_at = models.DateTimeField(null=True, blank=True, verbose_name='发布时间')
    
    class Meta:
        db_table = 'blog_posts'
        verbose_name = '博客文章'
        verbose_name_plural = '博客文章'
        ordering = ['-published_at', '-created_at']
        indexes = [
            models.Index(fields=['author', 'status']),
            models.Index(fields=['status', '-published_at']),
        ]
```

### 3.2 查询优化

```python
# ✅ 推荐：使用select_related和prefetch_related
def get_blog_list_optimized():
    return BlogPost.objects.select_related('author').prefetch_related('tags')

# ✅ 推荐：使用only和defer只获取需要的字段
def get_blog_titles():
    return BlogPost.objects.only('title', 'created_at')

# ❌ 避免：N+1查询问题
def get_blog_list_bad():
    blogs = BlogPost.objects.all()
    for blog in blogs:
        print(blog.author.username)  # 每次都会触发数据库查询

# ✅ 正确：提前join关联表
def get_blog_list_good():
    blogs = BlogPost.objects.select_related('author')
    for blog in blogs:
        print(blog.author.username)  # 不会触发额外查询
```

## 四、安全规范

### 4.1 认证授权

```python
# 权限装饰器
from rest_framework.permissions import BasePermission

class IsOwnerOrReadOnly(BasePermission):
    """
    自定义权限：只有所有者可以编辑
    """
    def has_object_permission(self, request, view, obj):
        # 读取权限允许任何请求
        if request.method in ['GET', 'HEAD', 'OPTIONS']:
            return True
        
        # 写入权限只给所有者
        return obj.author == request.user

# 在视图中使用
class BlogDetailView(APIView):
    permission_classes = [IsOwnerOrReadOnly]
    
    def put(self, request, pk):
        blog = self.get_object(pk)
        self.check_object_permissions(request, blog)
        # 更新逻辑...
```

### 4.2 输入验证

```python
# 序列化器验证
class BlogPostSerializer(serializers.ModelSerializer):
    class Meta:
        model = BlogPost
        fields = ['title', 'content', 'tags']
    
    def validate_title(self, value):
        """验证标题"""
        if len(value) < 5:
            raise serializers.ValidationError('标题长度不能少于5个字符')
        
        if len(value) > 200:
            raise serializers.ValidationError('标题长度不能超过200个字符')
        
        # 检查敏感词
        if contains_sensitive_words(value):
            raise serializers.ValidationError('标题包含敏感词汇')
        
        return value
    
    def validate_content(self, value):
        """验证内容"""
        if len(value) < 10:
            raise serializers.ValidationError('内容长度不能少于10个字符')
        
        # 清理HTML内容
        cleaned_content = bleach.clean(
            value,
            tags=['p', 'br', 'strong', 'em', 'a'],
            attributes={'a': ['href']}
        )
        
        return cleaned_content
```

### 4.3 速率限制

```python
from django.utils.decorators import method_decorator
from apps.common.ratelimit import api_ratelimit

class BlogCreateView(APIView):
    @method_decorator(api_ratelimit(key='user', rate='10/m'))
    def post(self, request):
        """创建博客（限制每分钟10次）"""
        # 创建逻辑...

class LoginView(APIView):
    @method_decorator(api_ratelimit(key='ip', rate='5/m'))
    def post(self, request):
        """用户登录（限制每分钟5次）"""
        # 登录逻辑...
```

## 五、缓存规范

### 5.1 缓存键命名

```python
class CacheKeys:
    """缓存键常量管理"""
    
    # 用户相关
    USER_PROFILE = 'user:profile:{user_id}'
    USER_STATS = 'user:stats:{user_id}'
    
    # 内容相关
    BLOG_LIST = 'blog:list:{page}:{limit}'
    BLOG_DETAIL = 'blog:detail:{blog_id}'
    HOT_BLOGS = 'blog:hot:{limit}'
    
    # 交互相关
    LIKE_COUNT = 'like:count:{content_type}:{content_id}'
    COLLECTION_STATUS = 'collection:status:{user_id}:{content_type}:{content_id}'

# 使用示例
def get_blog_detail(blog_id):
    cache_key = CacheKeys.BLOG_DETAIL.format(blog_id=blog_id)
    cached_data = cache.get(cache_key)
    
    if cached_data:
        return cached_data
    
    # 从数据库获取并缓存
    blog = BlogPost.objects.get(id=blog_id)
    cache.set(cache_key, blog, timeout=300)  # 5分钟过期
    return blog
```

### 5.2 缓存策略

```python
# 缓存穿透防护
def get_user_profile(user_id):
    cache_key = f'user:profile:{user_id}'
    
    # 先查缓存
    cached_data = cache.get(cache_key)
    if cached_data is not None:
        return cached_data
    
    # 查数据库
    try:
        user = User.objects.get(id=user_id)
        profile_data = {
            'id': user.id,
            'username': user.username,
            'avatar': user.avatar_url
        }
        # 缓存数据
        cache.set(cache_key, profile_data, timeout=600)
        return profile_data
    except User.DoesNotExist:
        # 缓存空值防止穿透（短时间）
        cache.set(cache_key, None, timeout=60)
        return None

# 缓存更新策略
def update_blog_post(blog_id, data):
    # 1. 更新数据库
    blog = BlogPost.objects.get(id=blog_id)
    for key, value in data.items():
        setattr(blog, key, value)
    blog.save()
    
    # 2. 删除相关缓存
    cache_keys = [
        CacheKeys.BLOG_DETAIL.format(blog_id=blog_id),
        CacheKeys.HOT_BLOGS.format(limit=10),
    ]
    cache.delete_many(cache_keys)
    
    return blog
```

## 六、日志规范

### 6.1 日志级别使用

```python
import logging

logger = logging.getLogger(__name__)

def create_blog_post(user, data):
    try:
        # DEBUG: 详细调试信息
        logger.debug(f'开始创建博客，用户: {user.username}')
        
        # INFO: 一般信息
        logger.info(f'用户 {user.username} 创建博客: {data.get("title")}')
        
        blog = BlogPost.objects.create(
            author=user,
            title=data['title'],
            content=data['content']
        )
        
        # INFO: 操作成功
        logger.info(f'博客创建成功，ID: {blog.id}')
        
        return blog
        
    except ValidationError as e:
        # WARNING: 警告信息
        logger.warning(f'博客创建失败，数据验证错误: {e}')
        raise
        
    except Exception as e:
        # ERROR: 错误信息
        logger.error(f'博客创建异常，用户: {user.username}, 错误: {e}', exc_info=True)
        raise
```

### 6.2 敏感信息处理

```python
# ❌ 错误：记录敏感信息
logger.info(f'用户登录，用户名: {username}, 密码: {password}')

# ✅ 正确：过滤敏感信息
logger.info(f'用户登录尝试，用户名: {username}')

# 日志过滤器
class SensitiveDataFilter(logging.Filter):
    def filter(self, record):
        if isinstance(record.args, dict):
            # 移除敏感字段
            sensitive_fields = ['password', 'token', 'secret']
            for field in sensitive_fields:
                if field in record.args:
                    record.args[field] = '***'
        return True
```

## 七、测试规范

### 7.1 测试结构

```
apps/
└── blogs/
    ├── tests/
    │   ├── __init__.py
    │   ├── test_models.py      # 模型测试
    │   ├── test_serializers.py # 序列化器测试
    │   ├── test_views.py       # 视图测试
    │   └── test_services.py    # 服务层测试
    └── conftest.py             # 测试配置和fixture
```

### 7.2 测试示例

```python
import pytest
from django.test import TestCase
from apps.blogs.models import BlogPost
from apps.users.models import User

@pytest.mark.django_db
class TestBlogPostModel:
    """博客文章模型测试"""
    
    @pytest.fixture
    def user(self):
        return User.objects.create(
            username='testuser',
            email='test@example.com',
            password_hash='hashed_password'
        )
    
    def test_create_blog_post(self, user):
        """测试创建博客文章"""
        blog = BlogPost.objects.create(
            author=user,
            title='测试博客',
            content_markdown='# 标题\n内容',
            status='published'
        )
        
        assert blog.title == '测试博客'
        assert blog.author == user
        assert blog.status == 'published'
        assert blog.view_count == 0
    
    def test_blog_str_representation(self, user):
        """测试字符串表示"""
        blog = BlogPost.objects.create(
            author=user,
            title='测试博客',
            content_markdown='内容'
        )
        
        assert str(blog) == '测试博客'
    
    def test_published_at_auto_set(self, user):
        """测试发布时间自动设置"""
        blog = BlogPost.objects.create(
            author=user,
            title='测试博客',
            content_markdown='内容',
            status='published'
        )
        
        assert blog.published_at is not None

@pytest.mark.django_db
class TestBlogPostAPI:
    """博客API测试"""
    
    def test_get_blog_list(self, client, user):
        """测试获取博客列表"""
        # 创建测试数据
        BlogPost.objects.create(
            author=user,
            title='博客1',
            content_markdown='内容1',
            status='published'
        )
        
        # 发送请求
        response = client.get('/api/v1/blogs/')
        
        # 断言
        assert response.status_code == 200
        assert len(response.data['data']) == 1
```

## 八、部署规范

### 8.1 环境配置

```python
# settings/base.py - 基础配置
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent

# 安全设置
SECRET_KEY = os.environ.get('SECRET_KEY')
DEBUG = False
ALLOWED_HOSTS = []

# 数据库配置
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': os.environ.get('POSTGRES_DB'),
        'USER': os.environ.get('POSTGRES_USER'),
        'PASSWORD': os.environ.get('POSTGRES_PASSWORD'),
        'HOST': os.environ.get('POSTGRES_HOST', 'localhost'),
        'PORT': os.environ.get('POSTGRES_PORT', '5432'),
        'CONN_MAX_AGE': 600,
        'OPTIONS': {
            'connect_timeout': 10,
        }
    }
}

# 缓存配置
CACHES = {
    'default': {
        'BACKEND': 'django_redis.cache.RedisCache',
        'LOCATION': os.environ.get('REDIS_URL'),
        'OPTIONS': {
            'CLIENT_CLASS': 'django_redis.client.DefaultClient',
            'CONNECTION_POOL_KWARGS': {
                'max_connections': 50,
                'retry_on_timeout': True,
            }
        }
    }
}
```

### 8.2 Docker配置

```dockerfile
# Dockerfile
FROM python:3.9-slim

# 设置工作目录
WORKDIR /app

# 安装系统依赖
RUN apt-get update && apt-get install -y \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# 复制依赖文件
COPY requirements/base.txt requirements/production.txt ./

# 安装Python依赖
RUN pip install --no-cache-dir -r production.txt

# 复制应用代码
COPY . .

# 创建非root用户
RUN useradd --create-home --shell /bin/bash app && \
    chown -R app:app /app
USER app

# 暴露端口
EXPOSE 8000

# 启动命令
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "config.wsgi:application"]
```

## 九、监控和运维

### 9.1 健康检查

```python
# views.py
from django.http import JsonResponse
from django.db import connections
from django.core.cache import cache

def health_check(request):
    """健康检查端点"""
    status = {
        'status': 'healthy',
        'service': 'backend',
        'version': '1.0.0',
        'checks': {}
    }
    
    # 数据库检查
    try:
        db_conn = connections['default']
        db_conn.cursor()
        status['checks']['database'] = 'ok'
    except Exception as e:
        status['checks']['database'] = f'error: {str(e)}'
        status['status'] = 'unhealthy'
    
    # 缓存检查
    try:
        cache.set('health_check', 'ok', timeout=1)
        if cache.get('health_check') == 'ok':
            status['checks']['cache'] = 'ok'
        else:
            raise Exception('Cache check failed')
    except Exception as e:
        status['checks']['cache'] = f'error: {str(e)}'
        status['status'] = 'unhealthy'
    
    status_code = 200 if status['status'] == 'healthy' else 503
    return JsonResponse(status, status=status_code)
```

### 9.2 性能监控

```python
# middleware.py
import time
import logging

logger = logging.getLogger('performance')

class PerformanceMiddleware:
    """性能监控中间件"""
    
    def __init__(self, get_response):
        self.get_response = get_response
    
    def __call__(self, request):
        start_time = time.time()
        
        response = self.get_response(request)
        
        # 记录处理时间
        duration = time.time() - start_time
        if duration > 1.0:  # 超过1秒的请求记录警告
            logger.warning(
                f'Slow request: {request.path} took {duration:.2f}s',
                extra={
                    'path': request.path,
                    'method': request.method,
                    'duration': duration
                }
            )
        
        return response
```

这份规范文档涵盖了后端开发的主要方面，可以根据团队实际情况进行调整和完善。