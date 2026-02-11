/**
 * 通用辅助函数
 * 提供常用的工具方法
 */

/**
 * 生成 UUID
 * @returns {String} UUID字符串
 */
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0
    const v = c === 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}

/**
 * 判断是否为非空字符串
 * @param {*} value - 要检查的值
 * @returns {Boolean} 是否为非空字符串
 */
function isNotEmpty(value) {
  return value !== null && value !== undefined && value !== ''
}

/**
 * 获取当前时间戳（秒）
 * @returns {Number} 时间戳
 */
function getTimestamp() {
  return Math.floor(Date.now() / 1000)
}

/**
 * 获取当前时间戳（毫秒）
 * @returns {Number} 时间戳
 */
function getTimestampMs() {
  return Date.now()
}

/**
 * 精度计算（解决 JavaScript 浮点数精度问题）
 * @param {Number} num1 - 第一个数
 * @param {String} operator - 运算符 (+, -, *, /)
 * @param {Number} num2 - 第二个数
 * @returns {Number} 计算结果
 */
function calculate(num1, operator, num2) {
  // 转换为整数计算，避免精度问题
  const getDecimalLength = (num) => {
    const str = num.toString()
    const index = str.indexOf('.')
    return index === -1 ? 0 : str.length - index - 1
  }

  const len1 = getDecimalLength(num1)
  const len2 = getDecimalLength(num2)
  const maxLen = Math.max(len1, len2)
  const multiplier = Math.pow(10, maxLen)

  const int1 = Math.round(num1 * multiplier)
  const int2 = Math.round(num2 * multiplier)

  let result
  switch (operator) {
    case '+':
      result = (int1 + int2) / multiplier
      break
    case '-':
      result = (int1 - int2) / multiplier
      break
    case '*':
      result = (int1 * int2) / (multiplier * multiplier)
      break
    case '/':
      result = int1 / int2
      break
    default:
      throw new Error('不支持的运算符')
  }

  return result
}

/**
 * 加法（精确）
 * @param {Number} num1 - 第一个数
 * @param {Number} num2 - 第二个数
 * @returns {Number} 结果
 */
function add(num1, num2) {
  return calculate(num1, '+', num2)
}

/**
 * 减法（精确）
 * @param {Number} num1 - 第一个数
 * @param {Number} num2 - 第二个数
 * @returns {Number} 结果
 */
function subtract(num1, num2) {
  return calculate(num1, '-', num2)
}

/**
 * 乘法（精确）
 * @param {Number} num1 - 第一个数
 * @param {Number} num2 - 第二个数
 * @returns {Number} 结果
 */
function multiply(num1, num2) {
  return calculate(num1, '*', num2)
}

/**
 * 除法（精确）
 * @param {Number} num1 - 第一个数
 * @param {Number} num2 - 第二个数
 * @returns {Number} 结果
 */
function divide(num1, num2) {
  return calculate(num1, '/', num2)
}

/**
 * 防抖函数
 * @param {Function} func - 要执行的函数
 * @param {Number} wait - 等待时间（毫秒）
 * @returns {Function} 防抖后的函数
 */
function debounce(func, wait = 300) {
  let timeout
  return function(...args) {
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      func.apply(this, args)
    }, wait)
  }
}

/**
 * 节流函数
 * @param {Function} func - 要执行的函数
 * @param {Number} wait - 等待时间（毫秒）
 * @returns {Function} 节流后的函数
 */
function throttle(func, wait = 300) {
  let timeout
  let previous = 0
  
  return function(...args) {
    const now = Date.now()
    const remaining = wait - (now - previous)
    
    if (remaining <= 0) {
      if (timeout) {
        clearTimeout(timeout)
        timeout = null
      }
      previous = now
      func.apply(this, args)
    } else if (!timeout) {
      timeout = setTimeout(() => {
        previous = Date.now()
        timeout = null
        func.apply(this, args)
      }, remaining)
    }
  }
}

/**
 * 深拷贝
 * @param {*} obj - 要拷贝的对象
 * @returns {*} 拷贝后的对象
 */
function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') {
    return obj
  }

  if (obj instanceof Date) {
    return new Date(obj.getTime())
  }

  if (obj instanceof Array) {
    return obj.map(item => deepClone(item))
  }

  if (obj instanceof Object) {
    const clonedObj = {}
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        clonedObj[key] = deepClone(obj[key])
      }
    }
    return clonedObj
  }
}

/**
 * 对象合并（深度合并）
 * @param {Object} target - 目标对象
 * @param {Object} source - 源对象
 * @returns {Object} 合并后的对象
 */
function deepMerge(target, source) {
  const result = deepClone(target)
  
  for (const key in source) {
    if (source.hasOwnProperty(key)) {
      if (source[key] instanceof Object && result[key] instanceof Object) {
        result[key] = deepMerge(result[key], source[key])
      } else {
        result[key] = source[key]
      }
    }
  }
  
  return result
}

/**
 * 数组去重
 * @param {Array} arr - 数组
 * @param {String} key - 对象数组的唯一键（可选）
 * @returns {Array} 去重后的数组
 */
function unique(arr, key) {
  if (!Array.isArray(arr)) return []
  
  if (key) {
    // 对象数组去重
    const seen = new Set()
    return arr.filter(item => {
      const value = item[key]
      if (seen.has(value)) {
        return false
      }
      seen.add(value)
      return true
    })
  } else {
    // 普通数组去重
    return [...new Set(arr)]
  }
}

/**
 * 数组分组
 * @param {Array} arr - 数组
 * @param {String|Function} key - 分组键或分组函数
 * @returns {Object} 分组后的对象
 */
function groupBy(arr, key) {
  if (!Array.isArray(arr)) return {}
  
  return arr.reduce((result, item) => {
    const groupKey = typeof key === 'function' ? key(item) : item[key]
    if (!result[groupKey]) {
      result[groupKey] = []
    }
    result[groupKey].push(item)
    return result
  }, {})
}

/**
 * 延迟执行
 * @param {Number} ms - 延迟时间（毫秒）
 * @returns {Promise} Promise对象
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * 重试函数
 * @param {Function} func - 要执行的函数
 * @param {Number} maxRetries - 最大重试次数
 * @param {Number} delay - 重试延迟（毫秒）
 * @returns {Promise} Promise对象
 */
async function retry(func, maxRetries = 3, delay = 1000) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await func()
    } catch (error) {
      if (i === maxRetries - 1) {
        throw error
      }
      await sleep(delay)
    }
  }
}

/**
 * 简单的内存缓存管理器
 */
class SimpleCache {
  constructor() {
    this.cache = {}
  }

  /**
   * 设置缓存
   * @param {String} key - 缓存键
   * @param {*} value - 缓存值
   * @param {Number} ttl - 过期时间（毫秒），默认5分钟
   */
  set(key, value, ttl = 5 * 60 * 1000) {
    this.cache[key] = {
      value,
      expireAt: Date.now() + ttl
    }
  }

  /**
   * 获取缓存
   * @param {String} key - 缓存键
   * @returns {*} 缓存值，如果不存在或已过期返回null
   */
  get(key) {
    const item = this.cache[key]
    if (!item) return null
    
    if (Date.now() > item.expireAt) {
      delete this.cache[key]
      return null
    }
    
    return item.value
  }

  /**
   * 删除缓存
   * @param {String} key - 缓存键
   */
  remove(key) {
    delete this.cache[key]
  }

  /**
   * 清空所有缓存
   */
  clear() {
    this.cache = {}
  }

  /**
   * 清理过期缓存
   */
  cleanup() {
    const now = Date.now()
    Object.keys(this.cache).forEach(key => {
      if (now > this.cache[key].expireAt) {
        delete this.cache[key]
      }
    })
  }
}

// 创建全局缓存实例
const globalCache = new SimpleCache()

// 定期清理过期缓存（每10分钟）
setInterval(() => {
  globalCache.cleanup()
}, 10 * 60 * 1000)

/**
 * 导出时间格式化函数（从format.js导入）
 */
const { formatRelativeTime } = require('./format')

module.exports = {
  generateUUID,
  isNotEmpty,
  getTimestamp,
  getTimestampMs,
  calculate,
  add,
  subtract,
  multiply,
  divide,
  debounce,
  throttle,
  deepClone,
  deepMerge,
  unique,
  groupBy,
  sleep,
  retry,
  SimpleCache,
  globalCache,
  formatRelativeTime
}
