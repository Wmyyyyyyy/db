import axios from 'axios'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import router from '@/router'

// 创建 axios 实例
// 开发环境使用相对路径（由 Vite 代理到后端）
// 生产环境使用完整 URL（直接访问后端）
const isDevelopment = import.meta.env.MODE === 'development'
const API_BASE_URL = isDevelopment 
  ? '/api/v1'  // 开发环境：相对路径，由 Vite 代理（注意：没有尾部斜杠）
  : `${window.location.origin}/api/v1`  // 生产环境：完整 URL

// 创建 axios 实例
const service = axios.create({
  baseURL: API_BASE_URL,
  timeout: 5000
});

// 请求拦截器
service.interceptors.request.use(
  config => {
    const authStore = useAuthStore()
    
    // 检查 token 是否过期
    if (authStore.token && !authStore.checkTokenExpiry()) {
      // Token 已过期，取消请求
      ElMessage.warning('登录已过期，请重新登录')
      router.push('/login')
      return Promise.reject(new Error('Token expired'))
    }
    
    // 添加 token 到请求头
    if (authStore.token) {
      config.headers['Authorization'] = `Bearer ${authStore.token}`
    }
    
    // 添加请求 ID 用于调试和重试
    config.metadata = { startTime: Date.now() }
    
    return config
  },
  error => {
    console.error('请求配置错误:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
service.interceptors.response.use(
  response => {
    // 记录请求耗时
    if (response.config.metadata) {
      const duration = Date.now() - response.config.metadata.startTime
      if (duration > 3000) {
        console.warn(`慢请求警告: ${response.config.url} 耗时 ${duration}ms`)
      }
    }
    
    return response.data
  },
  error => {
    // 处理请求错误
    handleRequestError(error)
    return Promise.reject(error)
  }
)

/**
 * 统一错误处理函数
 * @param {Error} error - 错误对象
 */
function handleRequestError(error) {
  const authStore = useAuthStore()
  
  // 请求被取消
  if (axios.isCancel(error)) {
    console.log('请求已取消:', error.message)
    return
  }
  
  // 网络错误或超时
  if (!error.response) {
    if (error.code === 'ECONNABORTED') {
      ElMessage.error('请求超时，请检查网络连接')
    } else if (error.message === 'Network Error') {
      ElMessage.error('网络错误，请检查网络连接')
    } else if (error.message === 'Token expired') {
      // Token 过期错误已在拦截器中处理
      return
    } else {
      ElMessage.error('请求失败，请稍后重试')
    }
    console.error('网络错误:', error)
    return
  }
  
  // HTTP 错误
  const { status, data } = error.response
  const message = data?.message || data?.detail || '操作失败'
  
  switch (status) {
    case 400:
      // 请求参数错误
      ElMessage.error(message || '请求参数错误')
      break
      
    case 401:
      // 未认证或 token 无效
      ElMessage.error('登录已过期，请重新登录')
      authStore.logout()
      router.push('/login')
      break
      
    case 403:
      // 无权限
      ElMessage.error('没有权限执行此操作')
      break
      
    case 404:
      // 资源不存在
      ElMessage.error('请求的资源不存在')
      break
      
    case 409:
      // 资源冲突
      ElMessage.error(message || '资源冲突')
      break
      
    case 422:
      // 业务逻辑错误
      ElMessage.error(message || '操作失败')
      break
      
    case 429:
      // 请求过于频繁
      ElMessage.error('请求过于频繁，请稍后再试')
      break
      
    case 500:
    case 502:
    case 503:
    case 504:
      // 服务器错误
      ElMessage.error('服务器错误，请稍后重试')
      break
      
    default:
      ElMessage.error(message || '请求失败')
  }
  
  // 记录错误日志
  console.error('API 错误:', {
    url: error.config?.url,
    method: error.config?.method,
    status,
    message,
    data: error.response?.data,
  })
}

/**
 * 请求重试函数
 * @param {Function} requestFn - 请求函数
 * @param {Object} options - 重试选项
 * @returns {Promise} - 请求结果
 */
export async function retryRequest(requestFn, options = {}) {
  const {
    maxRetries = 2,           // 最大重试次数
    retryDelay = 1000,        // 重试延迟（毫秒）
    shouldRetry = null,       // 自定义重试判断函数
  } = options
  
  let lastError = null
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      // 执行请求
      const result = await requestFn()
      
      // 请求成功，返回结果
      if (attempt > 0) {
        console.log(`请求重试成功 (第 ${attempt} 次重试)`)
      }
      return result
      
    } catch (error) {
      lastError = error
      
      // 判断是否应该重试
      const shouldRetryRequest = shouldRetry 
        ? shouldRetry(error, attempt)
        : shouldRetryByDefault(error)
      
      // 如果不应该重试，或已达到最大重试次数，抛出错误
      if (!shouldRetryRequest || attempt === maxRetries) {
        if (attempt > 0) {
          console.error(`请求重试失败 (已重试 ${attempt} 次)`)
        }
        throw error
      }
      
      // 等待后重试
      console.log(`请求失败，${retryDelay}ms 后进行第 ${attempt + 1} 次重试...`)
      await new Promise(resolve => setTimeout(resolve, retryDelay))
    }
  }
  
  throw lastError
}

/**
 * 默认的重试判断逻辑
 * @param {Error} error - 错误对象
 * @returns {boolean} - 是否应该重试
 */
function shouldRetryByDefault(error) {
  // 网络错误或超时，应该重试
  if (!error.response) {
    return true
  }
  
  // 5xx 服务器错误，应该重试
  const status = error.response.status
  if (status >= 500 && status < 600) {
    return true
  }
  
  // 429 请求过于频繁，应该重试
  if (status === 429) {
    return true
  }
  
  // 其他错误不重试
  return false
}

export default service
