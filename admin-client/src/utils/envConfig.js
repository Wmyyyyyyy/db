/**
 * 环境配置工具
 * 统一处理开发环境和生产环境的差异
 */

/**
 * 获取后端服务器基础 URL
 * @returns {string} 后端服务器 URL
 */
export function getBackendBaseURL() {
  if (import.meta.env.DEV) {
    return 'http://localhost:8000'
  }

  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
  if (!apiBaseUrl) {
    console.warn('[Config] VITE_API_BASE_URL is not configured, using current origin')
    return typeof window !== 'undefined' ? window.location.origin : ''
  }

  return apiBaseUrl.replace(/\/api\/v?1?\/?$/, '').replace(/\/api\/?$/, '')
}

/**
 * 获取 API 基础 URL
 * @returns {string} API URL
 */
export function getAPIBaseURL() {
  if (import.meta.env.DEV) {
    return '/api/v1/'
  }

  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
  if (apiBaseUrl) {
    return apiBaseUrl.endsWith('/') ? apiBaseUrl : `${apiBaseUrl}/`
  }

  return '/api/v1/'
}

/**
 * 获取媒体文件基础 URL
 * @returns {string} 媒体文件 URL
 */
export function getMediaBaseURL() {
  if (import.meta.env.DEV) {
    return '/media/'
  }

  const mediaBaseUrl = import.meta.env.VITE_MEDIA_BASE_URL
  if (mediaBaseUrl) {
    return mediaBaseUrl.endsWith('/') ? mediaBaseUrl : `${mediaBaseUrl}/`
  }

  return '/media/'
}

/**
 * 将相对路径图片 URL 转换为绝对路径
 * @param {string} imageUrl - 图片 URL（可能是相对路径）
 * @returns {string} 绝对路径图片 URL
 */
export function toAbsoluteImageURL(imageUrl) {
  if (!imageUrl) {
    return ''
  }

  const cleanedUrl = String(imageUrl).trim()

  if (cleanedUrl.startsWith('http://') || cleanedUrl.startsWith('https://')) {
    return cleanedUrl
  }

  if (cleanedUrl.startsWith('data:')) {
    return cleanedUrl
  }

  const path = cleanedUrl.startsWith('/') ? cleanedUrl : `/${cleanedUrl}`

  if (import.meta.env.DEV) {
    return path
  }

  const backendBaseURL = getBackendBaseURL()
  return `${backendBaseURL}${path}`
}

/**
 * 获取 WebSocket URL
 * @returns {string} WebSocket URL
 */
export function getWebSocketURL() {
  if (import.meta.env.DEV) {
    return 'ws://localhost:8000/ws/'
  }

  const wsHost = import.meta.env.VITE_WS_HOST
  if (wsHost) {
    return `wss://${wsHost}/ws/`
  }

  const protocol =
    typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${typeof window !== 'undefined' ? window.location.host : ''}/ws/`
}

/**
 * 判断是否为开发环境
 * @returns {boolean}
 */
export function isDevelopment() {
  return import.meta.env.DEV
}

/**
 * 判断是否为生产环境
 * @returns {boolean}
 */
export function isProduction() {
  return import.meta.env.PROD
}

/**
 * 获取站点域名
 * @returns {string}
 */
export function getSiteDomain() {
  if (import.meta.env.DEV) {
    return 'http://localhost:5174'
  }

  return (
    import.meta.env.VITE_SITE_DOMAIN ||
    (typeof window !== 'undefined' ? window.location.origin : '')
  )
}

/**
 * 获取认证模式
 * @returns {string}
 */
export function getAuthMode() {
  return import.meta.env.VITE_AUTH_MODE || 'token'
}

/**
 * 获取前台网站 URL
 * @returns {string} 前台网站 URL
 */
export function getWebClientURL() {
  if (import.meta.env.DEV) {
    return 'http://localhost:5173'
  }

  return (
    import.meta.env.VITE_WEB_CLIENT_URL ||
    (typeof window !== 'undefined' ? window.location.origin : '')
  )
}

export const envConfig = {
  getBackendBaseURL,
  getAPIBaseURL,
  getMediaBaseURL,
  toAbsoluteImageURL,
  getWebSocketURL,
  isDevelopment,
  isProduction,
  getSiteDomain,
  getWebClientURL,
  getAuthMode,
}
