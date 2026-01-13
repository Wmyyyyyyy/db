---
inclusion: always
---

# 安全开发指南

## 安全原则

### 核心安全原则

1. **纵深防御**：在多个层面实施安全措施
2. **最小权限原则**：只授予完成任务所需的最小权限
3. **默认安全**：系统默认配置应该是安全的
4. **失败安全**：系统失败时应该保持安全状态
5. **不信任用户输入**：所有用户输入都应该被验证和清理

## 认证和授权

### JWT认证

**实现要点**：

1. **令牌生成**
   ```python
   # 包含必要信息
   payload = {
       'user_id': user.id,
       'username': user.username,
       'role': user.role,
       'exp': datetime.utcnow() + timedelta(hours=24),
       'iat': datetime.utcnow(),
       'jti': str(uuid.uuid4())  # 唯一标识符
   }
   ```

2. **令牌验证**
   - 验证签名
   - 检查过期时间
   - 检查黑名单

3. **令牌刷新**
   - 旧令牌加入黑名单
   - 生成新令牌

4. **令牌存储**
   - 前端：存储在localStorage或sessionStorage
   - 不要存储在Cookie中（除非使用HttpOnly）

### 密码安全

**必须遵守的规则**：

1. **密码哈希**
   ```python
   # 使用bcrypt
   import bcrypt
   
   def hash_password(password):
       salt = bcrypt.gensalt()
       return bcrypt.hashpw(password.encode('utf-8'), salt)
   ```

2. **密码强度要求**
   - 最小长度：6个字符（建议8个以上）
   - 包含大小写字母、数字和特殊字符（可选）

3. **密码验证**
   ```python
   def verify_password(password, password_hash):
       return bcrypt.checkpw(
           password.encode('utf-8'),
           password_hash.encode('utf-8')
       )
   ```

4. **禁止的做法**
   - ❌ 明文存储密码
   - ❌ 使用MD5或SHA1哈希密码
   - ❌ 在日志中记录密码
   - ❌ 在错误消息中暴露密码

### 权限控制

**基于角色的访问控制（RBAC）**：

```python
# 权限装饰器
from rest_framework.permissions import BasePermission

class IsOwnerOrReadOnly(BasePermission):
    """只有所有者可以编辑"""
    def has_object_permission(self, request, view, obj):
        if request.method in ['GET', 'HEAD', 'OPTIONS']:
            return True
        return obj.author == request.user

class IsAdminUser(BasePermission):
    """只有管理员可以访问"""
    def has_permission(self, request, view):
        return request.user and request.user.role == 'admin'
```

**使用示例**：

```python
class BlogDetailView(APIView):
    permission_classes = [IsOwnerOrReadOnly]
    
    def put(self, request, blog_id):
        blog = get_object_or_404(Blog, id=blog_id)
        self.check_object_permissions(request, blog)
        # 更新博客
```

## XSS防护

### 后端防护（bleach）

**配置白名单**：

```python
import bleach

ALLOWED_TAGS = [
    'p', 'br', 'strong', 'em', 'u', 
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'ul', 'ol', 'li', 
    'a', 'img', 
    'code', 'pre', 'blockquote'
]

ALLOWED_ATTRS = {
    'a': ['href', 'title'],
    'img': ['src', 'alt', 'title']
}

def sanitize_html(html_content):
    """清理HTML内容"""
    return bleach.clean(
        html_content,
        tags=ALLOWED_TAGS,
        attributes=ALLOWED_ATTRS,
        strip=True
    )
```

**使用场景**：

```python
# 在保存用户内容前清理
def create_blog(request):
    content_html = render_markdown(request.data['content_markdown'])
    clean_content = sanitize_html(content_html)
    
    blog = Blog.objects.create(
        content_html=clean_content,
        # ...
    )
```

### 前端防护（DOMPurify）

**配置和使用**：

```javascript
import DOMPurify from 'dompurify'

// 清理HTML
function sanitizeHTML(html) {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'em', 'u',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li',
      'a', 'img',
      'code', 'pre', 'blockquote'
    ],
    ALLOWED_ATTR: ['href', 'src', 'alt', 'title']
  })
}

// 在渲染前使用
<div v-html="sanitizeHTML(blog.content_html)"></div>
```

**危险的做法**：

```javascript
// ❌ 直接渲染用户内容
<div v-html="blog.content"></div>

// ✅ 清理后渲染
<div v-html="sanitizeHTML(blog.content)"></div>
```

## SQL注入防护

### 使用ORM参数化查询

**安全的做法**：

```python
# ✅ 使用ORM
users = User.objects.filter(username=username)

# ✅ 使用参数化查询
from django.db import connection
cursor = connection.cursor()
cursor.execute("SELECT * FROM users WHERE username = %s", [username])
```

**危险的做法**：

```python
# ❌ 字符串拼接
query = f"SELECT * FROM users WHERE username = '{username}'"
cursor.execute(query)

# ❌ 字符串格式化
query = "SELECT * FROM users WHERE username = '%s'" % username
cursor.execute(query)
```

### 输入验证

**验证所有用户输入**：

```python
from rest_framework import serializers

class UserSerializer(serializers.Serializer):
    username = serializers.CharField(
        max_length=50,
        min_length=3,
        required=True
    )
    email = serializers.EmailField(required=True)
    
    def validate_username(self, value):
        # 自定义验证
        if not value.isalnum():
            raise serializers.ValidationError('用户名只能包含字母和数字')
        return value
```

## CSRF防护

### Django CSRF保护

**配置**：

```python
# settings.py
MIDDLEWARE = [
    'django.middleware.csrf.CsrfViewMiddleware',
    # ...
]

# 对于API，可以使用JWT代替CSRF
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'apps.users.authentication.JWTAuthentication',
    ],
}
```

**前端处理**：

```javascript
// 如果使用CSRF token
import axios from 'axios'

axios.defaults.xsrfCookieName = 'csrftoken'
axios.defaults.xsrfHeaderName = 'X-CSRFToken'
```

## 速率限制

### 实现速率限制

**使用django-ratelimit**：

```python
from django_ratelimit.decorators import ratelimit

@ratelimit(key='ip', rate='5/m', method='POST')
def login(request):
    # 登录逻辑
    pass

@ratelimit(key='user', rate='100/h')
def api_endpoint(request):
    # API逻辑
    pass
```

**自定义速率限制**：

```python
from django.core.cache import cache
from rest_framework.exceptions import Throttled

class RateLimitMixin:
    def check_rate_limit(self, key, limit, period):
        """
        检查速率限制
        
        Args:
            key: 限制键（如IP地址或用户ID）
            limit: 限制次数
            period: 时间周期（秒）
        """
        cache_key = f'rate_limit:{key}'
        count = cache.get(cache_key, 0)
        
        if count >= limit:
            raise Throttled(detail='请求过于频繁，请稍后再试')
        
        cache.set(cache_key, count + 1, period)
```

## 敏感信息保护

### 环境变量管理

**不要硬编码敏感信息**：

```python
# ❌ 错误做法
SECRET_KEY = 'my-secret-key-12345'
DATABASE_PASSWORD = 'password123'

# ✅ 正确做法
import os
SECRET_KEY = os.environ.get('SECRET_KEY')
DATABASE_PASSWORD = os.environ.get('DB_PASSWORD')
```

**使用.env文件**：

```bash
# .env.development
SECRET_KEY=dev-secret-key
DB_PASSWORD=dev-password
JWT_SECRET_KEY=dev-jwt-secret

# .env.production
SECRET_KEY=prod-secret-key-very-long-and-random
DB_PASSWORD=prod-strong-password
JWT_SECRET_KEY=prod-jwt-secret-very-long
```

**加载环境变量**：

```python
from dotenv import load_dotenv
import os

load_dotenv('.env.development')

SECRET_KEY = os.environ.get('SECRET_KEY')
```

### 日志安全

**不要记录敏感信息**：

```python
import logging

logger = logging.getLogger(__name__)

# ❌ 错误做法
logger.info(f'User login: {username}, password: {password}')
logger.debug(f'JWT token: {token}')

# ✅ 正确做法
logger.info(f'User login: {username}')
logger.debug('JWT token generated successfully')
```

**过滤敏感字段**：

```python
class SensitiveDataFilter(logging.Filter):
    def filter(self, record):
        # 过滤敏感字段
        if hasattr(record, 'msg'):
            record.msg = self.redact_sensitive(record.msg)
        return True
    
    def redact_sensitive(self, msg):
        # 替换敏感信息
        patterns = ['password', 'token', 'secret']
        for pattern in patterns:
            msg = re.sub(
                f'{pattern}["\']?\s*[:=]\s*["\']?[^"\'\s]+',
                f'{pattern}=***',
                msg,
                flags=re.IGNORECASE
            )
        return msg
```

## HTTPS和传输安全

### 强制HTTPS

**Django配置**：

```python
# settings/production.py

# 强制HTTPS
SECURE_SSL_REDIRECT = True

# HSTS设置
SECURE_HSTS_SECONDS = 31536000  # 1年
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True

# Cookie安全
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True

# 其他安全头
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_BROWSER_XSS_FILTER = True
X_FRAME_OPTIONS = 'DENY'
```

### Content Security Policy

**配置CSP头**：

```python
# settings.py
CSP_DEFAULT_SRC = ("'self'",)
CSP_SCRIPT_SRC = ("'self'",)
CSP_STYLE_SRC = ("'self'", "'unsafe-inline'")
CSP_IMG_SRC = ("'self'", "data:", "https:")
CSP_FONT_SRC = ("'self'",)
CSP_CONNECT_SRC = ("'self'", "https://api.yourdomain.com")
```

## 文件上传安全

### 验证文件类型

**检查文件扩展名和MIME类型**：

```python
from django.core.exceptions import ValidationError
import magic

ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp']
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB

def validate_image(file):
    """验证上传的图片"""
    # 检查文件大小
    if file.size > MAX_FILE_SIZE:
        raise ValidationError('文件大小不能超过5MB')
    
    # 检查扩展名
    ext = os.path.splitext(file.name)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValidationError(f'不支持的文件类型: {ext}')
    
    # 检查MIME类型
    mime = magic.from_buffer(file.read(1024), mime=True)
    file.seek(0)  # 重置文件指针
    
    if mime not in ALLOWED_IMAGE_TYPES:
        raise ValidationError(f'不支持的文件类型: {mime}')
    
    return file
```

### 安全存储文件

**生成随机文件名**：

```python
import uuid
import os

def upload_to(instance, filename):
    """生成安全的文件路径"""
    ext = os.path.splitext(filename)[1]
    filename = f'{uuid.uuid4()}{ext}'
    return os.path.join('uploads', filename)

class BlogPost(models.Model):
    cover_image = models.ImageField(upload_to=upload_to)
```

## 错误处理和信息泄露

### 安全的错误处理

**不要暴露敏感信息**：

```python
# ❌ 错误做法
try:
    user = User.objects.get(username=username)
except User.DoesNotExist:
    return Response({
        'error': f'User {username} not found in database'
    })

# ✅ 正确做法
try:
    user = User.objects.get(username=username)
except User.DoesNotExist:
    return Response({
        'error': '用户名或密码错误'
    }, status=401)
```

**生产环境配置**：

```python
# settings/production.py
DEBUG = False
ALLOWED_HOSTS = ['yourdomain.com', 'www.yourdomain.com']

# 自定义错误页面
HANDLER404 = 'apps.common.views.custom_404'
HANDLER500 = 'apps.common.views.custom_500'
```

## 依赖安全

### 定期更新依赖

**检查安全漏洞**：

```bash
# Python
pip install safety
safety check

# Node.js
npm audit
npm audit fix
```

**固定依赖版本**：

```
# requirements/base.txt
Django==3.2.23  # 使用具体版本
djangorestframework==3.14.0
PyJWT==2.8.0
```

### 最小化依赖

- 只安装必要的依赖
- 定期审查和清理未使用的依赖
- 使用虚拟环境隔离项目依赖

## 安全检查清单

### 开发阶段

- [ ] 所有密码都经过bcrypt哈希
- [ ] 使用JWT进行认证
- [ ] 实现了权限控制
- [ ] 所有用户输入都经过验证
- [ ] HTML内容使用bleach/DOMPurify清理
- [ ] 使用ORM参数化查询
- [ ] 实现了速率限制
- [ ] 敏感信息使用环境变量
- [ ] 日志不包含敏感信息
- [ ] 文件上传有类型和大小限制

### 部署阶段

- [ ] DEBUG设置为False
- [ ] 配置了ALLOWED_HOSTS
- [ ] 启用了HTTPS
- [ ] 配置了HSTS
- [ ] 设置了安全的Cookie选项
- [ ] 配置了CSP头
- [ ] 更新了所有依赖到最新安全版本
- [ ] 配置了防火墙规则
- [ ] 实施了备份策略
- [ ] 配置了监控和告警

### 定期审查

- [ ] 每月检查依赖安全漏洞
- [ ] 每季度进行安全审计
- [ ] 定期审查访问日志
- [ ] 定期更新安全补丁
- [ ] 定期进行渗透测试

## 安全事件响应

### 发现安全漏洞时

1. **立即评估影响范围**
   - 哪些用户受影响
   - 哪些数据可能泄露

2. **采取紧急措施**
   - 修复漏洞
   - 撤销受影响的令牌
   - 通知受影响的用户

3. **事后分析**
   - 记录事件详情
   - 分析根本原因
   - 更新安全措施

4. **预防措施**
   - 加强代码审查
   - 增加安全测试
   - 更新安全培训

## 安全资源

### 推荐阅读

- OWASP Top 10
- Django Security Documentation
- Vue.js Security Best Practices

### 安全工具

- **Bandit**: Python代码安全扫描
- **Safety**: Python依赖安全检查
- **npm audit**: Node.js依赖安全检查
- **OWASP ZAP**: Web应用安全测试

### 保持更新

- 订阅安全公告
- 关注CVE数据库
- 参与安全社区讨论
