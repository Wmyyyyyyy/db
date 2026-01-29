# 安全模块使用指南

## 📁 文件结构

```
backend/apps/common/
├── security_middleware.py    # 安全中间件
├── permissions.py            # 权限控制类
└── README_SECURITY.md       # 本文档
```

---

## 🛡️ 安全中间件

### RateLimitMiddleware - 速率限制

**功能：** 防止暴力遍历和DDoS攻击

**使用方法：**
```python
# 在 settings.py 中启用
MIDDLEWARE = [
    # ...
    'apps.common.security_middleware.RateLimitMiddleware',
]
```

**配置参数：**
```python
# 在 security_middleware.py 中修改

class RateLimitMiddleware:
    # 时间窗口（秒）
    TIME_WINDOW = 60
    
    # 最大请求次数
    MAX_REQUESTS = 30
    
    # 需要限制的路径模式
    RATE_LIMIT_PATTERNS = [
        '/api/v1/blogs/',
        '/api/v1/questions/',
        '/api/v1/qa/',
        '/api/v1/dynamics/',
    ]
```

**工作原理：**
1. 记录每个IP的访问时间
2. 清理过期记录（超过时间窗口）
3. 检查是否超过限制
4. 超限返回429错误

**示例：**
```python
# 正常访问
GET /api/v1/blogs/1/  → 200 OK

# 1分钟内第31次访问
GET /api/v1/blogs/2/  → 429 Too Many Requests
{
    "code": 429,
    "message": "请求过于频繁，请稍后再试",
    "data": null
}
```

---

### SuspiciousAccessMiddleware - 可疑访问检测

**功能：** 检测顺序遍历行为

**使用方法：**
```python
# 在 settings.py 中启用
MIDDLEWARE = [
    # ...
    'apps.common.security_middleware.SuspiciousAccessMiddleware',
]
```

**检测逻辑：**
```python
# 检测连续访问
访问序列: /blog/1, /blog/2, /blog/3, /blog/4, /blog/5, /blog/6
结果: 检测到可疑访问

# 正常访问
访问序列: /blog/1, /blog/5, /blog/3, /blog/8
结果: 正常
```

**响应措施：**
1. 记录到安全日志
2. 增加2秒响应延迟
3. 不影响正常功能

**日志示例：**
```
WARNING 2026-01-29 security Suspicious sequential access detected: IP=192.168.1.100, Path=/api/v1/blogs/6/
```

---

## 🔐 权限控制类

### IsOwnerOrReadOnly

**用途：** 只有所有者可以编辑，其他人只读

**使用示例：**
```python
from apps.common.permissions import IsOwnerOrReadOnly

class BlogDetailView(APIView):
    permission_classes = [IsAuthenticated, IsOwnerOrReadOnly]
    
    def put(self, request, blog_id):
        # 只有博客作者可以更新
        pass
```

**权限检查：**
- GET/HEAD/OPTIONS: 允许所有人
- POST/PUT/PATCH/DELETE: 只允许所有者

---

### IsPublishedOrOwner

**用途：** 只有已发布的内容可以被访客查看

**使用示例：**
```python
from apps.common.permissions import IsPublishedOrOwner

class BlogDetailView(APIView):
    permission_classes = [IsPublishedOrOwner]
    
    def get(self, request, blog_id):
        # 已发布的博客：所有人可见
        # 草稿博客：只有作者可见
        pass
```

**权限检查：**
- status='published': 允许所有人
- status='draft': 只允许作者
- status='deleted': 拒绝所有人

---

### IsAdminUser

**用途：** 只有管理员可以访问

**使用示例：**
```python
from apps.common.permissions import IsAdminUser

class AdminStatisticsView(APIView):
    permission_classes = [IsAdminUser]
    
    def get(self, request):
        # 只有管理员可以查看统计数据
        pass
```

**权限检查：**
- user.role == 'admin': 允许
- 其他: 拒绝

---

### CanAccessPrivateContent

**用途：** 检查是否可以访问私密内容

**使用示例：**
```python
from apps.common.permissions import CanAccessPrivateContent

class DynamicDetailView(APIView):
    permission_classes = [CanAccessPrivateContent]
    
    def get(self, request, dynamic_id):
        # 公开动态：所有人可见
        # 私密动态：只有作者可见
        # 好友动态：作者和好友可见
        pass
```

**权限检查：**
- visibility='public': 允许所有人
- visibility='private': 只允许作者
- visibility='friends': 允许作者和好友

---

## 🔧 在视图中使用

### 基础用法

```python
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from apps.common.permissions import IsOwnerOrReadOnly, IsPublishedOrOwner

class BlogDetailView(APIView):
    """博客详情视图"""
    
    def get_permissions(self):
        """根据请求方法设置权限"""
        if self.request.method in ['PUT', 'DELETE']:
            return [IsAuthenticated(), IsOwnerOrReadOnly()]
        return [IsPublishedOrOwner()]
    
    def get(self, request, blog_id):
        """获取博客详情"""
        # 第一层：验证ID格式
        try:
            blog_id = int(blog_id)
        except (ValueError, TypeError):
            return Response({'code': 400, 'message': '无效的ID'})
        
        # 第二层：检查资源是否存在
        blog = get_object_or_404(BlogPost, id=blog_id)
        
        # 第三层：权限检查（自动执行）
        self.check_object_permissions(request, blog)
        
        # 返回数据
        serializer = BlogDetailSerializer(blog)
        return Response({'code': 200, 'data': serializer.data})
```

### 组合使用

```python
from rest_framework.permissions import IsAuthenticated, AllowAny
from apps.common.permissions import IsOwnerOrReadOnly, IsAdminUser

class BlogListView(APIView):
    """博客列表视图"""
    
    def get_permissions(self):
        """不同操作需要不同权限"""
        if self.request.method == 'POST':
            # 创建博客需要登录
            return [IsAuthenticated()]
        elif self.request.method == 'DELETE':
            # 批量删除需要管理员权限
            return [IsAdminUser()]
        else:
            # 查看列表不需要权限
            return [AllowAny()]
```

### 自定义权限检查

```python
class BlogDetailView(APIView):
    def get(self, request, blog_id):
        blog = get_object_or_404(BlogPost, id=blog_id)
        
        # 自定义权限检查
        if blog.status != 'published':
            if not (request.user.is_authenticated and blog.author == request.user):
                return Response({
                    'code': 404,
                    'message': '资源不存在'
                }, status=404)
        
        # 检查可见性
        if hasattr(blog, 'visibility') and blog.visibility == 'private':
            if not (request.user.is_authenticated and blog.author == request.user):
                return Response({
                    'code': 403,
                    'message': '无权访问'
                }, status=403)
        
        # 返回数据
        serializer = BlogDetailSerializer(blog)
        return Response({'code': 200, 'data': serializer.data})
```

---

## 📝 最佳实践

### 1. 多层防护

```python
def get(self, request, blog_id):
    # 第1层：验证输入
    try:
        blog_id = int(blog_id)
    except (ValueError, TypeError):
        return Response({'code': 400, 'message': '无效的ID'})
    
    # 第2层：检查存在
    blog = get_object_or_404(BlogPost, id=blog_id)
    
    # 第3层：权限检查
    self.check_object_permissions(request, blog)
    
    # 第4层：状态检查
    if blog.status == 'deleted':
        return Response({'code': 404, 'message': '资源不存在'})
    
    # 返回数据
    return Response({'code': 200, 'data': serialize(blog)})
```

### 2. 使用ORM避免SQL注入

```python
# ✅ 正确：使用ORM
blog = BlogPost.objects.get(id=blog_id)

# ✅ 正确：使用参数化查询
cursor.execute("SELECT * FROM blogs WHERE id = %s", [blog_id])

# ❌ 错误：字符串拼接
query = f"SELECT * FROM blogs WHERE id = {blog_id}"
cursor.execute(query)
```

### 3. 统一错误响应

```python
# 不存在：返回404
if not blog:
    return Response({'code': 404, 'message': '资源不存在'}, status=404)

# 无权限：返回403
if not has_permission:
    return Response({'code': 403, 'message': '无权访问'}, status=403)

# 参数错误：返回400
if invalid_input:
    return Response({'code': 400, 'message': '参数错误'}, status=400)
```

### 4. 记录安全事件

```python
import logging

security_logger = logging.getLogger('security')

def get(self, request, blog_id):
    # 检测可疑访问
    if is_suspicious(request):
        security_logger.warning(
            f'Suspicious access: IP={get_client_ip(request)}, '
            f'Path={request.path}, User={request.user}'
        )
    
    # 正常处理
    pass
```

---

## 🧪 测试

### 单元测试

```python
# backend/apps/blogs/tests.py

from django.test import TestCase
from rest_framework.test import APIClient
from apps.users.models import User
from apps.blogs.models import BlogPost

class BlogSecurityTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create(username='testuser')
        self.blog = BlogPost.objects.create(
            title='Test Blog',
            author=self.user,
            status='published'
        )
    
    def test_access_published_blog(self):
        """测试访问已发布的博客"""
        response = self.client.get(f'/api/v1/blogs/{self.blog.id}/')
        self.assertEqual(response.status_code, 200)
    
    def test_access_draft_blog_without_auth(self):
        """测试未登录访问草稿博客"""
        self.blog.status = 'draft'
        self.blog.save()
        
        response = self.client.get(f'/api/v1/blogs/{self.blog.id}/')
        self.assertEqual(response.status_code, 404)
    
    def test_rate_limit(self):
        """测试速率限制"""
        for i in range(35):
            response = self.client.get(f'/api/v1/blogs/{self.blog.id}/')
            if i < 30:
                self.assertEqual(response.status_code, 200)
            else:
                self.assertEqual(response.status_code, 429)
```

---

## 📊 监控

### 查看安全日志

```bash
# 实时查看
tail -f backend/logs/security.log

# 查看最近的可疑访问
grep "Suspicious" backend/logs/security.log | tail -n 20

# 统计被限制的IP
grep "429" backend/logs/security.log | awk '{print $5}' | sort | uniq -c | sort -rn
```

### Redis监控

```bash
# 查看速率限制键
redis-cli keys "rate_limit:*"

# 查看访问记录键
redis-cli keys "access_ids:*"

# 查看某个IP的访问记录
redis-cli get "rate_limit:192.168.1.100:/api/v1/blogs/1/"
```

---

## 🔍 故障排查

### 问题1: 速率限制不生效

**检查步骤：**
```bash
# 1. 检查Redis
redis-cli ping

# 2. 检查中间件配置
grep "RateLimitMiddleware" backend/config/settings/base.py

# 3. 查看日志
tail -f backend/logs/django.log
```

### 问题2: 权限检查失败

**检查步骤：**
```python
# 1. 确认权限类已导入
from apps.common.permissions import IsOwnerOrReadOnly

# 2. 确认权限类已设置
permission_classes = [IsOwnerOrReadOnly]

# 3. 确认对象有author属性
print(hasattr(blog, 'author'))
```

### 问题3: 日志未记录

**检查步骤：**
```bash
# 1. 检查日志目录
ls -la backend/logs/

# 2. 检查日志配置
grep "security" backend/config/settings/base.py

# 3. 检查日志权限
chmod 755 backend/logs/
```

---

## 📚 相关文档

- [URL安全防护指南](../../../.kiro/steering/url-security-guide.md)
- [完整实施报告](../../../URL_SECURITY_IMPLEMENTATION.md)
- [快速参考](../../../SECURITY_QUICK_REFERENCE.md)

---

## 💡 提示

1. **开发环境** 可以临时禁用中间件以便调试
2. **生产环境** 必须启用所有安全措施
3. **定期检查** 安全日志，及时发现异常
4. **及时更新** 安全参数，适应业务变化

---

**需要帮助？** 查看 [URL_SECURITY_IMPLEMENTATION.md](../../../URL_SECURITY_IMPLEMENTATION.md) 获取详细说明
