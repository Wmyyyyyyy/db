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
    url.includes('/auth/login') ||
    url.includes('/auth/register') ||
    url.includes('/auth/send-verification-code') ||
    url.includes('/auth/reset-password') ||
    url.includes('/password-policy/')
  )
}

function needsDirectAuthHeader(config) {
  const url = String(config?.url || '')
  return url.includes('/auth/refresh') || url.includes('/auth/logout')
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

  if (import.meta.env.VITE_AUTH_BYPASS === 'true') {
    return
  }

  const token = needsDirectAuthHeader(config)
    ? getProviderToken(authProvider)
    : await resolveProviderToken(authProvider)

  if (!token) {
    return
  }

  if (!needsDirectAuthHeader(config) && !isTokenValid(authProvider, token)) {
    throw new Error('Token expired')
  }

  attachAuthorization(config, token)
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
    console.error('Request config error:', error)
    return Promise.reject(error)
  }
)

service.interceptors.response.use(
  response => {
    if (response.config.metadata) {
      const duration = Date.now() - response.config.metadata.startTime
      if (duration > 3000) {
        console.warn(`Slow request: ${response.config.url} took ${duration}ms`)
      }
    }
    return response.data
  },
  error => {
    handleRequestError(error)
    return Promise.reject(error)
  }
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
    console.log('Request canceled:', error.message)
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
    if (import.meta.env.VITE_AUTH_BYPASS !== 'true') {
      ElMessage.error('登录已过期，请重新登录')
    }
    return
  } else if (error.message?.includes('ERR_ABORTED')) {
    console.log('Request aborted:', error.message)
    return
  } else {
    ElMessage.error('请求失败，请稍后重试')
  }
  console.error('Network error:', error)
}

function handleHTTPError(error, provider) {
  const { status, data } = error.response
  const message = data?.message || data?.detail || '操作失败'

  if (status >= 500) {
    ElMessage.error('服务器错误，请稍后重试')
  } else {
    handleClientError(status, message, error, provider)
  }

  console.error('API error:', {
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
    console.log('Form validation error:', message)
    return
  }
  ElMessage.error(message || '请求参数错误')
}

function handleUnauthorizedError(message, error, provider) {
  const url = String(error.config?.url || '')

  if (url.includes('/auth/login')) {
    ElMessage.error(message || '用户名或密码错误')
    return
  }

  if (url.includes('/auth/logout')) {
    return
  }

  ElMessage.error('登录已过期，请重新登录')

  if (provider && typeof provider.logout === 'function') {
    try {
      provider.logout({ remote: false })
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
        console.log(`Request retry succeeded (attempt ${attempt})`)
      }
      return result
    } catch (error) {
      lastError = error
      const shouldRetryRequest = shouldRetry
        ? shouldRetry(error, attempt)
        : shouldRetryByDefault(error)

      if (!shouldRetryRequest || attempt === maxRetries) {
        if (attempt > 0) {
          console.error(`Request retry failed after ${attempt} retries`)
        }
        throw error
      }

      console.log(`Request failed, retrying in ${retryDelay}ms (attempt ${attempt + 1})...`)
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
