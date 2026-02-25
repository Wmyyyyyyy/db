import axios from 'axios'
import { ElMessage } from 'element-plus'

function normalizeAPIBaseURL(baseURL) {
  const normalized = String(baseURL || '').trim()
  if (!normalized) return ''
  if (/\/v1\/?$/.test(normalized)) {
    return normalized.endsWith('/') ? normalized : `${normalized}/`
  }
  return `${normalized.replace(/\/$/, '')}/v1/`
}

const getAPIBaseURL = () => {
  const configuredBaseURL = normalizeAPIBaseURL(import.meta.env.VITE_API_BASE_URL)
  if (configuredBaseURL) return configuredBaseURL
  if (import.meta.env.DEV) return '/api/v1/'
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/api/v1/`
  }
  return '/api/v1/'
}

const API_BASE_URL = getAPIBaseURL()
const DEFAULT_REQUEST_TIMEOUT = 10000

const service = axios.create({
  baseURL: API_BASE_URL,
  timeout: DEFAULT_REQUEST_TIMEOUT,
})

let authProvider = null
const AUTH_ROUTE_PATHS = new Set(['/login', '/register', '/forgot-password'])
let isRedirectingToLogin = false

export function setAuthProvider(provider) {
  authProvider = provider
}

function addRequestMetadata(config) {
  config.metadata = { startTime: Date.now() }
  return config
}

function isAuthBypassUrl(config) {
  const url = String(config?.url || '')
  return (
    url.includes('/auth/refresh') || url.includes('/auth/login') || url.includes('/auth/logout')
  )
}

function getProviderToken(provider) {
  if (!provider) return ''
  const tokenCandidate =
    typeof provider.getToken === 'function' ? provider.getToken() : provider.token
  return tokenCandidate && tokenCandidate.value !== undefined
    ? tokenCandidate.value
    : tokenCandidate
}

function shouldRefreshToken(provider) {
  return typeof provider?.isTokenNearExpiry === 'function' && provider.isTokenNearExpiry()
}

async function resolveProviderToken(provider) {
  let token = getProviderToken(provider)
  if (!shouldRefreshToken(provider)) return token
  if (typeof provider.refreshToken !== 'function') return token
  await provider.refreshToken()
  token = getProviderToken(provider)
  return token
}

function isTokenValid(provider, token) {
  if (typeof provider?.isTokenValid === 'function') {
    return provider.isTokenValid()
  }
  return !!token
}

function attachAuthorization(config, token) {
  if (!token) return
  config.headers = config.headers || {}
  config.headers.Authorization = `Bearer ${token}`
}

async function prepareAuthorizedRequest(config) {
  if (!authProvider) return

  // 添加调试日志
  console.log('Request config:', config.url, 'Base URL:', config.baseURL)
  
  // 在 preview 模式下，完全跳过 token 认证
  // 生产环境保护：只有在明确的 preview 模式下才跳过认证
  const isPreviewMode = import.meta.env.MODE === 'preview' || 
                       window.location.port === '4173' || 
                       window.location.port === '4174' || 
                       window.location.port === '5174'
  
  // 生产环境安全检查
  const isProduction = import.meta.env.MODE === 'production' || 
                      window.location.hostname !== 'localhost' && 
                      window.location.hostname !== '127.0.0.1'
  
  const isPublicEndpoint = config.url && (
    config.url.includes('/columns/') || 
    config.url.includes('/blogs/') ||
    config.url.includes('/tags/') ||
    config.url.includes('/users/') ||  // 添加用户接口
    config.url.includes('/search/') ||
    config.url.includes('/announcements/') ||
    config.url.includes('/statistics/')
  )

  console.log('Preview mode:', isPreviewMode, 'Production mode:', isProduction, 'Public endpoint:', isPublicEndpoint, 'URL:', config.url)
  console.log('Full URL:', config.baseURL + config.url)

  // 如果是 preview 模式且不是生产环境，跳过所有 token 验证
  if (isPreviewMode && !isProduction) {
    console.log('Skipping token verification in preview mode')
    return
  }

  // 生产环境或非 preview 模式下，正常执行 token 验证
  try {
    const token = await resolveProviderToken(authProvider)
    if (!isTokenValid(authProvider, token)) {
      throw new Error('Token expired')
    }
    attachAuthorization(config, token)
  } catch (error) {
    if (typeof authProvider?.logout === 'function') {
      authProvider.logout()
    }
    throw error || new Error('Token refresh failed')
  }
}

service.interceptors.request.use(
  async config => {
    if (isAuthBypassUrl(config)) {
      return addRequestMetadata(config)
    }

    try {
      await prepareAuthorizedRequest(config)
    } catch (error) {
      return Promise.reject(error)
    }

    return addRequestMetadata(config)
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

function getRouter() {
  return window.__VUE_ROUTER__
}

function getCurrentRoutePath(router) {
  if (router?.currentRoute?.value?.path) {
    return router.currentRoute.value.path
  }
  if (typeof window !== 'undefined') {
    return window.location.pathname
  }
  return '/'
}

function getCurrentRouteFullPath(router) {
  if (router?.currentRoute?.value?.fullPath) {
    return router.currentRoute.value.fullPath
  }
  if (typeof window !== 'undefined') {
    return `${window.location.pathname}${window.location.search}${window.location.hash}`
  }
  return '/'
}

function isAuthRoute(path) {
  return AUTH_ROUTE_PATHS.has(path)
}

function normalizeRedirectPath(path) {
  if (typeof path !== 'string') return ''
  if (!path.startsWith('/')) return ''
  if (path.startsWith('//')) return ''
  if (isAuthRoute(path.split('?')[0])) return ''
  return path
}

function redirectToLogin(router) {
  const currentPath = getCurrentRoutePath(router)
  if (isAuthRoute(currentPath) || isRedirectingToLogin) {
    return
  }

  const redirect = normalizeRedirectPath(getCurrentRouteFullPath(router))
  const query = redirect ? { redirect } : undefined

  if (router) {
    isRedirectingToLogin = true
    Promise.resolve(router.replace({ name: 'Login', query }))
      .catch(() => {
        // ignore navigation errors
      })
      .finally(() => {
        setTimeout(() => {
          isRedirectingToLogin = false
        }, 0)
      })
    return
  }

  const loginUrl = query?.redirect
    ? `/login?redirect=${encodeURIComponent(query.redirect)}`
    : '/login'
  if (typeof window !== 'undefined') {
    window.location.href = loginUrl
  }
}

function handleRequestError(error) {
  if (axios.isCancel(error)) {
    console.log('请求已取消:', error.message)
    return
  }

  if (!error.response) {
    handleNetworkError(error)
    return
  }

  handleHTTPError(error, authProvider)
}

function handleNetworkError(error) {
  if (error.code === 'ECONNABORTED') {
    ElMessage.error('请求超时，请检查网络连接')
  } else if (error.message === 'Network Error') {
    ElMessage.error('网络错误，请检查网络连接')
  } else if (error.message === 'Token expired') {
    // 在 preview 模式下，token 过期是正常现象，不需要提示用户
    const isPreviewMode = import.meta.env.MODE === 'preview' || window.location.port === '4173' || window.location.port === '4174'
    if (!isPreviewMode) {
      ElMessage.error('登录已过期，请重新登录')
    }
    return
  } else if (error.message?.includes('ERR_ABORTED')) {
    console.log('请求被中止:', error.message)
    return
  } else {
    ElMessage.error('请求失败，请稍后重试')
  }
  console.error('网络错误:', error)
}

function handleHTTPError(error, provider) {
  const { status, data } = error.response
  const message = data?.message || data?.detail || '操作失败'

  if (status >= 500) {
    ElMessage.error('服务器错误，请稍后重试')
  } else {
    handleClientError(status, message, error, provider)
  }

  console.error('API 错误:', {
    url: error.config?.url,
    method: error.config?.method,
    status,
    message,
    data: error.response?.data,
  })
}

function handleClientError(status, message, error, provider) {
  switch (status) {
  case 400:
    handleBadRequestError(message)
    return
  case 401:
    handleUnauthorizedError(message, error, provider)
    return
  case 403:
    ElMessage.error('没有权限执行此操作')
    return
  case 404:
    ElMessage.error('请求的资源不存在')
    return
  case 409:
    ElMessage.error(message || '资源冲突')
    return
  case 422:
    ElMessage.error(message || '操作失败')
    return
  case 429:
    ElMessage.error('请求过于频繁，请稍后再试')
    return
  default:
    ElMessage.error(message || '请求失败')
  }
}

function handleBadRequestError(message) {
  if (typeof message === 'object' && message !== null) {
    console.log('表单验证错误，由页面处理:', message)
    return
  }
  ElMessage.error(message || '请求参数错误')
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
    } catch (logoutError) {
      console.warn('provider.logout error:', logoutError)
    }
  }

  const router = getRouter()
  redirectToLogin(router)
}

export async function retryRequest(requestFn, options = {}) {
  const { maxRetries = 2, retryDelay = 1000, shouldRetry = null } = options

  let lastError = null

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await requestFn()
      if (attempt > 0) {
        console.log(`请求重试成功 (第${attempt}次重试)`)
      }
      return result
    } catch (error) {
      lastError = error
      const shouldRetryRequest = shouldRetry
        ? shouldRetry(error, attempt)
        : shouldRetryByDefault(error)

      if (!shouldRetryRequest || attempt === maxRetries) {
        if (attempt > 0) {
          console.error(`请求重试失败 (已重试${attempt}次)`)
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
  if (!error.response) return true
  const status = error.response.status
  return (status >= 500 && status < 600) || status === 429
}

export default service
