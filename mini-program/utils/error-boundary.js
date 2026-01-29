/**
 * 错误边界工具
 * 提供统一的错误处理和边界保护
 */

/**
 * 错误边界类
 * 用于包装函数，提供错误捕获和处理
 */
class ErrorBoundary {
  /**
   * 包装异步函数，添加错误边界
   * @param {Function} fn - 要包装的函数
   * @param {Object} options - 配置选项
   * @param {String} options.context - 错误上下文（用于日志）
   * @param {String} options.defaultMessage - 默认错误消息
   * @param {Boolean} options.showToast - 是否显示Toast提示
   * @param {Function} options.onError - 自定义错误处理函数
   * @param {Function} options.onRetry - 重试函数
   * @param {*} options.fallbackValue - 失败时的降级返回值
   * @returns {Function} 包装后的函数
   */
  static wrap(fn, options = {}) {
    const {
      context = 'Unknown',
      defaultMessage = '操作失败',
      showToast = true,
      onError = null,
      onRetry = null,
      fallbackValue = null
    } = options

    return async function(...args) {
      try {
        return await fn.apply(this, args)
      } catch (error) {
        // 记录错误日志
        console.error(`[ErrorBoundary] ${context}:`, error)
        console.error('Error stack:', error.stack)
        console.error('Error details:', {
          message: error.message,
          name: error.name,
          args: args
        })

        // 调用自定义错误处理
        if (onError) {
          try {
            onError(error, args)
          } catch (handlerError) {
            console.error('[ErrorBoundary] Error in custom error handler:', handlerError)
          }
        }

        // 显示用户友好的错误提示
        if (showToast) {
          const errorMessage = error.message || defaultMessage
          wx.showToast({
            title: errorMessage.length > 20 ? defaultMessage : errorMessage,
            icon: 'none',
            duration: 2000
          })
        }

        // 如果提供了重试函数，显示重试选项
        if (onRetry) {
          setTimeout(() => {
            wx.showModal({
              title: '操作失败',
              content: '是否重试？',
              confirmText: '重试',
              cancelText: '取消',
              success: (res) => {
                if (res.confirm) {
                  onRetry()
                }
              }
            })
          }, 2000)
        }

        // 返回降级值
        return fallbackValue
      }
    }
  }

  /**
   * 包装页面生命周期方法
   * @param {Object} page - 页面对象
   * @param {Array} methods - 要包装的方法名数组
   */
  static wrapPageMethods(page, methods = ['onLoad', 'onShow', 'onReady']) {
    methods.forEach(method => {
      if (page[method]) {
        const originalMethod = page[method]
        page[method] = this.wrap(originalMethod, {
          context: `Page.${method}`,
          defaultMessage: '页面加载失败',
          showToast: false // 页面生命周期错误不显示Toast
        })
      }
    })
  }

  /**
   * 包装组件生命周期方法
   * @param {Object} component - 组件对象
   * @param {Array} methods - 要包装的方法名数组
   */
  static wrapComponentMethods(component, methods = ['attached', 'ready']) {
    if (component.lifetimes) {
      methods.forEach(method => {
        if (component.lifetimes[method]) {
          const originalMethod = component.lifetimes[method]
          component.lifetimes[method] = this.wrap(originalMethod, {
            context: `Component.${method}`,
            defaultMessage: '组件加载失败',
            showToast: false
          })
        }
      })
    }
  }
}

/**
 * 全局错误监听器
 * 捕获未被处理的错误
 */
function setupGlobalErrorHandler() {
  // 监听小程序错误
  wx.onError((error) => {
    console.error('[Global Error Handler]:', error)
    
    // 记录错误信息
    try {
      const errorLog = {
        message: error,
        timestamp: new Date().toISOString(),
        userAgent: wx.getSystemInfoSync()
      }
      
      // 可以在这里上报错误到服务器
      console.log('Error log:', errorLog)
    } catch (logError) {
      console.error('Failed to log error:', logError)
    }
  })

  // 监听未处理的Promise拒绝
  wx.onUnhandledRejection((res) => {
    console.error('[Unhandled Promise Rejection]:', res.reason)
    console.error('Promise:', res.promise)
    
    // 记录错误信息
    try {
      const errorLog = {
        reason: res.reason,
        promise: res.promise,
        timestamp: new Date().toISOString()
      }
      
      console.log('Unhandled rejection log:', errorLog)
    } catch (logError) {
      console.error('Failed to log rejection:', logError)
    }
  })
}

/**
 * 安全执行函数
 * 简化版的错误边界，用于快速包装
 * @param {Function} fn - 要执行的函数
 * @param {*} fallbackValue - 失败时的返回值
 * @returns {*} 函数执行结果或降级值
 */
async function safeExecute(fn, fallbackValue = null) {
  try {
    return await fn()
  } catch (error) {
    console.error('[SafeExecute] Error:', error)
    return fallbackValue
  }
}

/**
 * 重试执行函数
 * @param {Function} fn - 要执行的函数
 * @param {Number} maxRetries - 最大重试次数
 * @param {Number} delay - 重试延迟（毫秒）
 * @returns {*} 函数执行结果
 */
async function retryExecute(fn, maxRetries = 3, delay = 1000) {
  let lastError
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
      console.warn(`[RetryExecute] Attempt ${i + 1} failed:`, error)
      
      if (i < maxRetries - 1) {
        // 等待后重试
        await new Promise(resolve => setTimeout(resolve, delay))
      }
    }
  }
  
  // 所有重试都失败
  throw lastError
}

module.exports = {
  ErrorBoundary,
  setupGlobalErrorHandler,
  safeExecute,
  retryExecute
}
