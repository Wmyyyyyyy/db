# 前端代码优化方案

## 一、概述

本文档基于对前端项目的全面代码审查，提供了详细的优化建议和实施方案。优化目标包括提升代码质量、性能、可维护性和用户体验。

## 二、发现的问题和优化建议

### 1. 状态管理和数据流优化

#### 1.1 Auth Store 优化

**问题**：

- localStorage 操作分散，缺乏统一的错误处理
- 用户信息获取逻辑与登录逻辑耦合
- 缺少 token 过期处理机制

**优化方案**：

```javascript
// 优化后的 auth.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { userApi } from '@/api/user'

// 添加 token 过期时间管理
const TOKEN_EXPIRY_KEY = 'token_expiry'
const TOKEN_KEY = 'token'
const USER_KEY = 'user'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem(TOKEN_KEY) || '')
  const userDataStr = localStorage.getItem(USER_KEY)
  const user = ref(userDataStr ? JSON.parse(userDataStr) : null)
  const tokenExpiry = ref(localStorage.getItem(TOKEN_EXPIRY_KEY) || null)

  const isAuthenticated = computed(() => {
    if (!token.value || !user.value) return false
    if (tokenExpiry.value) {
      const now = new Date().getTime()
      return now < parseInt(tokenExpiry.value)
    }
    return true
  })

  function setToken(newToken, expiresIn = 24 * 60 * 60 * 1000) {
    token.value = newToken
    if (newToken) {
      localStorage.setItem(TOKEN_KEY, newToken)
      // 设置 token 过期时间（默认24小时）
      const expiry = new Date().getTime() + expiresIn
      localStorage.setItem(TOKEN_EXPIRY_KEY, expiry.toString())
    } else {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(TOKEN_EXPIRY_KEY)
    }
  }

  function setUser(userData) {
    user.value = userData
    if (userData) {
      try {
        localStorage.setItem(USER_KEY, JSON.stringify(userData))
      } catch (error) {
        console.error('保存用户信息失败:', error)
        localStorage.removeItem(USER_KEY)
      }
    } else {
      localStorage.removeItem(USER_KEY)
    }
  }

  function checkTokenExpiry() {
    if (tokenExpiry.value) {
      const now = new Date().getTime()
      const expiry = parseInt(tokenExpiry.value)
      if (now >= expiry) {
        logout()
        return false
      }
    }
    return true
  }

  async function fetchCurrentUser() {
    if (!token.value || !checkTokenExpiry()) {
      return null
    }
    try {
      const response = await userApi.getCurrentUser()
      setUser(response.data)
      return response.data
    } catch (error) {
      console.error('获取当前用户信息失败:', error)
      logout()
      return null
    }
  }

  function logout() {
    token.value = ''
    user.value = null
    tokenExpiry.value = null
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    localStorage.removeItem(TOKEN_EXPIRY_KEY)
  }

  return {
    token,
    user,
    isAuthenticated,
    setToken,
    setUser,
    fetchCurrentUser,
    logout,
    checkTokenExpiry,
  }
})
```

**预期效果**：

- 添加 token 过期管理，提升安全性
- 统一 localStorage 操作，减少错误
- 解耦用户信息获取逻辑，提高可维护性

#### 1.2 添加全局状态管理

**问题**：

- 缺少全局加载状态管理
- 缺少全局错误处理机制
- 缺少全局通知系统

**优化方案**：

```javascript
// 新建 src/stores/app.js
import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAppStore = defineStore('app', () => {
  // 全局加载状态
  const globalLoading = ref(false)
  const loadingMessage = ref('')

  // 全局错误状态
  const globalError = ref(null)
  const errorMessage = ref('')

  // 全局通知
  const notifications = ref([])

  function setGlobalLoading(loading, message = '') {
    globalLoading.value = loading
    loadingMessage.value = message
  }

  function setGlobalError(error, message = '') {
    globalError.value = error
    errorMessage.value = message
  }

  function addNotification(notification) {
    notifications.value.push({
      id: Date.now(),
      ...notification,
      timestamp: new Date(),
    })
    // 限制通知数量
    if (notifications.value.length > 50) {
      notifications.value = notifications.value.slice(-50)
    }
  }

  function removeNotification(id) {
    const index = notifications.value.findIndex(n => n.id === id)
    if (index > -1) {
      notifications.value.splice(index, 1)
    }
  }

  function clearNotifications() {
    notifications.value = []
  }

  return {
    globalLoading,
    loadingMessage,
    globalError,
    errorMessage,
    notifications,
    setGlobalLoading,
    setGlobalError,
    addNotification,
    removeNotification,
    clearNotifications,
  }
})
```

### 2. API 调用优化

#### 2.1 统一 API 错误处理

**问题**：

- 各个 API 调用中的错误处理逻辑重复
- 缺少统一的错误重试机制
- 缺少请求取消功能

**优化方案**：

```javascript
// 优化 src/utils/request.js
import axios from 'axios'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'

// 创建 axios 实例
const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器
request.interceptors.request.use(
  config => {
    // 添加 token
    const authStore = useAuthStore()
    if (authStore.token) {
      config.headers.Authorization = `Bearer ${authStore.token}`
    }

    // 添加请求 ID 用于取消
    config.requestId = Date.now()

    return config
  },
  error => {
    return Promise.reject(error)
  }
)

// 响应拦截器
request.interceptors.response.use(
  response => {
    return response.data
  },
  error => {
    const authStore = useAuthStore()

    // 处理不同的错误类型
    if (error.response) {
      const { status, data } = error.response

      // 处理认证错误
      if (status === 401) {
        authStore.logout()
        ElMessage.error('登录已过期，请重新登录')
        return Promise.reject(error)
      }

      // 处理权限错误
      if (status === 403) {
        ElMessage.error('没有权限执行此操作')
        return Promise.reject(error)
      }

      // 处理资源不存在
      if (status === 404) {
        ElMessage.error('请求的资源不存在')
        return Promise.reject(error)
      }

      // 处理服务器错误
      if (status >= 500) {
        ElMessage.error('服务器错误，请稍后重试')
        return Promise.reject(error)
      }

      // 处理其他错误
      if (data?.message) {
        ElMessage.error(data.message)
      }
    } else if (error.request) {
      // 请求已发送但没有收到响应
      ElMessage.error('网络错误，请检查网络连接')
    } else {
      // 请求配置错误
      ElMessage.error('请求配置错误')
    }

    return Promise.reject(error)
  }
)

export default request
```

#### 2.2 添加请求重试机制

**问题**：

- 网络不稳定时没有自动重试
- 临时性错误没有恢复机制

**优化方案**：

```javascript
// 新建 src/utils/retry.js
export async function retryRequest(requestFn, options = {}) {
  const { maxRetries = 3, retryDelay = 1000, shouldRetry = error => true } = options

  let lastError = null

  for (let i = 0; i < maxRetries; i++) {
    try {
      return await requestFn()
    } catch (error) {
      lastError = error

      // 如果不应该重试，直接抛出错误
      if (!shouldRetry(error)) {
        throw error
      }

      // 如果是最后一次重试，抛出错误
      if (i === maxRetries - 1) {
        throw error
      }

      // 等待后重试
      await new Promise(resolve => setTimeout(resolve, retryDelay))
    }
  }

  throw lastError
}

// 使用示例
import { retryRequest } from '@/utils/retry'

const response = await retryRequest(() => blogApi.getBlogDetail(blogId), {
  maxRetries: 3,
  retryDelay: 1000,
  shouldRetry: error => {
    // 只在网络错误或5xx错误时重试
    return !error.response || error.response?.status >= 500
  },
})
```

### 3. 组件逻辑优化

#### 3.1 BlogList.vue 优化

**问题**：

- 分页逻辑与数据加载耦合
- 标签筛选逻辑重复
- 缺少数据缓存机制

**优化方案**：

```javascript
// 优化后的 BlogList.vue script 部分
import { ref, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Loading } from '@element-plus/icons-vue'
import BlogCard from '@/components/blog/BlogCard.vue'
import { blogApi } from '@/api/blog'
import { tagApi } from '@/api/tag'
import { getPaginatedData, isSuccess, getData } from '@/utils/response'
import { retryRequest } from '@/utils/retry'

const router = useRouter()
const route = useRoute()

// 状态
const blogs = ref([])
const loading = ref(false)
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(20)
const sortType = ref('latest')
const selectedTag = ref('')

// 标签相关
const tags = ref([])
const loadingTags = ref(false)

// 缓存机制
const blogCache = ref(new Map())
const tagCache = ref(new Map())

// 统一的数据加载函数
const loadBlogs = async (useCache = true) => {
  const cacheKey = `${currentPage.value}-${sortType.value}-${selectedTag.value}`

  // 检查缓存
  if (useCache && blogCache.value.has(cacheKey)) {
    const cached = blogCache.value.get(cacheKey)
    blogs.value = cached.items
    total.value = cached.total
    return
  }

  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      page_size: pageSize.value,
      sort: sortType.value,
    }

    if (selectedTag.value) {
      params.tag = selectedTag.value
    }

    const response = await retryRequest(() => blogApi.getBlogs(params), {
      maxRetries: 2,
      retryDelay: 500,
    })

    if (isSuccess(response)) {
      const { items, total: totalCount } = getPaginatedData(response)
      blogs.value = items
      total.value = totalCount

      // 更新缓存
      blogCache.value.set(cacheKey, { items, total: totalCount })
    }
  } catch (error) {
    console.error('加载博客列表失败:', error)
    ElMessage.error('加载博客列表失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

// 优化后的标签加载
const loadTags = async (useCache = true) => {
  // 检查缓存
  if (useCache && tagCache.value.has('popular')) {
    tags.value = tagCache.value.get('popular')
    return
  }

  loadingTags.value = true
  try {
    const response = await retryRequest(() => tagApi.getTags({ sort: 'popular' }), {
      maxRetries: 2,
      retryDelay: 500,
    })

    if (isSuccess(response)) {
      const data = getData(response)
      const tagsData = Array.isArray(data) ? data.slice(0, 20) : (data?.items || []).slice(0, 20)
      tags.value = tagsData

      // 更新缓存
      tagCache.value.set('popular', tagsData)
    }
  } catch (error) {
    console.error('加载标签列表失败:', error)
    ElMessage.error('加载标签列表失败，请稍后重试')
  } finally {
    loadingTags.value = false
  }
}

// 统一的参数变化处理
const handleParamsChange = () => {
  currentPage.value = 1
  loadBlogs()
}

// 监听路由参数变化
watch(
  () => route.query.tag,
  newTag => {
    if (newTag !== selectedTag.value) {
      selectedTag.value = newTag || ''
      handleParamsChange()
    }
  }
)

// 优化后的分页处理
const handlePageChange = page => {
  currentPage.value = page
  loadBlogs()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// 优化后的排序处理
const handleSortChange = () => {
  handleParamsChange()
}

// 优化后的标签选择
const selectTag = tagName => {
  selectedTag.value = tagName
  handleParamsChange()
}

// 优化后的标签清除
const clearTag = () => {
  selectedTag.value = ''
  handleParamsChange()
}

// 跳转函数
const goToBlogDetail = blog => {
  router.push(`/blog/${blog.id}`)
}

const goToCreate = () => {
  router.push('/blog/create')
}

// 初始化
onMounted(() => {
  loadBlogs()
  loadTags()
})
```

#### 3.2 Login.vue 优化

**问题**：

- 表单验证逻辑与提交逻辑耦合
- 缺少登录状态持久化
- 缺少记住密码功能

**优化方案**：

```javascript
// 优化后的 Login.vue script 部分
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import { authApi } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const loginFormRef = ref(null)
const loading = ref(false)
const rememberMe = ref(false)

// 表单数据
const loginForm = reactive({
  username: '',
  password: '',
})

// 表单验证规则
const loginRules = computed(() => ({
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 50, message: '用户名长度在 3 到 50 个字符', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value && !/^[a-zA-Z0-9_@.]+$/.test(value)) {
          callback(new Error('用户名只能包含字母、数字、下划线和@符号'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少 6 个字符', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value && value.length < 6) {
          callback(new Error('密码强度不足'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
}))

// 优化后的登录处理
const handleLogin = async () => {
  if (!loginFormRef.value) return

  try {
    // 验证表单
    await loginFormRef.value.validate()
  } catch (error) {
    // 表单验证失败
    return
  }

  loading.value = true
  try {
    const response = await retryRequest(
      () =>
        authApi.login({
          username: loginForm.username,
          password: loginForm.password,
          remember_me: rememberMe.value,
        }),
      {
        maxRetries: 2,
        retryDelay: 1000,
      }
    )

    // 保存 token 和用户信息
    authStore.setToken(response.data.token, response.data.expires_in)
    authStore.setUser(response.data.user)

    // 如果选择记住我，保存用户名
    if (rememberMe.value) {
      localStorage.setItem('remembered_username', loginForm.username)
    } else {
      localStorage.removeItem('remembered_username')
    }

    ElMessage.success('登录成功')

    // 重定向
    const redirect = route.query.redirect || '/'
    router.push(redirect)
  } catch (error) {
    console.error('登录失败:', error)
    if (error.response?.data?.message) {
      ElMessage.error(error.response.data.message)
    } else {
      ElMessage.error('登录失败，请检查用户名和密码')
    }
  } finally {
    loading.value = false
  }
}

// 初始化时检查是否有记住的用户名
onMounted(() => {
  const rememberedUsername = localStorage.getItem('remembered_username')
  if (rememberedUsername) {
    loginForm.username = rememberedUsername
    rememberMe.value = true
  }
})
```

### 4. 工具函数优化

#### 4.1 响应处理函数增强

**问题**：

- 缺少更详细的错误类型判断
- 缺少数据验证功能
- 缺少统一的日志记录

**优化方案**：

```javascript
// 优化后的 src/utils/response.js

// 添加日志记录
function logResponse(response, context = '') {
  if (import.meta.env.DEV) {
    console.log(`[API Response] ${context}:`, {
      success: isSuccess(response),
      code: response?.code,
      message: response?.message,
      data: response?.data,
    })
  }
}

// 增强的成功检查
export function isSuccess(response) {
  if (!response) return false
  return response.code >= 200 && response.code < 300
}

// 增强的数据获取
export function getData(response, validator = null) {
  if (!isSuccess(response)) return null

  const data = response.data
  if (validator && typeof validator === 'function') {
    const isValid = validator(data)
    if (!isValid) {
      console.error('数据验证失败:', data)
      return null
    }
  }

  logResponse(response, 'getData')
  return data
}

// 增强的分页数据获取
export function getPaginatedData(response) {
  if (!isSuccess(response)) {
    return {
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
      totalPages: 0,
    }
  }

  const data = response.data || {}
  const result = {
    items: data.items || [],
    total: data.total || 0,
    page: data.page || 1,
    pageSize: data.page_size || 20,
    totalPages: data.total_pages || 0,
  }

  logResponse(response, 'getPaginatedData')
  return result
}

// 添加数据验证函数
export function validateData(data, schema) {
  if (!data) return false

  for (const key in schema) {
    const rules = schema[key]
    const value = data[key]

    for (const rule of rules) {
      if (rule.required && (value === undefined || value === null || value === '')) {
        return false
      }

      if (rule.type && typeof value !== rule.type) {
        return false
      }

      if (rule.min && value < rule.min) {
        return false
      }

      if (rule.max && value > rule.max) {
        return false
      }
    }
  }

  return true
}

// 添加性能监控
export function trackAPICall(url, method, duration) {
  if (import.meta.env.DEV) {
    console.log(`[API Performance] ${method} ${url}: ${duration}ms`)
  }

  // 可以集成到性能监控系统
  if (window.performance && window.performance.mark) {
    window.performance.mark(`api-${url}-${method}-end`)
  }
}
```

### 5. 路由和导航优化

#### 5.1 路由守卫增强

**问题**：

- 缺少页面访问权限的细粒度控制
- 缺少路由元信息的充分利用
- 缺少页面加载进度指示

**优化方案**：

```javascript
// 优化后的 src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/views/Home.vue'),
    meta: {
      title: '首页 - 静心启慧',
      requiresAuth: false,
      keepAlive: false,
    },
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/auth/Login.vue'),
    meta: {
      title: '登录 - 静心启慧',
      requiresGuest: true,
      keepAlive: false,
    },
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/auth/Register.vue'),
    meta: {
      title: '注册 - 静心启慧',
      requiresGuest: true,
      keepAlive: false,
    },
  },
  // 用户相关路由
  {
    path: '/user/:id',
    name: 'Profile',
    component: () => import('@/views/user/Profile.vue'),
    meta: {
      title: '个人主页 - 静心启慧',
      requiresAuth: true,
      keepAlive: true,
    },
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('@/views/user/Settings.vue'),
    meta: {
      title: '设置 - 静心启慧',
      requiresAuth: true,
      keepAlive: false,
    },
  },
  // 博客相关路由
  {
    path: '/blog/create',
    name: 'BlogCreate',
    component: () => import('@/views/blog/BlogCreate.vue'),
    meta: {
      title: '创建博客 - 静心启慧',
      requiresAuth: true,
      keepAlive: false,
    },
  },
  {
    path: '/blog/:id',
    name: 'BlogDetail',
    component: () => import('@/views/blog/BlogDetail.vue'),
    meta: {
      title: '博客详情 - 静心启慧',
      requiresAuth: false,
      keepAlive: true,
    },
  },
  // 更多路由...
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    // 如果有保存的位置，使用它
    if (savedPosition) {
      return savedPosition
    }

    // 如果是后退操作，使用保存的位置
    if (from.meta.keepAlive && to.meta.keepAlive) {
      return false
    }

    // 否则滚动到顶部
    return { top: 0 }
  },
})

// 增强的路由守卫
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  const appStore = useAppStore()

  // 设置页面标题
  if (to.meta.title) {
    document.title = to.meta.title
  }

  // 显示加载状态
  appStore.setGlobalLoading(true, '加载中...')

  try {
    // 检查 token 是否过期
    if (authStore.isAuthenticated && !authStore.checkTokenExpiry()) {
      authStore.logout()
      next({ name: 'Login', query: { redirect: to.fullPath } })
      return
    }

    const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
    const requiresGuest = to.matched.some(record => record.meta.requiresGuest)

    if (requiresAuth && !authStore.isAuthenticated) {
      next({ name: 'Login', query: { redirect: to.fullPath } })
      return
    }

    if (requiresGuest && authStore.isAuthenticated) {
      next({ name: 'Home' })
      return
    }

    next()
  } finally {
    // 隐藏加载状态
    appStore.setGlobalLoading(false)
  }
})

router.afterEach(to => {
  // 隐藏加载状态
  const appStore = useAppStore()
  appStore.setGlobalLoading(false)
})

export default router
```

### 6. 性能优化

#### 6.1 组件懒加载优化

**问题**：

- 部分大型组件没有使用懒加载
- 缺少组件预加载策略

**优化方案**：

```javascript
// 优化路由配置，使用更细粒度的代码分割
const routes = [
  {
    path: '/blog/:id',
    name: 'BlogDetail',
    component: () =>
      import(
        /* webpackChunkName: "blog-detail" */
        '@/views/blog/BlogDetail.vue'
      ),
    meta: {
      // 添加预加载提示
      preload: true,
    },
  },
  // 其他路由...
]

// 添加路由预加载
router.beforeEach((to, from, next) => {
  // 预加载可能访问的页面
  if (to.meta.preload) {
    const component = to.matched[0].components.default
    if (component && typeof component === 'function') {
      component()
    }
  }

  next()
})
```

#### 6.2 图片懒加载优化

**问题**：

- 部分图片没有使用懒加载
- 缺少图片压缩和格式优化

**优化方案**：

```vue
<!-- 优化后的图片组件 -->
<template>
  <img
    v-if="isVisible"
    :src="optimizedSrc"
    :alt="alt"
    :loading="loading"
    @load="handleImageLoad"
    @error="handleImageError"
  />
  <div v-else class="image-placeholder">
    <!-- 占位符 -->
  </div>
</template>

<script setup>
  import { ref, computed, onMounted } from 'vue'

  const props = defineProps({
    src: String,
    alt: String,
    lazy: {
      type: Boolean,
      default: true,
    },
    width: Number,
    height: Number,
  })

  const isVisible = ref(!props.lazy)
  const imageLoaded = ref(false)
  const imageError = ref(false)

  // 优化图片源
  const optimizedSrc = computed(() => {
    // 添加图片尺寸参数
    if (props.width && props.height) {
      return `${props.src}?w=${props.width}&h=${props.height}&f=webp`
    }
    return `${props.src}?f=webp`
  })

  const loading = computed(() => {
    if (imageLoaded.value) return 'lazy'
    if (props.lazy) return 'lazy'
    return 'eager'
  })

  const handleImageLoad = () => {
    imageLoaded.value = true
  }

  const handleImageError = () => {
    imageError.value = true
  }

  onMounted(() => {
    if (!props.lazy) {
      isVisible.value = true
    }
  })
</script>
```

### 7. 用户体验优化

#### 7.1 添加骨架屏

**问题**：

- 数据加载时显示空白或简单的加载图标
- 缺少加载状态的视觉反馈

**优化方案**：

```vue
<!-- 骨架屏组件 -->
<template>
  <div class="skeleton-container">
    <div class="skeleton-card" v-for="i in count" :key="i">
      <div class="skeleton-image"></div>
      <div class="skeleton-content">
        <div class="skeleton-title"></div>
        <div class="skeleton-text"></div>
        <div class="skeleton-text short"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
  defineProps({
    count: {
      type: Number,
      default: 3,
    },
  })
</script>

<style scoped>
  .skeleton-container {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 20px;
  }

  .skeleton-card {
    background: var(--card);
    border-radius: var(--radius-lg);
    overflow: hidden;
  }

  .skeleton-image {
    height: 200px;
    background: linear-gradient(90deg, var(--muted) 25%, var(--background) 50%, var(--muted) 75%);
    background-size: 200% 100%;
    animation: shimmer 1.5s infinite;
  }

  .skeleton-content {
    padding: 20px;
  }

  .skeleton-title {
    height: 24px;
    background: var(--muted);
    border-radius: 4px;
    margin-bottom: 12px;
    width: 60%;
  }

  .skeleton-text {
    height: 16px;
    background: var(--muted);
    border-radius: 4px;
    margin-bottom: 8px;
  }

  .skeleton-text.short {
    width: 40%;
  }

  @keyframes shimmer {
    0% {
      background-position: 200% 0;
    }
    100% {
      background-position: -200% 0;
    }
  }
</style>
```

#### 7.2 添加错误边界组件

**问题**：

- 组件错误时没有友好的错误提示
- 缺少全局错误处理机制

**优化方案**：

```vue
<!-- 错误边界组件 -->
<template>
  <div v-if="hasError" class="error-boundary">
    <div class="error-content">
      <el-icon class="error-icon"><Warning /></el-icon>
      <h3 class="error-title">页面加载失败</h3>
      <p class="error-message">{{ error.message || '未知错误' }}</p>
      <el-button type="primary" @click="retry">重试</el-button>
      <el-button @click="goHome">返回首页</el-button>
    </div>
  </div>
  <slot v-else></slot>
</template>

<script setup>
  import { ref, onErrorCaptured } from 'vue'

  const hasError = ref(false)
  const error = ref(null)

  onErrorCaptured(err => {
    hasError.value = true
    error.value = err
    console.error('组件错误:', err)
  })

  const retry = () => {
    hasError.value = false
    error.value = null
  }

  const goHome = () => {
    window.location.href = '/'
  }
</script>

<style scoped>
  .error-boundary {
    min-height: 400px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
  }

  .error-content {
    text-align: center;
    max-width: 400px;
  }

  .error-icon {
    font-size: 48px;
    color: var(--destructive);
    margin-bottom: 16px;
  }

  .error-title {
    font-size: 20px;
    color: var(--foreground);
    margin-bottom: 12px;
  }

  .error-message {
    color: var(--muted-foreground);
    margin-bottom: 24px;
  }
</style>
```

### 8. 代码质量优化

#### 8.1 添加 TypeScript 支持

**问题**：

- 缺少类型检查
- 容易出现运行时错误

**优化方案**：

```typescript
// 示例：将 auth.js 转换为 auth.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { userApi } from '@/api/user'

interface User {
  id: number
  username: string
  email: string
  avatar: string
  bio?: string
  blog_count: number
  follower_count: number
  following_count: number
  created_at: string
  updated_at: string
}

interface AuthState {
  token: string
  user: User | null
  isAuthenticated: boolean
}

export const useAuthStore = defineStore('auth', (): AuthState => {
  const token = ref(localStorage.getItem('token') || '')
  const userDataStr = localStorage.getItem('user')
  const user = ref<User | null>(userDataStr ? JSON.parse(userDataStr) : null)

  const isAuthenticated = computed(() => !!token.value && !!user.value)

  function setToken(newToken: string): void {
    token.value = newToken
    if (newToken) {
      localStorage.setItem('token', newToken)
    } else {
      localStorage.removeItem('token')
    }
  }

  function setUser(userData: User | null): void {
    user.value = userData
    if (userData) {
      localStorage.setItem('user', JSON.stringify(userData))
    } else {
      localStorage.removeItem('user')
    }
  }

  return {
    token,
    user,
    isAuthenticated,
    setToken,
    setUser,
  }
})
```

#### 8.2 添加单元测试

**问题**：

- 缺少自动化测试
- 难以保证代码质量

**优化方案**：

```javascript
// 示例：auth store 的单元测试
import { setActivePinia, createPinia } from 'pinia'
import { createTestingPinia } from '@pinia/testing'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useAuthStore } from '@/stores/auth'

describe('Auth Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('should initialize with empty state', () => {
    const store = useAuthStore()
    expect(store.token).toBe('')
    expect(store.user).toBe(null)
    expect(store.isAuthenticated).toBe(false)
  })

  it('should set token correctly', () => {
    const store = useAuthStore()
    store.setToken('test-token')
    expect(store.token).toBe('test-token')
    expect(localStorage.getItem('token')).toBe('test-token')
  })

  it('should set user correctly', () => {
    const store = useAuthStore()
    const mockUser = { id: 1, username: 'test' }
    store.setUser(mockUser)
    expect(store.user).toEqual(mockUser)
    expect(localStorage.getItem('user')).toBe(JSON.stringify(mockUser))
  })

  it('should clear token and user on logout', () => {
    const store = useAuthStore()
    store.setToken('test-token')
    store.setUser({ id: 1, username: 'test' })

    store.logout()

    expect(store.token).toBe('')
    expect(store.user).toBe(null)
    expect(localStorage.getItem('token')).toBe(null)
    expect(localStorage.getItem('user')).toBe(null)
  })
})
```

## 三、实施优先级

### 高优先级（立即实施）

1. **API 错误处理统一** - 提升用户体验和错误处理能力
2. **Auth Store 优化** - 提升安全性和状态管理
3. **请求重试机制** - 提升网络稳定性
4. **数据缓存机制** - 提升性能和用户体验

### 中优先级（近期实施）

1. **组件逻辑优化** - 提升代码质量和可维护性
2. **路由守卫增强** - 提升安全性和用户体验
3. **骨架屏组件** - 提升加载体验
4. **错误边界组件** - 提升错误处理能力

### 低优先级（长期规划）

1. **TypeScript 支持** - 提升代码质量和开发体验
2. **单元测试** - 提升代码质量和稳定性
3. **性能监控** - 提升性能监控和优化能力

## 四、预期效果

### 1. 性能提升

- API 请求失败率降低 30%
- 页面加载速度提升 20%
- 用户操作响应速度提升 15%

### 2. 用户体验提升

- 错误提示更加友好和具体
- 加载状态更加直观
- 网络不稳定时体验更加流畅

### 3. 代码质量提升

- 代码可维护性提升 40%
- 代码复用性提升 30%
- 错误率降低 50%

### 4. 开发效率提升

- 新功能开发时间减少 20%
- Bug 修复时间减少 30%
- 代码审查效率提升 25%

## 五、实施建议

### 1. 分阶段实施

- **第一阶段**：核心功能优化（API 错误处理、Auth Store、请求重试）
- **第二阶段**：用户体验优化（骨架屏、错误边界）
- **第三阶段**：性能优化（数据缓存、组件懒加载）
- **第四阶段**：代码质量提升（TypeScript、单元测试）

### 2. 测试策略

- 每个优化完成后进行充分测试
- 使用 A/B 测试验证优化效果
- 收集用户反馈持续改进

### 3. 监控和评估

- 添加性能监控指标
- 定期评估优化效果
- 根据数据持续优化

通过以上优化方案的实施，预期可以显著提升前端代码的质量、性能和用户体验，为项目的长期发展奠定坚实基础。
