/**
 * 用户友好的错误处理工具
 *
 * 提供易于理解的错误提示和解决方案建议
 */

import { ElMessage, ElMessageBox } from 'element-plus'

const ERROR_CONFIG = {
  'init-failed': {
    title: '编辑器初始化失败',
    icon: '⚠️',
    message: error =>
      `编辑器加载遇到问题，可能是网络加载问题。\n\n建议您：\n1️⃣ 检查网络连接\n2️⃣ 清除浏览器缓存\n3️⃣ 刷新页面重试\n\n错误详情：${error?.message || '未知错误'}`,
    type: 'warning',
    showRetry: true,
  },
  'upload-failed': {
    title: '图片上传失败',
    icon: '📷',
    message: error =>
      `图片上传遇到问题：${error?.message || '未知错误'}\n\n建议您：\n1️⃣ 检查图片大小（不超过 5MB）\n2️⃣ 确认图片格式（支持 JPG/PNG/GIF）\n3️⃣ 检查网络连接`,
    type: 'error',
    showRetry: true,
  },
  'format-failed': {
    title: '排版失败',
    icon: '📝',
    message: error =>
      `排版过程中遇到错误：${error?.message || '未知错误'}\n\n建议您：\n1️⃣ 分段进行排版\n2️⃣ 检查是否包含特殊字符\n3️⃣ 刷新页面后重试`,
    type: 'warning',
    showRetry: true,
  },
  'content-too-large': {
    title: '内容超出限制',
    icon: '📄',
    message: () =>
      '内容已接近或超过最大字符限制（50000 字符）。\n\n建议您：\n1️⃣ 分段保存内容\n2️⃣ 删除不必要的部分\n3️⃣ 联系管理员提升限制',
    type: 'warning',
    showRetry: false,
  },
  'network-error': {
    title: '网络连接失败',
    icon: '🌐',
    message: error =>
      `网络连接出现问题：${error?.message || '无法连接到服务器'}\n\n建议您：\n1️⃣ 检查网络连接\n2️⃣ 确认服务器状态\n3️⃣ 稍后重试`,
    type: 'error',
    showRetry: true,
  },
}

/**
 * 显示友好的错误提示
 * @param {string} errorType - 错误类型
 * @param {Error} error - 错误对象
 * @param {Object} options - 选项
 * @param {Function} options.onRetry - 重试回调
 * @param {Function} options.onCancel - 取消回调
 */
export function showFriendlyError(errorType, error, options = {}) {
  const config = ERROR_CONFIG[errorType] || {
    title: '发生错误',
    icon: '❌',
    message: error => `发生未知错误：${error?.message || '请稍后重试'}`,
    type: 'error',
    showRetry: false,
  }

  const message = config.message(error)

  if (config.showRetry && options.onRetry) {
    ElMessageBox.confirm(message, `${config.icon} ${config.title}`, {
      confirmButtonText: '重试',
      cancelButtonText: '取消',
      type: config.type,
      dangerouslyUseHTMLString: false,
    })
      .then(() => {
        options.onRetry()
      })
      .catch(() => {
        if (options.onCancel) {
          options.onCancel()
        }
      })
  } else {
    ElMessage({
      message: message.replace(/\n/g, ' '),
      type: config.type,
      duration: 5000,
      showClose: true,
      grouping: true,
    })
  }
}

/**
 * 显示成功提示
 * @param {string} message - 提示信息
 * @param {Object} options - 选项
 */
export function showSuccess(message, options = {}) {
  ElMessage({
    message,
    type: 'success',
    duration: options.duration || 3000,
    showClose: true,
    grouping: true,
  })
}

/**
 * 显示警告提示
 * @param {string} message - 提示信息
 * @param {Object} options - 选项
 */
export function showWarning(message, options = {}) {
  ElMessage({
    message,
    type: 'warning',
    duration: options.duration || 4000,
    showClose: true,
    grouping: true,
  })
}

/**
 * 显示加载提示
 * @param {string} message - 提示信息
 * @returns {Object} 关闭提示的函数
 */
export function showLoading(message) {
  return ElMessage({
    message,
    type: 'info',
    duration: 0,
    icon: '⏳',
  })
}

/**
 * 检查错误类型
 * @param {Error} error - 错误对象
 * @returns {string} 错误类型
 */
export function getErrorType(error) {
  const message = error?.message || ''
  const lowerMessage = message.toLowerCase()

  if (lowerMessage.includes('network') || lowerMessage.includes('timeout')) {
    return 'network-error'
  }

  if (lowerMessage.includes('upload') || lowerMessage.includes('image')) {
    return 'upload-failed'
  }

  if (lowerMessage.includes('format') || message.includes('排版')) {
    return 'format-failed'
  }

  if (lowerMessage.includes('init') || message.includes('初始化')) {
    return 'init-failed'
  }

  if (lowerMessage.includes('limit') || message.includes('限制')) {
    return 'content-too-large'
  }

  return 'unknown'
}

/**
 * 统一的错误处理装饰器
 * @param {string} errorType - 错误类型
 * @param {Object} options - 选项
 */
export function withErrorHandling(errorType, options = {}) {
  return function (target, propertyKey, descriptor) {
    const originalMethod = descriptor.value

    descriptor.value = async function (...args) {
      try {
        return await originalMethod.apply(this, args)
      } catch (error) {
        const type = options.errorType || errorType
        showFriendlyError(type, error, {
          onRetry: options.onRetry ? () => originalMethod.apply(this, args) : undefined,
          onCancel: options.onCancel,
        })
        throw error
      }
    }

    return descriptor
  }
}
