# 用户页面API端点检查

## 检查目的

验证登录后访问个人主页、我的博客、我的收藏、我的关注时，后端API是否正常响应，以及这些请求是否要求登录。

## API端点分析

### 1. 个人主页 (Profile)

**前端页面**: `/users/:id`

**使用的API**:
- `GET /api/v1/users/{user_id}/` - 获取用户公开信息
- `GET /api/v1/users/{user_id}/blogs/` - 获取用户博客列表

**权限要求**: 
- ✅ **AllowAny** (无需登录)
- 任何人都可以访问用户的公开信息和已发布的博客

**后端实现**:
```python
# backend/apps/users/views.py

class UserPublicInfoView(APIView):
    permission_classes = [AllowAny]  # 无需登录
    
class UserBlogListView(APIView):
    permission_classes = [AllowAny]  # 无需登录
    # 只返回 status='published' 的博客
```

**问题分析**:
- ✅ API端点存在
- ✅ 无需登录即可访问
- ⚠️ 前端可能在用户信息加载前就尝试访问 `authStore.user.id`

---

### 2. 我的博客 (MyBlogs)

**前端页面**: `/my/blogs`

**使用的API**:
- `GET /api/v1/users/{user_id}/blogs/?status=published` - 获取已发布博客
- `GET /api/v1/users/{user_id}/blogs/?status=draft` - 获取草稿博客

**权限要求**:
- ✅ **AllowAny** (无需登录)
- 但是前端需要 `authStore.user.id` 来构造请求URL

**后端实现**:
```python
# backend/apps/users/views.py

class UserBlogListView(APIView):
    permission_classes = [AllowAny]  # 无需登录
    
    def get(self, request, user_id):
        # 只返回 status='published' 的博客
        blogs = BlogPost.objects.filter(
            author_id=user_id,
            status='published'
        )
```

**问题分析**:
- ✅ API端点存在
- ✅ 无需登录即可访问
- ❌ **问题**: 后端只返回 `status='published'` 的博客，不支持 `status` 参数过滤
- ⚠️ 前端需要 `authStore.user.id`，如果用户信息未加载会导致请求失败

**需要修复**:
后端需要支持 `status` 参数，允许用户查看自己的草稿：
```python
def get(self, request, user_id):
    status_filter = request.GET.get('status', 'published')
    
    # 如果查询草稿，需要验证是否是本人
    if status_filter == 'draft':
        if not request.user.is_authenticated or request.user.id != user_id:
            return Response({
                'code': 403,
                'message': '无权查看草稿'
            }, status=status.HTTP_403_FORBIDDEN)
    
    blogs = BlogPost.objects.filter(
        author_id=user_id,
        status=status_filter
    )
```

---

### 3. 我的收藏 (MyCollections)

**前端页面**: `/my/collections`

**使用的API**:
- `GET /api/v1/collections/?content_type=blog` - 获取博客收藏
- `GET /api/v1/collections/?content_type=question` - 获取问答收藏

**权限要求**:
- ✅ **IsAuthenticated** (需要登录)
- 只能查看自己的收藏

**后端实现**:
```python
# backend/apps/interactions/views.py

class CollectionListCreateView(APIView):
    permission_classes = [IsAuthenticated]  # 需要登录
    
    def get(self, request):
        # 获取用户的收藏
        collections = Collection.objects.filter(user=request.user)
```

**问题分析**:
- ✅ API端点存在
- ✅ 需要登录，后端会自动使用 `request.user`
- ✅ 前端不需要传递 `user_id`，后端自动过滤当前用户的收藏
- ⚠️ 前端需要确保 token 已设置在请求头中

---

### 4. 我的关注 (MyFollowing)

**前端页面**: `/my/following`

**使用的API**:
- `GET /api/v1/users/{user_id}/following/` - 获取关注列表
- `GET /api/v1/users/{user_id}/followers/` - 获取粉丝列表

**权限要求**:
- ✅ **AllowAny** (无需登录)
- 任何人都可以查看用户的关注和粉丝列表

**后端实现**:
```python
# backend/apps/users/views.py

class UserFollowingListView(APIView):
    permission_classes = [AllowAny]  # 无需登录
    
class UserFollowersListView(APIView):
    permission_classes = [AllowAny]  # 无需登录
```

**问题分析**:
- ✅ API端点存在
- ✅ 无需登录即可访问
- ⚠️ 前端需要 `authStore.user.id` 来构造请求URL

---

## 权限要求总结

### 需要登录 (IsAuthenticated)

| API端点 | 说明 | 前端页面 |
|---------|------|---------|
| `GET /api/v1/users/me/` | 获取当前用户信息 | Settings |
| `PUT /api/v1/users/me/` | 更新当前用户信息 | Settings |
| `POST /api/v1/users/me/avatar/` | 上传头像 | Settings |
| `GET /api/v1/collections/` | 获取收藏列表 | MyCollections |
| `POST /api/v1/collections/` | 创建收藏 | - |
| `DELETE /api/v1/collections/{id}/` | 取消收藏 | MyCollections |
| `POST /api/v1/follows/` | 关注用户 | - |
| `DELETE /api/v1/follows/{id}/` | 取消关注 | MyFollowing |

### 无需登录 (AllowAny)

| API端点 | 说明 | 前端页面 |
|---------|------|---------|
| `GET /api/v1/users/` | 获取用户列表 | Home |
| `GET /api/v1/users/{id}/` | 获取用户公开信息 | Profile |
| `GET /api/v1/users/{id}/blogs/` | 获取用户博客列表 | Profile, MyBlogs |
| `GET /api/v1/users/{id}/following/` | 获取用户关注列表 | MyFollowing |
| `GET /api/v1/users/{id}/followers/` | 获取用户粉丝列表 | MyFollowing |

---

## 问题诊断

### 问题1: 页面空白但API无需登录

**现象**: 
- 个人主页、我的博客、我的关注页面空白
- 这些API实际上无需登录 (AllowAny)

**根本原因**:
前端在 `onMounted` 时立即访问 `authStore.user.id`，但用户信息可能还未加载完成：

```javascript
// ❌ 错误的做法
onMounted(() => {
  const userId = authStore.user.id  // user 可能为 null
  loadData(userId)  // 请求失败
})
```

**解决方案**:
确保用户信息加载完成后再访问：

```javascript
// ✅ 正确的做法
onMounted(async () => {
  // 1. 检查认证状态
  if (!authStore.isAuthenticated) {
    router.push({ name: 'Login' })
    return
  }

  // 2. 确保用户信息已加载
  if (!authStore.user) {
    await authStore.fetchCurrentUser()
  }

  // 3. 再次检查
  if (!authStore.user) {
    router.push({ name: 'Login' })
    return
  }

  // 4. 使用用户信息
  const userId = authStore.user.id
  loadData(userId)
})
```

### 问题2: 我的博客无法查看草稿

**现象**:
- 切换到"草稿"标签页时，没有数据或显示错误

**根本原因**:
后端 `UserBlogListView` 只返回 `status='published'` 的博客，不支持 `status` 参数过滤

**解决方案**:
修改后端代码，支持 `status` 参数，并验证权限：

```python
def get(self, request, user_id):
    status_filter = request.GET.get('status', 'published')
    
    # 如果查询草稿，需要验证是否是本人
    if status_filter == 'draft':
        if not request.user.is_authenticated or request.user.id != user_id:
            return Response({
                'code': 403,
                'message': '无权查看草稿'
            }, status=status.HTTP_403_FORBIDDEN)
    
    blogs = BlogPost.objects.filter(
        author_id=user_id,
        status=status_filter
    ).select_related('author').order_by('-created_at')
    
    # ... 分页和序列化
```

### 问题3: 收藏列表请求失败

**现象**:
- 我的收藏页面空白或显示 401 错误

**根本原因**:
- 收藏列表API需要登录 (IsAuthenticated)
- 前端可能没有正确设置 Authorization 头

**解决方案**:
确保 axios 请求拦截器正确设置 token：

```javascript
// web-client/src/utils/request.js
request.interceptors.request.use(
  config => {
    const authStore = useAuthStore()
    if (authStore.token) {
      config.headers.Authorization = `Bearer ${authStore.token}`
    }
    return config
  }
)
```

---

## 测试步骤

### 1. 测试API端点是否存在

使用 PowerShell 脚本测试：
```powershell
.\test-user-pages-api.ps1
```

### 2. 测试前端页面

1. **清除缓存**
   ```javascript
   localStorage.clear()
   ```

2. **登录**
   - 访问 `/login`
   - 输入用户名和密码
   - 检查是否成功登录

3. **测试个人主页**
   - 点击右上角头像 → 个人主页
   - 检查是否显示用户信息和博客列表
   - 打开开发者工具 Network 标签
   - 检查 API 请求是否成功

4. **测试我的博客**
   - 点击右上角头像 → 我的博客
   - 检查是否显示博客列表
   - 切换"已发布"和"草稿"标签
   - 检查 API 请求是否成功

5. **测试我的收藏**
   - 点击右上角头像 → 我的收藏
   - 检查是否显示收藏列表
   - 检查 API 请求是否包含 Authorization 头

6. **测试我的关注**
   - 点击右上角头像 → 我的关注
   - 检查是否显示关注和粉丝列表
   - 检查 API 请求是否成功

---

## 修复建议

### 前端修复 (已完成)

1. ✅ 在所有用户页面的 `onMounted` 中确保用户信息已加载
2. ✅ 使用 `await authStore.fetchCurrentUser()` 等待用户信息加载
3. ✅ 添加错误处理和重定向逻辑

### 后端修复 (需要)

1. ❌ **UserBlogListView** 需要支持 `status` 参数
   - 允许用户查看自己的草稿
   - 验证权限：只有本人可以查看草稿

2. ✅ 其他API端点已正确实现

---

## 总结

### API端点状态

| 页面 | API端点 | 权限要求 | 状态 | 问题 |
|------|---------|---------|------|------|
| 个人主页 | `/users/{id}/` | AllowAny | ✅ 正常 | 前端需确保用户信息已加载 |
| 个人主页 | `/users/{id}/blogs/` | AllowAny | ✅ 正常 | 前端需确保用户信息已加载 |
| 我的博客 | `/users/{id}/blogs/?status=published` | AllowAny | ✅ 正常 | 前端需确保用户信息已加载 |
| 我的博客 | `/users/{id}/blogs/?status=draft` | AllowAny | ❌ 不支持 | 后端需支持 status 参数 |
| 我的收藏 | `/collections/?content_type=blog` | IsAuthenticated | ✅ 正常 | 需要 token |
| 我的关注 | `/users/{id}/following/` | AllowAny | ✅ 正常 | 前端需确保用户信息已加载 |
| 我的关注 | `/users/{id}/followers/` | AllowAny | ✅ 正常 | 前端需确保用户信息已加载 |

### 关键发现

1. **大部分API无需登录**: 个人主页、我的博客、我的关注的API都是 `AllowAny`，无需登录即可访问
2. **只有收藏需要登录**: 我的收藏API需要 `IsAuthenticated`，必须提供 token
3. **前端问题**: 页面空白的主要原因是前端在用户信息加载前就尝试访问 `authStore.user.id`
4. **后端缺失**: 我的博客页面无法查看草稿，因为后端不支持 `status` 参数过滤

### 下一步

1. ✅ 前端已修复用户信息加载问题
2. ❌ 需要修复后端 `UserBlogListView` 支持 `status` 参数
3. ✅ 测试所有页面是否正常显示
