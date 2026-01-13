/**
 * 性能优化工具函数
 */

/**
 * 防抖函数
 * 
 * @param {Function} func - 要防抖的函数
 * @param {number} wait - 等待时间（毫秒）
 * @param {boolean} immediate - 是否立即执行
 * @returns {Function} - 防抖后的函数
 */
export function debounce(func, wait = 300, immediate = false) {
  let timeout
  
  return function executedFunction(...args) {
    const context = this
    
    const later = () => {
      timeout = null
      if (!immediate) func.apply(context, args)
    }
    
    const callNow = immediate && !timeout
    
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
    
    if (callNow) func.apply(context, args)
  }
}

/**
 * 节流函数
 * 
 * @param {Function} func - 要节流的函数
 * @param {number} limit - 时间限制（毫秒）
 * @returns {Function} - 节流后的函数
 */
export function throttle(func, limit = 300) {
  let inThrottle
  
  return function executedFunction(...args) {
    const context = this
    
    if (!inThrottle) {
      func.apply(context, args)
      inThrottle = true
      
      setTimeout(() => {
        inThrottle = false
      }, limit)
    }
  }
}

/**
 * 请求动画帧节流
 * 
 * @param {Function} func - 要节流的函数
 * @returns {Function} - 节流后的函数
 */
export function rafThrottle(func) {
  let rafId = null
  
  return function executedFunction(...args) {
    const context = this
    
    if (rafId === null) {
      rafId = requestAnimationFrame(() => {
        func.apply(context, args)
        rafId = null
      })
    }
  }
}

/**
 * 延迟加载组件
 * 
 * @param {Function} importFunc - 动态导入函数
 * @param {number} delay - 延迟时间（毫秒，默认：0）
 * @returns {Promise} - 组件 Promise
 */
export function lazyLoadComponent(importFunc, delay = 0) {
  return new Promise((resolve) => {
    setTimeout(() => {
      importFunc().then(resolve)
    }, delay)
  })
}

/**
 * 预加载图片
 * 
 * @param {string|Array} urls - 图片 URL 或 URL 数组
 * @returns {Promise} - 加载完成的 Promise
 */
export function preloadImages(urls) {
  const urlArray = Array.isArray(urls) ? urls : [urls]
  
  const promises = urlArray.map((url) => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(url)
      img.onerror = () => reject(new Error(`Failed to load image: ${url}`))
      img.src = url
    })
  })
  
  return Promise.all(promises)
}

/**
 * 预加载路由组件
 * 
 * @param {Object} router - Vue Router 实例
 * @param {string} routeName - 路由名称
 */
export function preloadRoute(router, routeName) {
  const route = router.resolve({ name: routeName })
  
  if (route && route.matched && route.matched.length > 0) {
    route.matched.forEach((record) => {
      if (record.components) {
        Object.values(record.components).forEach((component) => {
          if (typeof component === 'function') {
            component()
          }
        })
      }
    })
  }
}

/**
 * 检测是否支持 WebP
 * 
 * @returns {Promise<boolean>} - 是否支持 WebP
 */
export function supportsWebP() {
  return new Promise((resolve) => {
    const webP = new Image()
    webP.onload = webP.onerror = () => {
      resolve(webP.height === 2)
    }
    webP.src = 'data:image/webp;base64,UklGRjoAAABXRUJQVlA4IC4AAACyAgCdASoCAAIALmk0mk0iIiIiIgBoSygABc6WWgAA/veff/0PP8bA//LwYAAA'
  })
}

/**
 * 获取优化后的图片 URL
 * 
 * @param {string} url - 原始图片 URL
 * @param {Object} options - 优化选项
 * @param {number} options.width - 宽度
 * @param {number} options.height - 高度
 * @param {string} options.format - 格式（webp/jpg/png）
 * @param {number} options.quality - 质量（1-100）
 * @returns {string} - 优化后的图片 URL
 */
export function getOptimizedImageUrl(url, options = {}) {
  // 如果是外部 URL，直接返回
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url
  }
  
  // 这里可以根据实际的图片服务实现 URL 转换
  // 例如：使用 CDN 的图片处理参数
  const { width, height, format, quality } = options
  const params = []
  
  if (width) params.push(`w=${width}`)
  if (height) params.push(`h=${height}`)
  if (format) params.push(`f=${format}`)
  if (quality) params.push(`q=${quality}`)
  
  if (params.length > 0) {
    const separator = url.includes('?') ? '&' : '?'
    return `${url}${separator}${params.join('&')}`
  }
  
  return url
}

/**
 * 监听页面可见性变化
 * 
 * @param {Function} onVisible - 页面可见时的回调
 * @param {Function} onHidden - 页面隐藏时的回调
 * @returns {Function} - 清理函数
 */
export function onVisibilityChange(onVisible, onHidden) {
  const handleVisibilityChange = () => {
    if (document.hidden) {
      onHidden && onHidden()
    } else {
      onVisible && onVisible()
    }
  }
  
  document.addEventListener('visibilitychange', handleVisibilityChange)
  
  // 返回清理函数
  return () => {
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  }
}

/**
 * 空闲时执行任务
 * 
 * @param {Function} callback - 要执行的回调
 * @param {Object} options - 选项
 * @param {number} options.timeout - 超时时间（毫秒）
 */
export function runWhenIdle(callback, options = {}) {
  if ('requestIdleCallback' in window) {
    requestIdleCallback(callback, options)
  } else {
    // 降级方案：使用 setTimeout
    setTimeout(callback, 1)
  }
}

/**
 * 批量执行任务
 * 
 * @param {Array} tasks - 任务数组
 * @param {number} batchSize - 每批次大小
 * @param {number} delay - 批次间延迟（毫秒）
 * @returns {Promise} - 完成的 Promise
 */
export async function batchExecute(tasks, batchSize = 10, delay = 100) {
  const results = []
  
  for (let i = 0; i < tasks.length; i += batchSize) {
    const batch = tasks.slice(i, i + batchSize)
    const batchResults = await Promise.all(batch.map(task => task()))
    results.push(...batchResults)
    
    // 批次间延迟
    if (i + batchSize < tasks.length) {
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
  
  return results
}

/**
 * 内存优化：清理大对象
 * 
 * @param {Object} obj - 要清理的对象
 */
export function clearObject(obj) {
  if (obj && typeof obj === 'object') {
    Object.keys(obj).forEach(key => {
      delete obj[key]
    })
  }
}

/**
 * 获取性能指标
 * 
 * @returns {Object} - 性能指标对象
 */
export function getPerformanceMetrics() {
  if (!window.performance) {
    return null
  }
  
  const navigation = performance.getEntriesByType('navigation')[0]
  const paint = performance.getEntriesByType('paint')
  
  return {
    // DNS 查询时间
    dns: navigation ? navigation.domainLookupEnd - navigation.domainLookupStart : 0,
    
    // TCP 连接时间
    tcp: navigation ? navigation.connectEnd - navigation.connectStart : 0,
    
    // 请求时间
    request: navigation ? navigation.responseStart - navigation.requestStart : 0,
    
    // 响应时间
    response: navigation ? navigation.responseEnd - navigation.responseStart : 0,
    
    // DOM 解析时间
    domParse: navigation ? navigation.domInteractive - navigation.responseEnd : 0,
    
    // 资源加载时间
    resourceLoad: navigation ? navigation.loadEventStart - navigation.domContentLoadedEventEnd : 0,
    
    // 首次绘制时间
    fp: paint.find(entry => entry.name === 'first-paint')?.startTime || 0,
    
    // 首次内容绘制时间
    fcp: paint.find(entry => entry.name === 'first-contentful-paint')?.startTime || 0,
    
    // 页面加载总时间
    total: navigation ? navigation.loadEventEnd - navigation.fetchStart : 0
  }
}

/**
 * 上报性能指标
 * 
 * @param {string} url - 上报 URL
 * @param {Object} metrics - 性能指标
 */
export function reportPerformance(url, metrics) {
  if (navigator.sendBeacon) {
    navigator.sendBeacon(url, JSON.stringify(metrics))
  } else {
    // 降级方案：使用 fetch
    fetch(url, {
      method: 'POST',
      body: JSON.stringify(metrics),
      headers: {
        'Content-Type': 'application/json'
      },
      keepalive: true
    }).catch(() => {
      // 忽略错误
    })
  }
}
