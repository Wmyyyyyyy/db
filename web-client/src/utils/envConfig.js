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
  if (!imageUrl) return ''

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

  const protocol = typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'wss:' : 'ws:'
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
    return 'http://localhost:5173'
  }

  return import.meta.env.VITE_SITE_DOMAIN || (typeof window !== 'undefined' ? window.location.origin : '')
}

/**
 * 验证环境配置
 * @returns {Object} 验证结果
 */
export function validateEnvironmentConfig() { // eslint-disable-line complexity
  const warnings = []
  const errors = []
  const isProd = isProduction()
  const isDev = isDevelopment()

  // 生产环境检查
  if (isProd) {
    if (!import.meta.env.VITE_API_BASE_URL) {
      errors.push('生产环境必须配置 VITE_API_BASE_URL')
    } else if (!import.meta.env.VITE_API_BASE_URL.startsWith('https://')) {
      warnings.push('生产环境建议使用 HTTPS 协议的 VITE_API_BASE_URL')
    }

    if (!import.meta.env.VITE_MEDIA_BASE_URL) {
      warnings.push('未配置 VITE_MEDIA_BASE_URL，将使用默认路径 /media/')
    }

    if (!import.meta.env.VITE_SITE_DOMAIN) {
      warnings.push('建议配置 VITE_SITE_DOMAIN 用于 SEO 和分享')
    }
  }

  // 开发环境检查
  if (isDev) {
    if (import.meta.env.VITE_API_BASE_URL && !import.meta.env.VITE_API_BASE_URL.includes('localhost')) {
      warnings.push('开发环境建议使用 localhost 作为 API 地址')
    }
  }

  // 通用检查
  if (!import.meta.env.VITE_WS_HOST && isProd) {
    warnings.push('未配置 VITE_WS_HOST，WebSocket 可能无法连接')
  }

  // 输出日志
  if (warnings.length > 0 || errors.length > 0) {
    console.groupCollapsed?.('[EnvConfig] 环境配置检查')
    
    if (errors.length > 0) {
      console.error('[EnvConfig] 错误:', errors)
    }
    
    if (warnings.length > 0) {
      console.warn('[EnvConfig] 警告:', warnings)
    }
    
    console.log('[EnvConfig] 当前配置:', {
      NODE_ENV: import.meta.env.MODE,
      VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL ? '✓ 已配置' : '✗ 未配置',
      VITE_MEDIA_BASE_URL: import.meta.env.VITE_MEDIA_BASE_URL ? '✓ 已配置' : '✗ 未配置',
      VITE_SITE_DOMAIN: import.meta.env.VITE_SITE_DOMAIN ? '✓ 已配置' : '✗ 未配置',
      VITE_WS_HOST: import.meta.env.VITE_WS_HOST ? '✓ 已配置' : '✗ 未配置',
    })
    
    console.groupEnd?.()
  }

  return {
    valid: errors.length === 0,
    warnings,
    errors,
  }
}

/**
 * 初始化环境配置（在应用启动时调用）
 */
export function initEnvConfig() {
  const result = validateEnvironmentConfig()
  
  if (!result.valid) {
    console.error('[EnvConfig] 环境配置验证失败，请检查控制台错误信息')
  }
  
  return result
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
  validateEnvironmentConfig,
  initEnvConfig,
}
