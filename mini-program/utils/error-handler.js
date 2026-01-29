/**
 * 错误处理工具
 * 提供统一的错误处理和用户提示
 */

/**
 * 错误类型枚举
 */
const ErrorType = {
  NETWORK: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
  AUTH: 'AUTH_ERROR',
  PERMISSION: 'PERMISSION_ERROR',
  VALIDATION: 'VALIDATION_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  SERVER: 'SERVER_ERROR',
  UNKNOWN: 'UNKNOWN_ERROR'
}

/**
 * 根据错误响应判断错误类型
 * @param {Object} error - 错误对象
 * @returns {String} 错误类型
 */
function getErrorType(error) {
  // 网络错误
  if (!error || error.errMsg) {
    if (error.errMsg && error.errMsg.includes('timeout')) {
      return ErrorType.TIMEOUT
    }
    if (error.errMsg && (error.errMsg.includes('fail') || error.errMsg.includes('network'))) {
      return ErrorType.NETWORK
    }
  }
  
  // HTTP状态码错误
  if (error.statusCode) {
    if (error.statusCode === 401) {
      return ErrorType.AUTH
    }
    if (error.statusCode === 403) {
      return ErrorType.PERMISSION
    }
    if (error.statusCode === 404) {
      return ErrorType.NOT_FOUND
    }
    if (error.statusCode === 400 || error.statusCode === 422) {
      return ErrorType.VALIDATION
    }
    if (error.statusCode >= 500) {
      return ErrorType.SERVER
    }
  }
  
  // 业务错误码
  if (error.code) {
    if (error.code === 401) {
      return ErrorType.AUTH
    }
    if (error.code === 403) {
      return ErrorType.PERMISSION
    }
    if (error.code === 404) {
      return ErrorType.NOT_FOUND
    }
    if (error.code === 400 || error.code === 422) {
      return ErrorType.VALIDATION
    }
    if (error.code >= 500) {
      return ErrorType.SERVER
    }
  }
  
  return ErrorType.UNKNOWN
}

/**
 * 获取友好的错误提示消息
 * @param {Object} error - 错误对象
 * @param {String} defaultMessage - 默认消息
 * @returns {String} 错误提示消息
 */
function getErrorMessage(error, defaultMessage = '操作失败') {
  const errorType = getErrorType(error)
  
  // 优先使用服务器返回的错误消息
  if (error && error.message) {
    return error.message
  }
  
  // 根据错误类型返回友好提示
  switch (errorType) {
    case ErrorType.NETWORK:
      return '网络连接失败，请检查网络设置'
    
    case ErrorType.TIMEOUT:
      return '请求超时，请稍后重试'
    
    case ErrorType.AUTH:
      return '登录已过期，请重新登录'
    
    case ErrorType.PERMISSION:
      return '您没有权限执行此操作'
    
    case ErrorType.NOT_FOUND:
      return '请求的资源不存在'
    
    case ErrorType.VALIDATION:
      return error.message || '输入信息有误，请检查后重试'
    
    case ErrorType.SERVER:
      return '服务器繁忙，请稍后重试'
    
    default:
      return defaultMessage
  }
}

/**
 * 显示错误提示
 * @param {Object} error - 错误对象
 * @param {String} defaultMessage - 默认消息
 * @param {Number} duration - 显示时长（毫秒）
 */
function showError(error, defaultMessage = '操作失败', duration = 2000) {
  const message = getErrorMessage(error, defaultMessage)
  
  wx.showToast({
    title: message,
    icon: 'none',
    duration: duration
  })
}

/**
 * 处理认证错误（跳转到登录页）
 * @param {String} message - 提示消息
 */
function handleAuthError(message = '请先登录') {
  wx.showToast({
    title: message,
    icon: 'none',
    duration: 1500
  })
  
  setTimeout(() => {
    wx.navigateTo({
      url: '/pages/auth/login/login'
    })
  }, 1500)
}

/**
 * 处理权限错误
 * @param {String} message - 提示消息
 */
function handlePermissionError(message = '您没有权限执行此操作') {
  wx.showToast({
    title: message,
    icon: 'none',
    duration: 2000
  })
}

/**
 * 处理网络错误（提供重试选项）
 * @param {Function} retryCallback - 重试回调函数
 * @param {String} message - 提示消息
 */
function handleNetworkError(retryCallback, message = '网络连接失败') {
  wx.showModal({
    title: '网络错误',
    content: message + '，是否重试？',
    confirmText: '重试',
    cancelText: '取消',
    success: (res) => {
      if (res.confirm && retryCallback) {
        retryCallback()
      }
    }
  })
}

/**
 * 统一错误处理函数
 * @param {Object} error - 错误对象
 * @param {Object} options - 配置选项
 * @param {String} options.defaultMessage - 默认错误消息
 * @param {Function} options.onAuth - 认证错误回调
 * @param {Function} options.onPermission - 权限错误回调
 * @param {Function} options.onRetry - 网络错误重试回调
 * @param {Boolean} options.showToast - 是否显示Toast提示
 */
function handleError(error, options = {}) {
  const {
    defaultMessage = '操作失败',
    onAuth,
    onPermission,
    onRetry,
    showToast = true
  } = options
  
  const errorType = getErrorType(error)
  
  console.error('错误详情:', error)
  
  switch (errorType) {
    case ErrorType.AUTH:
      if (onAuth) {
        onAuth(error)
      } else {
        handleAuthError(getErrorMessage(error, '登录已过期'))
      }
      break
    
    case ErrorType.PERMISSION:
      if (onPermission) {
        onPermission(error)
      } else {
        handlePermissionError(getErrorMessage(error, '您没有权限执行此操作'))
      }
      break
    
    case ErrorType.NETWORK:
    case ErrorType.TIMEOUT:
      if (onRetry) {
        handleNetworkError(onRetry, getErrorMessage(error, '网络连接失败'))
      } else if (showToast) {
        showError(error, defaultMessage)
      }
      break
    
    default:
      if (showToast) {
        showError(error, defaultMessage)
      }
      break
  }
}

module.exports = {
  ErrorType,
  getErrorType,
  getErrorMessage,
  showError,
  handleAuthError,
  handlePermissionError,
  handleNetworkError,
  handleError
}
