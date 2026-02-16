# 前端优化快速参考指南

## 一、Auth Store 使用

### 登录时设置 Token

```javascript
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()

// 登录成功后
const response = await authApi.login({ username, password })

// 设置 token（支持自定义过期时间）
const expiresIn = response.data.expires_in
  ? response.data.expires_in * 1000 // 后端返回秒，转换为毫秒
  : 24 * 60 * 60 * 1000 // 默认 24 小时

authStore.setToken(response.data.token, expiresIn)
authStore.setUser(response.data.user)
```

### 检查登录状态

```javascript
// 检查是否已登录（包括 token 过期检查）
if (authStore.isAuthenticated) {
  // 已登录且 token 未过期
}

// 手动检查 token 是否过期
if (!authStore.checkTokenExpiry()) {
  // Token 已过期
  router.push('/login')
}
```

### 登出

```javascript
// 清除所有认证信息
authStore.logout()
```

---

## 二、请求重试使用

### 基础用法

```javascript
import { retryRequest } from '@/utils/request'
import { blogApi } from '@/api/blog'

// 获取数据（带重试）
const response = await retryRequest(() => blogApi.getBlogDetail(blogId), {
  maxRetries: 2, // 最多重试 2 次
  retryDelay: 1000, // 每次重试延迟 1 秒
})
```

### 自定义重试策略

```javascript
// 只在网络错误时重试
const response = await retryRequest(() => userApi.getUserProfile(userId), {
  maxRetries: 3,
  retryDelay: 500,
  shouldRetry: error => {
    return !error.response // 没有响应说明是网络错误
  },
})

// 只在服务器错误时重试
const response = await retryRequest(() => blogApi.getBlogs(params), {
  maxRetries: 2,
  retryDelay: 2000,
  shouldRetry: error => {
    const status = error.response?.status
    return status >= 500 && status < 600
  },
})
```

### 在 API 模块中使用

```javascript
// src/api/blog.js
import request, { retryRequest } from '@/utils/request'

export const blogApi = {
  // 只读操作 - 使用重试
  async getBlogs(params) {
    return retryRequest(() => request.get('/blogs/', { params }), {
      maxRetries: 2,
      retryDelay: 500,
    })
  },

  // 创建操作 - 不使用重试
  async createBlog(data) {
    return request.post('/blogs/', data)
  },
}
```

---

## 三、错误处理

### 统一错误处理（自动）

所有 API 请求的错误都会被自动处理，无需手动处理：

```javascript
try {
  const response = await blogApi.getBlogDetail(blogId)
  // 处理成功响应
} catch (error) {
  // 错误已在拦截器中统一处理
  // 这里只需记录日志或执行清理操作
  console.error('加载失败:', error)
}
```

### 自定义错误提示

如果需要自定义错误提示，可以捕获错误：

```javascript
try {
  await blogApi.createBlog(data)
  ElMessage.success('创建成功')
} catch (error) {
  // 自定义错误提示（会覆盖默认提示）
  ElMessage.error('创建失败，请检查输入内容')
}
```

### 错误类型对照表

| HTTP 状态码 | 错误类型     | 默认提示                 |
| ----------- | ------------ | ------------------------ |
| 400         | 请求参数错误 | 请求参数错误             |
| 401         | 未认证       | 登录已过期，请重新登录   |
| 403         | 无权限       | 没有权限执行此操作       |
| 404         | 资源不存在   | 请求的资源不存在         |
| 409         | 资源冲突     | 资源冲突                 |
| 422         | 业务逻辑错误 | 操作失败                 |
| 429         | 请求过于频繁 | 请求过于频繁，请稍后再试 |
| 5xx         | 服务器错误   | 服务器错误，请稍后重试   |
| -           | 网络错误     | 网络错误，请检查网络连接 |
| -           | 请求超时     | 请求超时，请检查网络连接 |

---

## 四、组件中的完整示例

### 列表页面

```vue
<script setup>
  import { ref, onMounted } from 'vue'
  import { retryRequest } from '@/utils/request'
  import { blogApi } from '@/api/blog'
  import { useAuthStore } from '@/stores/auth'

  const authStore = useAuthStore()
  const blogs = ref([])
  const loading = ref(false)

  // 加载博客列表（带重试）
  async function loadBlogs() {
    loading.value = true
    try {
      const response = await retryRequest(() => blogApi.getBlogs({ page: 1, page_size: 20 }), {
        maxRetries: 2,
        retryDelay: 500,
      })
      blogs.value = response.data.items
    } catch (error) {
      console.error('加载博客列表失败:', error)
    } finally {
      loading.value = false
    }
  }

  onMounted(() => {
    loadBlogs()
  })
</script>
```

### 详情页面

```vue
<script setup>
  import { ref, onMounted } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { retryRequest } from '@/utils/request'
  import { blogApi } from '@/api/blog'
  import { useAuthStore } from '@/stores/auth'
  import { ElMessage } from 'element-plus'

  const route = useRoute()
  const router = useRouter()
  const authStore = useAuthStore()

  const blog = ref(null)
  const loading = ref(false)

  // 加载博客详情（带重试）
  async function loadBlog() {
    loading.value = true
    try {
      const response = await retryRequest(() => blogApi.getBlogDetail(route.params.id), {
        maxRetries: 2,
        retryDelay: 1000,
      })
      blog.value = response.data
    } catch (error) {
      console.error('加载博客详情失败:', error)
    } finally {
      loading.value = false
    }
  }

  // 删除博客（不使用重试）
  async function deleteBlog() {
    if (!authStore.isAuthenticated) {
      ElMessage.warning('请先登录')
      return
    }

    try {
      await blogApi.deleteBlog(blog.value.id)
      ElMessage.success('删除成功')
      router.push('/blogs')
    } catch (error) {
      console.error('删除博客失败:', error)
    }
  }

  onMounted(() => {
    loadBlog()
  })
</script>
```

### 创建/编辑页面

```vue
<script setup>
  import { ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { blogApi } from '@/api/blog'
  import { useAuthStore } from '@/stores/auth'
  import { ElMessage } from 'element-plus'

  const router = useRouter()
  const authStore = useAuthStore()

  const formData = ref({
    title: '',
    content: '',
  })
  const loading = ref(false)

  // 提交表单（不使用重试）
  async function handleSubmit() {
    if (!authStore.isAuthenticated) {
      ElMessage.warning('请先登录')
      return
    }

    loading.value = true
    try {
      const response = await blogApi.createBlog(formData.value)
      ElMessage.success('创建成功')
      router.push(`/blog/${response.data.id}`)
    } catch (error) {
      console.error('创建博客失败:', error)
      // 错误已在拦截器中处理
    } finally {
      loading.value = false
    }
  }
</script>
```

---

## 五、最佳实践

### ✅ 推荐做法

1. **只读操作使用重试**

   ```javascript
   // GET 请求使用重试
   await retryRequest(() => blogApi.getBlogs())
   ```

2. **检查登录状态**

   ```javascript
   if (!authStore.isAuthenticated) {
     ElMessage.warning('请先登录')
     return
   }
   ```

3. **使用 try-catch 处理异步操作**

   ```javascript
   try {
     await someAsyncOperation()
   } catch (error) {
     console.error('操作失败:', error)
   } finally {
     loading.value = false
   }
   ```

4. **在 API 模块中封装重试逻辑**
   ```javascript
   // 在 api/blog.js 中
   export const blogApi = {
     async getBlogs(params) {
       return retryRequest(() => request.get('/blogs/', { params }), { maxRetries: 2 })
     },
   }
   ```

### ❌ 避免做法

1. **不要对非幂等操作使用重试**

   ```javascript
   // ❌ 错误：创建操作不应该重试
   await retryRequest(() => blogApi.createBlog(data))

   // ✅ 正确：直接调用
   await blogApi.createBlog(data)
   ```

2. **不要忽略错误**

   ```javascript
   // ❌ 错误：忽略错误
   try {
     await someOperation()
   } catch (error) {
     // 什么都不做
   }

   // ✅ 正确：至少记录日志
   try {
     await someOperation()
   } catch (error) {
     console.error('操作失败:', error)
   }
   ```

3. **不要手动处理 token 过期**

   ```javascript
   // ❌ 错误：手动检查和处理
   if (response.status === 401) {
     authStore.logout()
     router.push('/login')
   }

   // ✅ 正确：由拦截器自动处理
   // 无需手动处理 401 错误
   ```

4. **不要过度重试**

   ```javascript
   // ❌ 错误：重试次数过多
   await retryRequest(() => api.getData(), { maxRetries: 10 })

   // ✅ 正确：合理的重试次数
   await retryRequest(() => api.getData(), { maxRetries: 2 })
   ```

---

## 六、常见场景

### 场景 1: 用户登录

```javascript
async function handleLogin() {
  try {
    const response = await authApi.login({ username, password })

    // 设置 token 和用户信息
    const expiresIn = response.data.expires_in * 1000 || 24 * 60 * 60 * 1000
    authStore.setToken(response.data.token, expiresIn)
    authStore.setUser(response.data.user)

    ElMessage.success('登录成功')
    router.push('/')
  } catch (error) {
    // 错误已在拦截器中处理
    console.error('登录失败:', error)
  }
}
```

### 场景 2: 加载列表数据

```javascript
async function loadList() {
  loading.value = true
  try {
    const response = await retryRequest(() => blogApi.getBlogs({ page: currentPage.value }), {
      maxRetries: 2,
      retryDelay: 500,
    })
    items.value = response.data.items
    total.value = response.data.total
  } catch (error) {
    console.error('加载列表失败:', error)
  } finally {
    loading.value = false
  }
}
```

### 场景 3: 提交表单

```javascript
async function handleSubmit() {
  // 检查登录状态
  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    return
  }

  loading.value = true
  try {
    // 不使用重试
    await blogApi.createBlog(formData.value)
    ElMessage.success('创建成功')
    router.push('/blogs')
  } catch (error) {
    console.error('创建失败:', error)
  } finally {
    loading.value = false
  }
}
```

### 场景 4: 删除操作

```javascript
async function handleDelete(id) {
  // 确认对话框
  await ElMessageBox.confirm('确定要删除吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })

  try {
    // 不使用重试
    await blogApi.deleteBlog(id)
    ElMessage.success('删除成功')
    loadList() // 重新加载列表
  } catch (error) {
    console.error('删除失败:', error)
  }
}
```

---

## 七、调试技巧

### 查看 Token 过期时间

```javascript
// 在浏览器控制台中
const authStore = useAuthStore()
console.log('Token:', authStore.token)
console.log('过期时间:', new Date(parseInt(authStore.tokenExpiry)).toLocaleString())
console.log('是否已认证:', authStore.isAuthenticated)
```

### 查看请求日志

```javascript
// 请求拦截器会自动记录慢请求
// 在控制台中查看 "慢请求警告" 日志

// 响应拦截器会记录所有错误
// 在控制台中查看 "API 错误" 日志
```

### 测试重试功能

```javascript
// 在控制台中测试
import { retryRequest } from '@/utils/request'

// 模拟失败的请求
const mockApi = {
  async getData() {
    throw new Error('Network Error')
  },
}

// 测试重试
try {
  await retryRequest(() => mockApi.getData(), { maxRetries: 2, retryDelay: 500 })
} catch (error) {
  console.log('重试 2 次后仍然失败')
}
```

---

## 八、故障排查

### 问题 1: Token 过期但没有自动登出

**检查**:

1. 确认 `tokenExpiry` 是否正确设置
2. 检查 `checkTokenExpiry()` 是否被调用
3. 查看路由守卫是否正常工作

**解决**:

```javascript
// 手动检查
const authStore = useAuthStore()
console.log('Token 过期时间:', authStore.tokenExpiry)
console.log('当前时间:', Date.now())
console.log('是否过期:', !authStore.checkTokenExpiry())
```

### 问题 2: 请求重试没有生效

**检查**:

1. 确认使用了 `retryRequest` 函数
2. 检查重试策略是否正确
3. 查看控制台是否有重试日志

**解决**:

```javascript
// 添加日志查看重试过程
await retryRequest(
  () => {
    console.log('执行请求...')
    return blogApi.getBlogs()
  },
  {
    maxRetries: 2,
    retryDelay: 1000,
    shouldRetry: (error, attempt) => {
      console.log('重试判断:', error, attempt)
      return true
    },
  }
)
```

### 问题 3: 错误提示没有显示

**检查**:

1. 确认 Element Plus 是否正确安装
2. 检查拦截器是否正常工作
3. 查看控制台是否有错误日志

**解决**:

```javascript
// 手动测试错误处理
import { ElMessage } from 'element-plus'

try {
  throw new Error('测试错误')
} catch (error) {
  ElMessage.error('错误提示测试')
}
```

---

**文档版本**: v1.0.0  
**最后更新**: 2026-01-15  
**维护者**: 前端开发团队
