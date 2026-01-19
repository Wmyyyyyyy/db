/**
 * 性能优化工具
 * 提供防抖、节流、性能监控等功能
 */

/**
 * 防抖函数
 * @param {Function} func - 要执行的函数
 * @param {Number} wait - 等待时间（毫秒）
 * @param {Boolean} immediate - 是否立即执行
 * @returns {Function} 防抖后的函数
 */
function debounce(func, wait = 300, immediate = false) {
  let timeout
  
  return function(...args) {
    const context = this
    
    const later = function() {
      timeout = null
      if (!immediate) {
        func.apply(context, args)
      }
    }
    
    const callNow = immediate && !timeout
    
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
    
    if (callNow) {
      func.apply(context, args)
    }
  }
}

/**
 * 节流函数
 * @param {Function} func - 要执行的函数
 * @param {Number} wait - 等待时间（毫秒）
 * @param {Object} options - 配置选项
 * @returns {Function} 节流后的函数
 */
function throttle(func, wait = 300, options = {}) {
  let timeout, context, args, result
  let previous = 0
  
  const later = function() {
    previous = options.leading === false ? 0 : Date.now()
    timeout = null
    result = func.apply(context, args)
    if (!timeout) context = args = null
  }
  
  return function(...params) {
    const now = Date.now()
    if (!previous && options.leading === false) previous = now
    
    const remaining = wait - (now - previous)
    context = this
    args = params
    
    if (remaining <= 0 || remaining > wait) {
      if (timeout) {
        clearTimeout(timeout)
        timeout = null
      }
      previous = now
      result = func.apply(context, args)
      if (!timeout) context = args = null
    } else if (!timeout && options.trailing !== false) {
      timeout = setTimeout(later, remaining)
    }
    
    return result
  }
}

/**
 * 性能监控
 */
class PerformanceMonitor {
  constructor() {
    this.marks = {}
    this.measures = {}
  }
  
  /**
   * 标记时间点
   * @param {String} name - 标记名称
   */
  mark(name) {
    this.marks[name] = Date.now()
  }
  
  /**
   * 测量时间差
   * @param {String} name - 测量名称
   * @param {String} startMark - 开始标记
   * @param {String} endMark - 结束标记
   * @returns {Number} 时间差（毫秒）
   */
  measure(name, startMark, endMark) {
    const startTime = this.marks[startMark]
    const endTime = endMark ? this.marks[endMark] : Date.now()
    
    if (!startTime) {
      console.error(`标记 ${startMark} 不存在`)
      return 0
    }
    
    const duration = endTime - startTime
    this.measures[name] = duration
    
    return duration
  }
  
  /**
   * 获取测量结果
   * @param {String} name - 测量名称
   * @returns {Number} 时间差（毫秒）
   */
  getMeasure(name) {
    return this.measures[name] || 0
  }
  
  /**
   * 清除标记
   * @param {String} name - 标记名称
   */
  clearMark(name) {
    delete this.marks[name]
  }
  
  /**
   * 清除测量
   * @param {String} name - 测量名称
   */
  clearMeasure(name) {
    delete this.measures[name]
  }
  
  /**
   * 清除所有
   */
  clearAll() {
    this.marks = {}
    this.measures = {}
  }
  
  /**
   * 获取所有测量结果
   * @returns {Object} 测量结果
   */
  getAllMeasures() {
    return { ...this.measures }
  }
  
  /**
   * 打印性能报告
   */
  report() {
    console.log('=== 性能报告 ===')
    Object.keys(this.measures).forEach(name => {
      console.log(`${name}: ${this.measures[name]}ms`)
    })
    console.log('===============')
  }
}

// 创建全局性能监控实例
const performanceMonitor = new PerformanceMonitor()

/**
 * 页面性能监控混入
 * 在页面中使用：Object.assign(pageConfig, performanceMixin)
 */
const performanceMixin = {
  onLoad(options) {
    performanceMonitor.mark('page_load_start')
  },
  
  onReady() {
    const loadTime = performanceMonitor.measure('page_load_time', 'page_load_start')
    console.log(`页面加载时间: ${loadTime}ms`)
    
    // 如果加载时间超过3秒，记录警告
    if (loadTime > 3000) {
      console.warn(`页面加载时间过长: ${loadTime}ms`)
    }
  },
  
  onShow() {
    performanceMonitor.mark('page_show')
  },
  
  onHide() {
    const showTime = performanceMonitor.measure('page_show_time', 'page_show')
    console.log(`页面显示时间: ${showTime}ms`)
  }
}

/**
 * 请求性能监控
 * @param {String} apiName - API名称
 * @param {Function} requestFunc - 请求函数
 * @returns {Promise} 请求结果
 */
async function monitorRequest(apiName, requestFunc) {
  const startMark = `api_${apiName}_start`
  const measureName = `api_${apiName}_time`
  
  performanceMonitor.mark(startMark)
  
  try {
    const result = await requestFunc()
    const duration = performanceMonitor.measure(measureName, startMark)
    
    console.log(`API ${apiName} 耗时: ${duration}ms`)
    
    // 如果请求时间超过1秒，记录警告
    if (duration > 1000) {
      console.warn(`API ${apiName} 响应时间过长: ${duration}ms`)
    }
    
    return result
  } catch (error) {
    const duration = performanceMonitor.measure(measureName, startMark)
    console.error(`API ${apiName} 失败，耗时: ${duration}ms`, error)
    throw error
  }
}

/**
 * 数据预加载
 * @param {Function} loadFunc - 加载函数
 * @param {String} cacheKey - 缓存键
 * @returns {Promise} 加载结果
 */
async function preloadData(loadFunc, cacheKey) {
  const { getCache, setCache } = require('./cache')
  
  // 先从缓存获取
  const cachedData = getCache(cacheKey)
  if (cachedData) {
    // 后台更新缓存
    loadFunc().then(data => {
      setCache(cacheKey, data)
    }).catch(err => {
      console.error('后台更新缓存失败:', err)
    })
    
    return cachedData
  }
  
  // 缓存不存在，加载数据
  const data = await loadFunc()
  setCache(cacheKey, data)
  return data
}

/**
 * 批量请求优化
 * @param {Array<Function>} requests - 请求函数数组
 * @param {Number} concurrency - 并发数，默认3
 * @returns {Promise<Array>} 请求结果数组
 */
async function batchRequests(requests, concurrency = 3) {
  const results = []
  const executing = []
  
  for (const request of requests) {
    const promise = request().then(result => {
      results.push(result)
      return result
    })
    
    results.push(promise)
    
    if (concurrency <= requests.length) {
      const e = promise.then(() => executing.splice(executing.indexOf(e), 1))
      executing.push(e)
      
      if (executing.length >= concurrency) {
        await Promise.race(executing)
      }
    }
  }
  
  return Promise.all(results)
}

/**
 * 延迟执行
 * @param {Number} ms - 延迟时间（毫秒）
 * @returns {Promise}
 */
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * 重试机制
 * @param {Function} func - 要执行的函数
 * @param {Number} maxRetries - 最大重试次数，默认3
 * @param {Number} retryDelay - 重试延迟（毫秒），默认1000
 * @returns {Promise} 执行结果
 */
async function retry(func, maxRetries = 3, retryDelay = 1000) {
  let lastError
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await func()
    } catch (error) {
      lastError = error
      console.warn(`执行失败，第 ${i + 1} 次重试...`)
      
      if (i < maxRetries - 1) {
        await delay(retryDelay)
      }
    }
  }
  
  throw lastError
}

module.exports = {
  debounce,
  throttle,
  performanceMonitor,
  performanceMixin,
  monitorRequest,
  preloadData,
  batchRequests,
  delay,
  retry
}
