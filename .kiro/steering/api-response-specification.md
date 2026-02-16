# API响应数据规范与实施指南

## 概述

本文档定义了后端API与前端交互的统一数据响应格式规范，确保前后端数据结构一致，减少集成问题。同时提供完整的实施指南，支持Web客户端、管理后台和微信小程序三端统一。

## 核心原则

1. **统一性**: 所有API接口使用相同的响应结构
2. **可预测性**: 响应格式固定，前端可以安全地访问数据
3. **向后兼容**: 新增字段不影响现有功能
4. **清晰性**: 错误信息明确，便于调试
5. **多端支持**: 一套API支持Web、管理后台、微信小程序

---

## 基础响应格式

### 成功响应

```json
{
  "code": 200,
  "message": "success",
  "data": {
    // 实际数据内容
  }
}
```

### 错误响应

```json
{
  "code": 400,
  "message": "错误描述信息",
  "data": null,
  "errors": {
    "field_name": ["错误详情1", "错误详情2"]
  }
}
```

---

## 响应类型规范

### 1. 单个对象响应

**场景**: 获取单个资源详情、创建资源、更新资源

**格式**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 1,
    "title": "标题",
    "content": "内容",
    // ... 其他字段
  }
}
```

**示例接口**:
- `GET /api/v1/blogs/{id}/` - 获取博客详情
- `POST /api/v1/blogs/` - 创建博客
- `PUT /api/v1/blogs/{id}/` - 更新博客

**后端实现**:
```python
from rest_framework.response import Response

def get_blog_detail(request, blog_id):
    blog = get_object_or_404(BlogPost, id=blog_id)
    serializer = BlogDetailSerializer(blog)
    return Response({
        'code': 200,
        'message': 'success',
        'data': serializer.data
    })
```

**前端访问**:
```javascript
const response = await blogApi.getBlogDetail(blogId)
if (isSuccess(response)) {
  const blog = getData(response)  // 直接获取博客对象
  console.log(blog.title)
}
```

---

### 2. 列表响应（不分页）

**场景**: 获取少量数据列表、下拉选项、标签列表

**格式**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      { "id": 1, "name": "项目1" },
      { "id": 2, "name": "项目2" }
    ],
    "total": 2
  }
}
```

**示例接口**:
- `GET /api/v1/tags/` - 获取标签列表
- `GET /api/v1/hot-tags/` - 获取热门标签

**后端实现**:
```python
def get_tags(request):
    tags = Tag.objects.all()[:50]
    serializer = TagSerializer(tags, many=True)
    return Response({
        'code': 200,
        'message': 'success',
        'data': {
            'items': serializer.data,
            'total': tags.count()
        }
    })
```

**前端访问**:
```javascript
const response = await commonApi.getTags()
if (isSuccess(response)) {
  const data = getData(response)
  const tags = data.items  // 标签数组
  const total = data.total  // 总数
}
```

---

### 3. 分页列表响应

**场景**: 获取大量数据列表，需要分页

**格式**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      { "id": 1, "title": "项目1" },
      { "id": 2, "title": "项目2" }
    ],
    "total": 100,
    "page": 1,
    "page_size": 20,
    "total_pages": 5
  }
}
```

**必需字段**:
- `items`: 当前页的数据数组
- `total`: 总记录数
- `page`: 当前页码（从1开始）
- `page_size`: 每页数量
- `total_pages`: 总页数

**示例接口**:
- `GET /api/v1/blogs/` - 获取博客列表
- `GET /api/v1/questions/` - 获取问题列表
- `GET /api/v1/users/` - 获取用户列表

**后端实现**:
```python
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response

class StandardPagination(PageNumberPagination):
    """标准分页器"""
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100
    
    def get_paginated_response(self, data):
        return Response({
            'code': 200,
            'message': 'success',
            'data': {
                'items': data,
                'total': self.page.paginator.count,
                'page': self.page.number,
                'page_size': self.get_page_size(self.request),
                'total_pages': self.page.paginator.num_pages
            }
        })

def get_blog_list(request):
    queryset = BlogPost.objects.filter(status='published')
    paginator = StandardPagination()
    page = paginator.paginate_queryset(queryset, request)
    serializer = BlogListSerializer(page, many=True)
    return paginator.get_paginated_response(serializer.data)
```

**前端访问**:
```javascript
const response = await blogApi.getBlogList({ page: 1, page_size: 20 })
if (isSuccess(response)) {
  const data = getData(response)
  const blogs = data.items  // 博客数组
  const total = data.total  // 总数
  const currentPage = data.page  // 当前页
  const pageSize = data.page_size  // 每页数量
  const totalPages = data.total_pages  // 总页数
}
```

---

### 4. 搜索响应

**场景**: 全局搜索、多类型搜索

#### 4.1 单类型搜索（带分页）

**格式**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      { "id": 1, "title": "搜索结果1" },
      { "id": 2, "title": "搜索结果2" }
    ],
    "total": 50,
    "page": 1,
    "page_size": 20,
    "total_pages": 3
  }
}
```

**示例**: `GET /api/v1/search/?q=关键词&type=blog`

#### 4.2 多类型搜索（不分页）

**格式**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "blogs": [
      { "id": 1, "title": "博客1" }
    ],
    "questions": [
      { "id": 1, "title": "问题1" }
    ],
    "users": [
      { "id": 1, "username": "用户1" }
    ],
    "total": {
      "blogs": 10,
      "questions": 5,
      "users": 3
    }
  }
}
```

**示例**: `GET /api/v1/search/?q=关键词`

**后端实现**:
```python
@api_view(['GET'])
def search_global(request):
    query = request.GET.get('q', '').strip()
    search_type = request.GET.get('type', 'all')
    
    if not query:
        return Response({
            'code': 400,
            'message': '请提供搜索关键词',
            'data': None
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # 单类型搜索（带分页）
    if search_type != 'all':
        results = search_by_type(query, search_type)
        paginator = StandardPagination()
        page = paginator.paginate_queryset(results, request)
        serializer = get_serializer_for_type(search_type)
        serialized_data = serializer(page, many=True).data
        return paginator.get_paginated_response(serialized_data)
    
    # 多类型搜索（不分页，返回前几条）
    blog_results = search_blogs(query)[:5]
    question_results = search_questions(query)[:5]
    user_results = search_users(query)[:5]
    
    return Response({
        'code': 200,
        'message': 'success',
        'data': {
            'blogs': BlogSearchSerializer(blog_results, many=True).data,
            'questions': QuestionSearchSerializer(question_results, many=True).data,
            'users': UserSearchSerializer(user_results, many=True).data,
            'total': {
                'blogs': search_blogs(query).count(),
                'questions': search_questions(query).count(),
                'users': search_users(query).count()
            }
        }
    })
```

**前端访问**:
```javascript
// 单类型搜索
const response = await commonApi.search({ q: '关键词', type: 'blog' })
if (isSuccess(response)) {
  const data = getData(response)
  const blogs = data.items
  const total = data.total
}

// 多类型搜索
const response = await commonApi.search({ q: '关键词' })
if (isSuccess(response)) {
  const data = getData(response)
  const blogs = data.blogs
  const questions = data.questions
  const users = data.users
  const totalCounts = data.total
}
```

---

### 5. 统计数据响应

**场景**: 仪表板统计、概览数据

**格式**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "total_users": 1000,
    "total_blogs": 5000,
    "total_questions": 2000,
    "total_columns": 100
  }
}
```

**示例接口**:
- `GET /api/v1/statistics/overview/` - 网站统计概览
- `GET /api/v1/admin/statistics/dashboard/` - 管理后台统计

**后端实现**:
```python
def get_statistics_overview(request):
    return Response({
        'code': 200,
        'message': 'success',
        'data': {
            'total_users': User.objects.filter(status='active').count(),
            'total_blogs': BlogPost.objects.filter(status='published').count(),
            'total_questions': Question.objects.filter(status='active').count(),
            'total_columns': Column.objects.filter(status='active').count()
        }
    })
```

---

### 6. 操作成功响应

**场景**: 删除、点赞、收藏等操作

**格式**:
```json
{
  "code": 200,
  "message": "操作成功",
  "data": {
    "success": true,
    "affected_id": 123
  }
}
```

**示例接口**:
- `DELETE /api/v1/blogs/{id}/` - 删除博客
- `POST /api/v1/blogs/{id}/like/` - 点赞博客
- `POST /api/v1/blogs/{id}/collect/` - 收藏博客

**后端实现**:
```python
def delete_blog(request, blog_id):
    blog = get_object_or_404(BlogPost, id=blog_id, author=request.user)
    blog.delete()
    return Response({
        'code': 200,
        'message': '删除成功',
        'data': {
            'success': True,
            'affected_id': blog_id
        }
    })
```

---

### 7. 布尔查询响应

**场景**: 检查状态、验证条件

**格式**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "result": true,
    "details": {
      "is_following": true,
      "is_collected": false
    }
  }
}
```

**示例接口**:
- `GET /api/v1/users/{id}/is-following/` - 检查是否关注
- `GET /api/v1/blogs/{id}/interaction-status/` - 获取交互状态

---

## HTTP状态码规范

### 成功状态码

| 状态码 | 说明 | 使用场景 |
|--------|------|----------|
| 200 | OK | 成功获取资源、更新资源、删除资源 |
| 201 | Created | 成功创建资源 |
| 204 | No Content | 成功但无返回内容（不推荐使用） |

### 客户端错误状态码

| 状态码 | 说明 | 使用场景 |
|--------|------|----------|
| 400 | Bad Request | 请求参数错误、验证失败 |
| 401 | Unauthorized | 未认证、令牌无效 |
| 403 | Forbidden | 无权限访问 |
| 404 | Not Found | 资源不存在 |
| 409 | Conflict | 资源冲突（如用户名已存在） |
| 422 | Unprocessable Entity | 语义错误（如业务逻辑验证失败） |
| 429 | Too Many Requests | 请求过于频繁 |

### 服务器错误状态码

| 状态码 | 说明 | 使用场景 |
|--------|------|----------|
| 500 | Internal Server Error | 服务器内部错误 |
| 503 | Service Unavailable | 服务暂时不可用 |

---

## 错误响应规范

### 基础错误响应

```json
{
  "code": 400,
  "message": "请求参数错误",
  "data": null
}
```

### 字段验证错误

```json
{
  "code": 400,
  "message": "数据验证失败",
  "data": null,
  "errors": {
    "username": ["用户名已存在"],
    "email": ["邮箱格式不正确"],
    "password": ["密码长度至少6个字符"]
  }
}
```

### 业务逻辑错误

```json
{
  "code": 422,
  "message": "无法执行操作",
  "data": null,
  "errors": {
    "detail": "您已经点赞过这篇文章"
  }
}
```

### 认证错误

```json
{
  "code": 401,
  "message": "认证失败",
  "data": null,
  "errors": {
    "detail": "令牌已过期，请重新登录"
  }
}
```

### 权限错误

```json
{
  "code": 403,
  "message": "权限不足",
  "data": null,
  "errors": {
    "detail": "您没有权限执行此操作"
  }
}
```

---

## 后端实现指南

### 1. 创建统一响应工具类

```python
# backend/apps/common/response_utils.py

from rest_framework.response import Response
from rest_framework import status

class APIResponse:
    """统一API响应工具类"""
    
    @staticmethod
    def success(data=None, message='success', code=200, http_status=status.HTTP_200_OK):
        """成功响应"""
        return Response({
            'code': code,
            'message': message,
            'data': data
        }, status=http_status)
    
    @staticmethod
    def created(data=None, message='创建成功'):
        """创建成功响应"""
        return Response({
            'code': 201,
            'message': message,
            'data': data
        }, status=status.HTTP_201_CREATED)
    
    @staticmethod
    def error(message='操作失败', code=400, errors=None, http_status=status.HTTP_400_BAD_REQUEST):
        """错误响应"""
        response_data = {
            'code': code,
            'message': message,
            'data': None
        }
        if errors:
            response_data['errors'] = errors
        return Response(response_data, status=http_status)
    
    @staticmethod
    def not_found(message='资源不存在'):
        """404响应"""
        return Response({
            'code': 404,
            'message': message,
            'data': None
        }, status=status.HTTP_404_NOT_FOUND)
    
    @staticmethod
    def unauthorized(message='未认证'):
        """401响应"""
        return Response({
            'code': 401,
            'message': message,
            'data': None
        }, status=status.HTTP_401_UNAUTHORIZED)
    
    @staticmethod
    def forbidden(message='权限不足'):
        """403响应"""
        return Response({
            'code': 403,
            'message': message,
            'data': None
        }, status=status.HTTP_403_FORBIDDEN)
```

### 2. 创建标准分页器

```python
# backend/apps/common/pagination.py

from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response

class StandardPagination(PageNumberPagination):
    """标准分页器"""
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100
    
    def get_paginated_response(self, data):
        return Response({
            'code': 200,
            'message': 'success',
            'data': {
                'items': data,
                'total': self.page.paginator.count,
                'page': self.page.number,
                'page_size': self.get_page_size(self.request),
                'total_pages': self.page.paginator.num_pages
            }
        })
```

### 3. 使用示例

```python
from apps.common.response_utils import APIResponse
from apps.common.pagination import StandardPagination

# 单个对象响应
def get_blog_detail(request, blog_id):
    try:
        blog = BlogPost.objects.get(id=blog_id)
        serializer = BlogDetailSerializer(blog)
        return APIResponse.success(data=serializer.data)
    except BlogPost.DoesNotExist:
        return APIResponse.not_found(message='博客不存在')

# 分页列表响应
def get_blog_list(request):
    queryset = BlogPost.objects.filter(status='published')
    paginator = StandardPagination()
    page = paginator.paginate_queryset(queryset, request)
    serializer = BlogListSerializer(page, many=True)
    return paginator.get_paginated_response(serializer.data)

# 创建响应
def create_blog(request):
    serializer = BlogCreateSerializer(data=request.data)
    if serializer.is_valid():
        blog = serializer.save(author=request.user)
        return APIResponse.created(
            data=BlogDetailSerializer(blog).data,
            message='博客创建成功'
        )
    return APIResponse.error(
        message='数据验证失败',
        errors=serializer.errors
    )

# 删除响应
def delete_blog(request, blog_id):
    try:
        blog = BlogPost.objects.get(id=blog_id, author=request.user)
        blog.delete()
        return APIResponse.success(
            data={'success': True, 'affected_id': blog_id},
            message='删除成功'
        )
    except BlogPost.DoesNotExist:
        return APIResponse.not_found(message='博客不存在')
```

---

## 前端实现指南

### 1. 响应工具函数（已实现）

```javascript
// web-client/src/utils/response.js

/**
 * 检查响应是否成功
 */
export function isSuccess(response) {
  return response && response.code >= 200 && response.code < 300
}

/**
 * 获取响应数据
 */
export function getData(response) {
  return response?.data || null
}

/**
 * 获取错误信息
 */
export function getErrorMessage(response) {
  return response?.message || '操作失败'
}

/**
 * 获取字段错误
 */
export function getFieldErrors(response) {
  return response?.errors || {}
}
```

### 2. 使用示例

```javascript
import { isSuccess, getData, getErrorMessage } from '@/utils/response'

// 获取单个对象
async function loadBlogDetail(blogId) {
  try {
    const response = await blogApi.getBlogDetail(blogId)
    if (isSuccess(response)) {
      const blog = getData(response)
      console.log(blog.title)
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    ElMessage.error('请求失败')
  }
}

// 获取分页列表
async function loadBlogList(page = 1) {
  try {
    const response = await blogApi.getBlogList({ page, page_size: 20 })
    if (isSuccess(response)) {
      const data = getData(response)
      blogs.value = data.items
      total.value = data.total
      currentPage.value = data.page
    }
  } catch (error) {
    ElMessage.error('加载失败')
  }
}

// 搜索（单类型）
async function searchBlogs(keyword) {
  try {
    const response = await commonApi.search({ q: keyword, type: 'blog' })
    if (isSuccess(response)) {
      const data = getData(response)
      results.value = data.items
      total.value = data.total
    }
  } catch (error) {
    ElMessage.error('搜索失败')
  }
}

// 搜索（多类型）
async function searchAll(keyword) {
  try {
    const response = await commonApi.search({ q: keyword })
    if (isSuccess(response)) {
      const data = getData(response)
      blogs.value = data.blogs
      questions.value = data.questions
      users.value = data.users
    }
  } catch (error) {
    ElMessage.error('搜索失败')
  }
}
```

---

## 迁移指南

### 现有API迁移步骤

1. **识别不符合规范的接口**
   - 检查响应格式是否统一
   - 检查分页格式是否一致
   - 检查错误处理是否规范

2. **更新后端代码**
   - 使用 `APIResponse` 工具类
   - 使用 `StandardPagination` 分页器
   - 统一错误处理

3. **更新前端代码**
   - 使用 `isSuccess()` 检查响应
   - 使用 `getData()` 获取数据
   - 处理新的数据结构

4. **测试验证**
   - 单元测试
   - 集成测试
   - 前端功能测试

### 优先级

**高优先级**（立即修复）:
- 搜索API
- 分页列表API
- 认证相关API

**中优先级**（逐步迁移）:
- 详情页API
- 创建/更新API

**低优先级**（新功能遵守）:
- 统计API
- 辅助功能API

---

## 测试规范

### 后端测试

```python
def test_blog_list_response_format(self):
    """测试博客列表响应格式"""
    response = self.client.get('/api/v1/blogs/')
    
    # 检查响应结构
    assert response.status_code == 200
    assert 'code' in response.data
    assert 'message' in response.data
    assert 'data' in response.data
    
    # 检查分页数据结构
    data = response.data['data']
    assert 'items' in data
    assert 'total' in data
    assert 'page' in data
    assert 'page_size' in data
    assert 'total_pages' in data
    
    # 检查items是数组
    assert isinstance(data['items'], list)
```

### 前端测试

```javascript
describe('API Response Format', () => {
  it('should handle paginated list response', async () => {
    const response = await blogApi.getBlogList({ page: 1 })
    
    expect(isSuccess(response)).toBe(true)
    
    const data = getData(response)
    expect(data).toHaveProperty('items')
    expect(data).toHaveProperty('total')
    expect(data).toHaveProperty('page')
    expect(data).toHaveProperty('page_size')
    expect(data).toHaveProperty('total_pages')
    
    expect(Array.isArray(data.items)).toBe(true)
  })
})
```

---

## 常见问题

### Q1: 为什么要在Response中包含code字段？

HTTP状态码已经表示了请求状态，但业务层面可能需要更细粒度的状态码。`code`字段用于业务状态码，与HTTP状态码分离。

### Q2: data为null还是空对象？

- 成功但无数据时：`data: null` 或 `data: {}`
- 错误时：`data: null`
- 建议：统一使用 `null` 表示无数据

### Q3: 分页从0开始还是1开始？

统一从1开始，符合用户习惯。

### Q4: 如何处理嵌套分页？

避免嵌套分页，如果需要，应该拆分为多个API接口。

### Q5: 搜索结果如何分页？

- 单类型搜索：使用标准分页格式
- 多类型搜索：不分页，返回每种类型的前N条

---

## 三端统一架构

### 架构设计

```
┌─────────────────────────────────────────────────────────┐
│                    Django Backend                        │
│  ┌──────────────────────────────────────────────────┐  │
│  │  apps/common/response_utils.py                   │  │
│  │  - APIResponse.success()                         │  │
│  │  - APIResponse.error()                           │  │
│  │  - APIResponse.created()                         │  │
│  └──────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────┐  │
│  │  apps/common/pagination.py                       │  │
│  │  - StandardPagination                            │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
                            │
                            │ HTTP/JSON
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
        ▼                   ▼                   ▼
┌───────────────┐  ┌───────────────┐  ┌───────────────┐
│  Web Client   │  │ Admin Client  │  │ Mini Program  │
│   (Vue 3)     │  │   (Vue 3)     │  │  (微信小程序)  │
├───────────────┤  ├───────────────┤  ├───────────────┤
│ response.js   │  │ response.js   │  │ response.js   │
│ - isSuccess() │  │ - isSuccess() │  │ - isSuccess() │
│ - getData()   │  │ - getData()   │  │ - getData()   │
└───────────────┘  └───────────────┘  └───────────────┘
```

---

## 微信小程序实施指南

### 1. 项目结构

```
mini-program/
├── pages/              # 页面
│   ├── index/         # 首页
│   ├── blog/          # 博客
│   │   ├── list/      # 博客列表
│   │   └── detail/    # 博客详情
│   ├── question/      # 问答
│   │   ├── list/      # 问题列表
│   │   └── detail/    # 问题详情
│   └── user/          # 用户
│       ├── profile/   # 个人主页
│       └── settings/  # 设置
├── components/         # 组件
│   ├── blog-card/     # 博客卡片
│   ├── user-info/     # 用户信息
│   └── comment-item/  # 评论项
├── utils/             # 工具函数
│   ├── request.js     # 请求封装
│   ├── response.js    # 响应处理
│   └── auth.js        # 认证工具
├── api/               # API接口
│   ├── blog.js        # 博客API
│   ├── question.js    # 问答API
│   ├── user.js        # 用户API
│   └── common.js      # 公共API
├── app.js             # 应用入口
├── app.json           # 应用配置
└── app.wxss           # 全局样式
```

### 2. 请求封装

```javascript
// mini-program/utils/request.js

const BASE_URL = 'https://api.yourdomain.com/api/v1'

/**
 * 统一请求封装
 */
function request(options) {
  return new Promise((resolve, reject) => {
    // 获取token
    const token = wx.getStorageSync('token')
    
    wx.request({
      url: BASE_URL + options.url,
      method: options.method || 'GET',
      data: options.data || {},
      header: {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : ''
      },
      success: (res) => {
        // 统一处理响应
        if (res.statusCode === 200) {
          resolve(res.data)
        } else if (res.statusCode === 401) {
          // 未认证，跳转登录
          wx.navigateTo({
            url: '/pages/login/login'
          })
          reject(res.data)
        } else {
          reject(res.data)
        }
      },
      fail: (err) => {
        wx.showToast({
          title: '网络请求失败',
          icon: 'none'
        })
        reject(err)
      }
    })
  })
}

module.exports = {
  request
}
```

### 3. 响应处理工具

```javascript
// mini-program/utils/response.js

/**
 * 检查响应是否成功
 */
function isSuccess(response) {
  return response && response.code >= 200 && response.code < 300
}

/**
 * 获取响应数据
 */
function getData(response) {
  return response && response.data ? response.data : null
}

/**
 * 获取错误信息
 */
function getErrorMessage(response) {
  return response && response.message ? response.message : '操作失败'
}

/**
 * 获取字段错误
 */
function getFieldErrors(response) {
  return response && response.errors ? response.errors : {}
}

module.exports = {
  isSuccess,
  getData,
  getErrorMessage,
  getFieldErrors
}
```

### 4. API接口封装

```javascript
// mini-program/api/blog.js

const { request } = require('../utils/request')

/**
 * 获取博客列表
 */
function getBlogList(params) {
  return request({
    url: '/blogs/',
    method: 'GET',
    data: params
  })
}

/**
 * 获取博客详情
 */
function getBlogDetail(blogId) {
  return request({
    url: `/blogs/${blogId}/`,
    method: 'GET'
  })
}

/**
 * 创建博客
 */
function createBlog(data) {
  return request({
    url: '/blogs/',
    method: 'POST',
    data: data
  })
}

/**
 * 点赞博客
 */
function likeBlog(blogId) {
  return request({
    url: `/blogs/${blogId}/like/`,
    method: 'POST'
  })
}

/**
 * 收藏博客
 */
function collectBlog(blogId) {
  return request({
    url: `/blogs/${blogId}/collect/`,
    method: 'POST'
  })
}

module.exports = {
  getBlogList,
  getBlogDetail,
  createBlog,
  likeBlog,
  collectBlog
}
```

### 5. 页面使用示例

```javascript
// mini-program/pages/blog/list/list.js

const { getBlogList } = require('../../../api/blog')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')

Page({
  data: {
    blogs: [],
    page: 1,
    pageSize: 20,
    total: 0,
    loading: false,
    hasMore: true
  },

  onLoad() {
    this.loadBlogs()
  },

  async loadBlogs() {
    if (this.data.loading || !this.data.hasMore) return
    
    this.setData({ loading: true })

    try {
      const response = await getBlogList({
        page: this.data.page,
        page_size: this.data.pageSize
      })

      if (isSuccess(response)) {
        const data = getData(response)
        const newBlogs = this.data.page === 1 ? data.items : [...this.data.blogs, ...data.items]
        
        this.setData({
          blogs: newBlogs,
          total: data.total,
          hasMore: newBlogs.length < data.total
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  onReachBottom() {
    // 加载更多
    if (this.data.hasMore) {
      this.setData({
        page: this.data.page + 1
      })
      this.loadBlogs()
    }
  },

  onPullDownRefresh() {
    // 下拉刷新
    this.setData({
      page: 1,
      blogs: [],
      hasMore: true
    })
    this.loadBlogs().then(() => {
      wx.stopPullDownRefresh()
    })
  }
})
```

### 6. 认证处理

```javascript
// mini-program/utils/auth.js

const { request } = require('./request')

/**
 * 登录
 */
async function login(username, password) {
  const response = await request({
    url: '/auth/login/',
    method: 'POST',
    data: { username, password }
  })
  
  if (response && response.code === 200 && response.data) {
    // 保存token
    wx.setStorageSync('token', response.data.token)
    wx.setStorageSync('user', response.data.user)
  }
  
  return response
}

/**
 * 退出登录
 */
function logout() {
  wx.removeStorageSync('token')
  wx.removeStorageSync('user')
  wx.reLaunch({
    url: '/pages/index/index'
  })
}

/**
 * 检查是否登录
 */
function isLoggedIn() {
  return !!wx.getStorageSync('token')
}

/**
 * 获取当前用户
 */
function getCurrentUser() {
  return wx.getStorageSync('user')
}

module.exports = {
  login,
  logout,
  isLoggedIn,
  getCurrentUser
}
```

---

## 常见问题解答

### Q1: 为什么要统一响应格式？

**答**: 
1. 前端可以使用统一的工具函数处理响应
2. 减少前端代码重复
3. 便于维护和扩展
4. 支持多端（Web、管理后台、小程序）

### Q2: 如何处理不同HTTP状态码？

**答**: 
- 业务状态码使用 `code` 字段（200, 400, 404等）
- HTTP状态码用于传输层（200 OK, 400 Bad Request等）
- 前端主要关注 `code` 字段

### Q3: 微信小程序如何处理认证？

**答**:
```javascript
// 1. 登录获取token
const response = await login(username, password)
if (isSuccess(response)) {
  const data = getData(response)
  wx.setStorageSync('token', data.token)
}

// 2. 请求时自动带上token（在request.js中已实现）
const token = wx.getStorageSync('token')
wx.request({
  header: {
    'Authorization': `Bearer ${token}`
  }
})
```

### Q4: 如何处理分页？

**答**:
```javascript
// 统一的分页数据结构
const data = getData(response)
const items = data.items        // 当前页数据
const total = data.total        // 总记录数
const page = data.page          // 当前页码
const pageSize = data.page_size // 每页数量
const totalPages = data.total_pages // 总页数
```

### Q5: data为null还是空对象？

- 成功但无数据时：`data: null` 或 `data: {}`
- 错误时：`data: null`
- 建议：统一使用 `null` 表示无数据

### Q6: 分页从0开始还是1开始？

统一从1开始，符合用户习惯。

### Q7: 如何处理嵌套分页？

避免嵌套分页，如果需要，应该拆分为多个API接口。

### Q8: 搜索结果如何分页？

- 单类型搜索：使用标准分页格式
- 多类型搜索：不分页，返回每种类型的前N条

---

## 迁移检查清单

### 后端检查

- [x] 创建 `response_utils.py` 工具类
- [x] 创建 `pagination.py` 标准分页器
- [x] 修复所有嵌套Response错误
- [ ] 更新所有视图使用新工具类
- [ ] 添加单元测试验证响应格式
- [ ] 更新API文档

### Web客户端检查

- [x] `response.js` 工具函数已存在
- [ ] 验证所有API调用使用工具函数
- [ ] 测试分页列表功能
- [ ] 测试错误处理

### 管理后台检查

- [ ] 复制 `response.js` 到管理后台
- [ ] 更新所有API调用
- [ ] 测试管理功能

### 微信小程序检查

- [ ] 创建项目结构
- [ ] 实现 `request.js` 请求封装
- [ ] 实现 `response.js` 响应处理
- [ ] 实现 `auth.js` 认证工具
- [ ] 实现核心API封装
- [ ] 实现核心页面
- [ ] 测试API集成
- [ ] 测试认证流程

---

## 版本历史

- **v2.0.0** (2026-01-06): 整合迁移指南，增加微信小程序完整实施方案
- **v1.0.0** (2026-01-06): 初始版本，定义基础响应规范

---

## 参考资源

- [RESTful API设计指南](https://restfulapi.net/)
- [HTTP状态码](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Status)
- [JSON API规范](https://jsonapi.org/)
- [微信小程序开发文档](https://developers.weixin.qq.com/miniprogram/dev/framework/)
