/**
 * 统一错误处理工具
 * 提供一致的错误处理、日志记录和用户提示
 * @module utils/errorHandler
 */

import { ElMessage, ElNotification } from "element-plus";

/**
 * 错误级别枚举
 */
export const ErrorLevel = {
  /** 信息提示，不影响功能 */
  INFO: "info",
  /** 警告，可能影响部分功能 */
  WARNING: "warning",
  /** 错误，功能不可用 */
  ERROR: "error",
  /** 严重错误，系统异常 */
  CRITICAL: "critical",
};

/**
 * 获取用户友好的错误消息
 * @param {Error|Object} error - 错误对象
 * @param {string} defaultMessage - 默认错误消息
 * @returns {string} 用户友好的错误消息
 */
export function getUserFriendlyMessage(error, defaultMessage = "操作失败") {
  // HTTP 响应错误
  if (error.response) {
    const { status, data } = error.response;

    // 后端返回的具体错误消息
    if (data?.message) {
      return data.message;
    }

    // 根据状态码返回友好提示
    switch (status) {
      case 400:
        return "请求参数错误";
      case 401:
        return "未授权，请重新登录";
      case 403:
        return "无权访问此资源";
      case 404:
        return "请求的资源不存在";
      case 409:
        return "资源冲突，可能已存在";
      case 422:
        return "数据验证失败";
      case 500:
        return "服务器内部错误";
      case 502:
        return "网关错误";
      case 503:
        return "服务暂时不可用";
      default:
        return `请求失败 (${status})`;
    }
  }

  // 网络错误
  if (error.message?.includes("Network Error")) {
    return "网络连接失败，请检查网络";
  }

  // 超时错误
  if (error.message?.includes("timeout")) {
    return "请求超时，请重试";
  }

  // 已有消息则返回，否则使用默认消息
  return error.message || defaultMessage;
}

/**
 * 记录错误日志
 * @param {Error|Object} error - 错误对象
 * @param {string} context - 错误发生的上下文
 * @param {ErrorLevel} level - 错误级别
 */
export function logError(error, context = "", level = ErrorLevel.ERROR) {
  const timestamp = new Date().toISOString();
  const errorInfo = {
    timestamp,
    level,
    context,
    message: error.message || String(error),
    stack: error.stack,
    response: error.response?.data,
    status: error.response?.status,
  };

  // 生产环境只记录错误级别以上的日志
  if (import.meta.env.PROD && level === ErrorLevel.INFO) {
    return;
  }

  console.error(`[${level.toUpperCase()}] ${context}:`, errorInfo);

  // 在开发环境下，打印完整堆栈
  if (import.meta.env.DEV && error.stack) {
    console.error(error.stack);
  }
}

/**
 * 显示错误提示消息
 * @param {string} message - 错误消息
 * @param {ErrorLevel} level - 错误级别
 * @param {Object} options - 配置选项
 */
export function showError(message, level = ErrorLevel.ERROR, options = {}) {
  const {
    duration = 3000,
    showClose = true,
    position = "top-right",
    ...restOptions
  } = options;

  switch (level) {
    case ErrorLevel.INFO:
      ElMessage.info({ message, duration, showClose, ...restOptions });
      break;

    case ErrorLevel.WARNING:
      ElMessage.warning({ message, duration, showClose, ...restOptions });
      break;

    case ErrorLevel.CRITICAL:
      // 严重错误使用 Notification 显示
      ElNotification.error({
        title: "系统错误",
        message,
        duration: 5000,
        position,
        ...restOptions,
      });
      break;

    case ErrorLevel.ERROR:
    default:
      ElMessage.error({ message, duration, showClose, ...restOptions });
      break;
  }
}

/**
 * 统一错误处理器
 * @param {Error|Object} error - 错误对象
 * @param {Object} options - 配置选项
 * @param {string} options.context - 错误发生的上下文
 * @param {string} options.defaultMessage - 默认错误消息
 * @param {boolean} options.showMessage - 是否显示错误消息
 * @param {boolean} options.logError - 是否记录错误日志
 * @param {ErrorLevel} options.level - 错误级别
 * @returns {string} 错误消息
 */
export function handleError(error, options = {}) {
  const {
    context = "未知操作",
    defaultMessage = "操作失败",
    showMessage = true,
    logError: shouldLog = true,
    level = ErrorLevel.ERROR,
  } = options;

  // 获取用户友好的错误消息
  const userMessage = getUserFriendlyMessage(error, defaultMessage);

  // 记录错误日志
  if (shouldLog) {
    logError(error, context, level);
  }

  // 显示错误消息
  if (showMessage) {
    showError(userMessage, level);
  }

  return userMessage;
}

/**
 * 创建异步函数的错误包装器
 * @template T
 * @param {Function} fn - 异步函数
 * @param {Object} options - 错误处理选项
 * @returns {Promise<T|null>} 函数结果或 null（失败时）
 */
export async function withErrorHandling(fn, options = {}) {
  try {
    return await fn();
  } catch (error) {
    handleError(error, options);
    return null;
  }
}

/**
 * 创建重试包装器
 * @template T
 * @param {Function} fn - 异步函数
 * @param {Object} options - 重试配置
 * @param {number} options.maxRetries - 最大重试次数
 * @param {number} options.delay - 重试延迟（毫秒）
 * @param {Function} options.onRetry - 重试回调
 * @returns {Promise<T>} 函数结果
 */
export async function withRetry(fn, options = {}) {
  const {
    maxRetries = 3,
    delay = 1000,
    onRetry,
  } = options;

  let lastError;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      // 如果是最后一次尝试，直接抛出错误
      if (attempt === maxRetries) {
        break;
      }

      // 调用重试回调
      if (onRetry) {
        onRetry({ attempt, error, maxRetries });
      }

      // 等待一段时间后重试
      await new Promise((resolve) => setTimeout(resolve, delay * attempt));
    }
  }

  throw lastError;
}

/**
 * 验证错误处理器
 * @param {Object} errors - 验证错误对象
 * @returns {void}
 */
export function handleValidationError(errors) {
  if (!errors) return;

  // 提取第一个错误消息
  const firstError = Object.values(errors)[0];
  const message = Array.isArray(firstError) ? firstError[0] : firstError;

  if (message) {
    showError(message, ErrorLevel.WARNING);
  }
}

/**
 * 批量错误处理器
 * @param {Array<Promise>} promises - Promise 数组
 * @param {Object} options - 错误处理选项
 * @returns {Promise<Array>} 结果数组，失败的项目为 null
 */
export async function handleBatchErrors(promises, options = {}) {
  const results = await Promise.allSettled(promises);

  return results.map((result, index) => {
    if (result.status === "fulfilled") {
      return result.value;
    }

    // 处理失败的 Promise
    const error = result.reason;
    const context = options.context || `批量操作 #${index}`;
    handleError(error, { ...options, context });

    return null;
  });
}

export default {
  ErrorLevel,
  getUserFriendlyMessage,
  logError,
  showError,
  handleError,
  withErrorHandling,
  withRetry,
  handleValidationError,
  handleBatchErrors,
};
