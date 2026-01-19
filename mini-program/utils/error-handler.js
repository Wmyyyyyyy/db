/**
 * 错误处理工具
 * 统一处理各种错误情况
 */

/**
 * 错误类型
 */
const ErrorType = {
  NETWORK: 'network',           // 网络错误
  AUTH: 'auth',                 // 认证错误
  VALIDATION: 'validation',     // 验证错误
  PERMISSION: 'permission',     // 权限错误
  NOT_FOUND: 'not_found',       // 资源不存在
  SERVER: 'server',             // 服务器错误
  UNKNOWN: 'unknown'            // 未知错误
}

/**
 * 错误消息映射
 */
const ErrorMessages = {
  [ErrorType.NETWORK]: '网络连接失败，请检查网络设置',
  [ErrorType.AUTH]: '登录已过期，请重新登录',
  [ErrorType.VALIDATION]: '输入信息有误，请检查后重试',
  [ErrorType.PERMISSION]: '您没有权限执行此操作',
  [ErrorType.NOT_FOUND]: '请求的内容不存在',
  [ErrorType.SERVER]: '服务器繁忙，请稍后重试',
  [ErrorType.UNKNOWN]: '操作失败，请重试'
}

/**
 * 根据响应判断错误类型
 * @param {Object} response - API响应
 * @returns {String} 错误类型
 */
function getErrorType(response) {
  if (!response) {
    return ErrorType.NETWORK
  }

  const code = response.code || response.statusCode

  if (code === 401) {
    return ErrorType.AUTH
  } else if (code === 403) {
    return ErrorType.PERMISSION
  } else if (code === 404) {
    return ErrorType.NOT_FOUND
  } else if (code === 400 || code === 422) {
    return ErrorType.VALIDATION
  } else if (code >= 500) {
    return ErrorType.SERVER
  }

  return ErrorType.UNKNOWN
}

/**
 * 获取错误消息
 * @param {Object} response - API响应
 * @returns {String} 错误消息
 */
function getErrorMessage(response) {
  // 如果响应中有具体的错误消息，优先使用
  if (response && response.message) {
    return response.message
  }

  // 否则根据错误类型返回默认消息
  const errorType = getErrorType(response)
  return ErrorMessages[errorType]
}

/**
 * 处理互动操作错误
 * @param {Object} options - 配置选项
 * @param {String} options.action - 操作类型 (like, collect, comment)
 * @param {Object} options.response - API响应
 * @param {Object} options.originalState - 原始状态（用于回滚）
 * @param {Function} options.onRestore - 状态恢复回调
 */
function handleInteractionError(options) {
  const { action, response, originalState, onRestore } = options

  const actionText = {
    'like': '点赞',
    'collect': '收藏',
    'comment': '评论',
    'follow': '关注'
  }

  const errorType = getErrorType(response)
  const errorMessage = getErrorMessage(response)

  // 显示错误提示
  wx.showToast({
    title: `${actionText[action] || '操作'}失败`,
    icon: 'none',
    duration: 2000
  })

  // 如果有原始状态，恢复状态
  if (originalState && onRestore) {
    setTimeout(() => {
      onRestore(originalState)
    }, 100)
  }

  // 特殊错误处理
  if (errorType === ErrorType.AUTH) {
    // 认证错误，引导重新登录
    setTimeout(() => {
      wx.showModal({
        title: '登录已过期',
        content: '您的登录已过期，请重新登录',
        confirmText: '去登录',
        cancelText: '取消',
        success: (res) => {
          if (res.confirm) {
            const currentPage = getCurrentPages().pop()
            const redirectUrl = currentPage ? currentPage.route : ''
            wx.navigateTo({
              url: `/pages/auth/login?redirect=${encodeURIComponent(redirectUrl)}`
            })
          }
        }
      })
    }, 2000)
  }

  // 记录错误日志
  console.error(`互动操作失败 [${action}]:`, {
    errorType,
    errorMessage,
    response
  })
}

/**
 * 处理网络请求错误
 * @param {Error} error - 错误对象
 * @param {Object} options - 配置选项
 * @param {Boolean} options.showToast - 是否显示提示（默认true）
 * @param {String} options.customMessage - 自定义错误消息
 */
function handleNetworkError(error, options = {}) {
  const { showToast = true, customMessage } = options

  const message = customMessage || '网络请求失败，请检查网络连接'

  if (showToast) {
    wx.showToast({
      title: message,
      icon: 'none',
      duration: 2000
    })
  }

  console.error('网络请求错误:', error)
}

/**
 * 处理表单验证错误
 * @param {Object} errors - 字段错误对象
 * @returns {String} 第一个错误消息
 */
function handleValidationError(errors) {
  if (!errors || typeof errors !== 'object') {
    return '输入信息有误'
  }

  // 获取第一个错误消息
  const firstField = Object.keys(errors)[0]
  const firstError = errors[firstField]

  if (Array.isArray(firstError) && firstError.length > 0) {
    return firstError[0]
  } else if (typeof firstError === 'string') {
    return firstError
  }

  return '输入信息有误'
}

/**
 * 创建错误重试处理器
 * @param {Function} retryFn - 重试函数
 * @param {Object} options - 配置选项
 * @param {Number} options.maxRetries - 最大重试次数（默认3）
 * @param {Number} options.retryDelay - 重试延迟（毫秒，默认1000）
 * @returns {Function} 重试处理器
 */
function createRetryHandler(retryFn, options = {}) {
  const { maxRetries = 3, retryDelay = 1000 } = options
  let retryCount = 0

  return async function retry(...args) {
    try {
      return await retryFn(...args)
    } catch (error) {
      retryCount++

      if (retryCount < maxRetries) {
        console.log(`重试 ${retryCount}/${maxRetries}...`)
        
        // 延迟后重试
        await new Promise(resolve => setTimeout(resolve, retryDelay))
        return retry(...args)
      } else {
        // 达到最大重试次数
        console.error('达到最大重试次数:', error)
        throw error
      }
    }
  }
}

/**
 * 安全执行异步操作（带错误处理）
 * @param {Function} asyncFn - 异步函数
 * @param {Object} options - 配置选项
 * @param {String} options.errorMessage - 错误提示消息
 * @param {Function} options.onError - 错误回调
 * @param {Boolean} options.showLoading - 是否显示加载提示
 * @returns {Promise}
 */
async function safeAsync(asyncFn, options = {}) {
  const {
    errorMessage = '操作失败',
    onError,
    showLoading = false
  } = options

  if (showLoading) {
    wx.showLoading({ title: '加载中...' })
  }

  try {
    const result = await asyncFn()
    return { success: true, data: result }
  } catch (error) {
    console.error('异步操作失败:', error)

    wx.showToast({
      title: errorMessage,
      icon: 'none'
    })

    if (onError) {
      onError(error)
    }

    return { success: false, error }
  } finally {
    if (showLoading) {
      wx.hideLoading()
    }
  }
}

module.exports = {
  ErrorType,
  ErrorMessages,
  getErrorType,
  getErrorMessage,
  handleInteractionError,
  handleNetworkError,
  handleValidationError,
  createRetryHandler,
  safeAsync
}
