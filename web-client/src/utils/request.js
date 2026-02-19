import axios from 'axios'
import { ElMessage } from 'element-plus'

const isDevelopment = import.meta.env.MODE === 'development'
const isProduction = import.meta.env.MODE === 'production'

const getAPIBaseURL = () => {
  if (isDevelopment) {
    return '/api/v1/'
  }
  if (isProduction) {
    const configuredBaseURL = import.meta.env.VITE_API_BASE_URL
    if (configuredBaseURL) {
      return configuredBaseURL.endsWith('/v1/') 
        ? configuredBaseURL 
        : `${configuredBaseURL.replace(/\/$/, '')}/v1/`
    }
  }
  return `${window.location.origin}/api/v1/`
}

const API_BASE_URL = getAPIBaseURL()

const service = axios.create({
  baseURL: API_BASE_URL,
  timeout: 5000,
})

service.interceptors.request.use(
  config => {
    const authStore = getAuthStore()

    if (authStore && authStore.token) {
      if (!authStore.checkTokenExpiry()) {
        return Promise.reject(new Error('Token expired'))
      }
      config.headers['Authorization'] = `Bearer ${authStore.token}`
    }

    config.metadata = { startTime: Date.now() }

    return config
  },
  error => {
    console.error('请求配置错误:', error)
    return Promise.reject(error)
  },
)

service.interceptors.response.use(
  response => {
    if (response.config.metadata) {
      const duration = Date.now() - response.config.metadata.startTime
      if (duration > 3000) {
        console.warn(`慢请求警告: ${response.config.url} 耗时 ${duration}ms`)
      }
    }

    return response.data
  },
  error => {
    handleRequestError(error)
    return Promise.reject(error)
  },
)

function getAuthStore() {
  try {
    const pinia = window.__PINIA__
    if (!pinia) return null
    
    const authStore = pinia.state.value.auth
    return authStore ? {
      token: authStore.token,
      checkTokenExpiry: () => {
        const tokenExpiry = authStore.tokenExpiry
        if (!authStore.token) return false
        if (tokenExpiry) {
          const now = Date.now()
          const expiry = parseInt(tokenExpiry)
          if (now >= expiry) return false
        }
        return true
      },
      logout: () => {
        authStore.token = ''
        authStore.user = null
        authStore.tokenExpiry = null
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        localStorage.removeItem('token_expiry')
      }
    } : null
  } catch {
    return null
  }
}

function getRouter() {
  return window.__VUE_ROUTER__
}

function handleRequestError(error) {
  const authStore = getAuthStore()

  if (axios.isCancel(error)) {
    console.log('请求已取消:', error.message)
    return
  }

  if (!error.response) {
    handleNetworkError(error)
    return
  }

  handleHTTPError(error, authStore)
}

function handleNetworkError(error) {
  if (error.code === 'ECONNABORTED') {
    ElMessage.error('请求超时，请检查网络连接')
  } else if (error.message === 'Network Error') {
    ElMessage.error('网络错误，请检查网络连接')
  } else if (error.message === 'Token expired') {
    return
  } else if (error.message?.includes('ERR_ABORTED')) {
    console.log('请求被中止:', error.message)
    return
  } else {
    ElMessage.error('请求失败，请稍后重试')
  }
  console.error('网络错误:', error)
}

function handleHTTPError(error, authStore) {
  const { status, data } = error.response
  const message = data?.message || data?.detail || '操作失败'

  if (status >= 500) {
    handleServerError()
  } else {
    handleClientError(status, message, error, authStore)
  }

  console.error('API 错误:', {
    url: error.config?.url,
    method: error.config?.method,
    status,
    message,
    data: error.response?.data,
  })
}

function handleServerError() {
  ElMessage.error('服务器错误，请稍后重试')
}

function handleClientError(status, message, error, authStore) {
  switch (status) {
  case 400:
    handleBadRequestError(message)
    break
  case 401:
    handleUnauthorizedError(message, error, authStore)
    break
  case 403:
    ElMessage.error('没有权限执行此操作')
    break
  case 404:
    ElMessage.error('请求的资源不存在')
    break
  case 409:
    ElMessage.error(message || '资源冲突')
    break
  case 422:
    ElMessage.error(message || '操作失败')
    break
  case 429:
    ElMessage.error('请求过于频繁，请稍后再试')
    break
  default:
    ElMessage.error(message || '请求失败')
  }
}

function handleBadRequestError(message) {
  if (typeof message === 'object' && message !== null) {
    console.log('表单验证错误，由页面处理:', message)
  } else {
    ElMessage.error(message || '请求参数错误')
  }
}

function handleUnauthorizedError(message, error, authStore) {
  if (error.config?.url?.includes('/auth/login/')) {
    ElMessage.error(message || '用户名或密码错误')
  } else {
    ElMessage.error('登录已过期，请重新登录')
    if (authStore) {
      authStore.logout()
    }
    const router = getRouter()
    if (router) {
      router.push('/login')
    } else {
      window.location.href = '/login'
    }
  }
}

export async function retryRequest(requestFn, options = {}) {
  const {
    maxRetries = 2,
    retryDelay = 1000,
    shouldRetry = null,
  } = options

  let lastError = null

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await requestFn()

      if (attempt > 0) {
        console.log(`请求重试成功 (第 ${attempt} 次重试)`)
      }
      return result
    } catch (error) {
      lastError = error

      const shouldRetryRequest = shouldRetry
        ? shouldRetry(error, attempt)
        : shouldRetryByDefault(error)

      if (!shouldRetryRequest || attempt === maxRetries) {
        if (attempt > 0) {
          console.error(`请求重试失败 (已重试 ${attempt} 次)`)
        }
        throw error
      }

      console.log(`请求失败，${retryDelay}ms 后进行第 ${attempt + 1} 次重试...`)
      await new Promise(resolve => setTimeout(resolve, retryDelay))
    }
  }

  throw lastError
}

function shouldRetryByDefault(error) {
  if (!error.response) {
    return true
  }

  const status = error.response.status
  if (status >= 500 && status < 600) {
    return true
  }

  if (status === 429) {
    return true
  }

  return false
}

export default service
