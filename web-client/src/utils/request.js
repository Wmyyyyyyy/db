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
const DEFAULT_REQUEST_TIMEOUT = 10000

const service = axios.create({
  baseURL: API_BASE_URL,
  timeout: DEFAULT_REQUEST_TIMEOUT,
})

// 可注入的 auth provider，用于解耦 request 与 store
// provider 应包含以下可选方法：
// - getToken(): string | Ref<string>
// - isTokenValid(): boolean
// - isTokenNearExpiry(): boolean
// - refreshToken(): Promise<boolean>
// - logout(): void
let authProvider = null

export function setAuthProvider(provider) {
  authProvider = provider
}

service.interceptors.request.use(
  async config => {
    // 跳过对认证端点的检查，避免刷新请求被拦截再触发刷新（递归）
    if (config && config.url) {
      const url = String(config.url)
      if (url.includes('/auth/refresh') || url.includes('/auth/login') || url.includes('/auth/logout')) {
        config.metadata = { startTime: Date.now() }
        return config
      }
    }

    // 优先使用注入的 authProvider（不再回退到全局 store）
    const provider = authProvider

    if (provider) {
      try {
        // 处理可能为 ref 的 token
        let token = typeof provider.getToken === 'function' ? provider.getToken() : provider.token
        if (token && token.value !== undefined) token = token.value

        // 若提供了 isTokenNearExpiry，可以在此等待刷新完成
        if (typeof provider.isTokenNearExpiry === 'function' && provider.isTokenNearExpiry()) {
          if (typeof provider.refreshToken === 'function') {
            try {
              await provider.refreshToken()
              // refresh 后重新读取 token
              token = typeof provider.getToken === 'function' ? provider.getToken() : provider.token
              if (token && token.value !== undefined) token = token.value
            } catch (e) {
              // 刷新失败则登出或拒绝请求
              if (typeof provider.logout === 'function') provider.logout()
              return Promise.reject(new Error('Token refresh failed'))
            }
          }
        }

        const isValid = typeof provider.isTokenValid === 'function' ? provider.isTokenValid() : !!token
        if (!isValid) {
          return Promise.reject(new Error('Token expired'))
        }

        if (token) {
          config.headers['Authorization'] = `Bearer ${token}`
        }
      } catch (err) {
        console.error('Auth provider error:', err)
      }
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

// 强制使用注入的 authProvider；不再回退到全局 pinia，以保证一致性。
// 若未注入 provider，则请求拦截器会继续，但不会尝试 logout 或刷新。

function getRouter() {
  return window.__VUE_ROUTER__
}

function handleRequestError(error) {
  const provider = authProvider

  if (axios.isCancel(error)) {
    console.log('请求已取消:', error.message)
    return
  }

  if (!error.response) {
    handleNetworkError(error)
    return
  }

  handleHTTPError(error, provider)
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

function handleUnauthorizedError(message, error, provider) {
  if (error.config?.url?.includes('/auth/login/')) {
    ElMessage.error(message || '用户名或密码错误')
    return
  }

  ElMessage.error('登录已过期，请重新登录')
  if (provider && typeof provider.logout === 'function') {
    try {
      provider.logout()
    } catch (e) {
      console.warn('provider.logout error:', e)
    }
  }

  const router = getRouter()
  if (router) {
    try {
      router.push('/login')
    } catch (e) {
      // ignore navigation errors
    }
  } else {
    window.location.href = '/login'
  }
}

export async function retryRequest(requestFn, options = {}) {
  const { maxRetries = 2, retryDelay = 1000, shouldRetry = null } = options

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
