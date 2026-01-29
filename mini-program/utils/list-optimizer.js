/**
 * 列表性能优化工具
 * 提供分页加载、DOM节点管理等优化功能
 * 
 * @author AI Assistant
 * @date 2026-01-29
 */

/**
 * 列表优化器类
 */
class ListOptimizer {
  constructor(options = {}) {
    this.maxItems = options.maxItems || 100  // 最多保留的项数
    this.pageSize = options.pageSize || 20   // 每页数量
    this.bufferSize = options.bufferSize || 20  // 缓冲区大小
    this.items = []
    this.totalCount = 0
    this.currentPage = 1
  }

  /**
   * 添加新数据
   * @param {Array} newItems - 新数据
   * @param {Number} totalCount - 总数量
   * @returns {Array} 优化后的数据
   */
  addItems(newItems, totalCount) {
    this.totalCount = totalCount
    this.items = [...this.items, ...newItems]
    
    // 如果超过最大数量，移除前面的项
    if (this.items.length > this.maxItems) {
      const removeCount = this.items.length - this.maxItems
      this.items = this.items.slice(removeCount)
      console.log(`[ListOptimizer] 移除 ${removeCount} 个旧项，保持列表在 ${this.maxItems} 项以内`)
    }
    
    this.currentPage++
    return this.items
  }

  /**
   * 重置列表
   */
  reset() {
    this.items = []
    this.currentPage = 1
    this.totalCount = 0
  }

  /**
   * 获取当前状态
   */
  getState() {
    return {
      items: this.items,
      currentPage: this.currentPage,
      totalCount: this.totalCount,
      hasMore: this.items.length < this.totalCount,
      itemCount: this.items.length
    }
  }

  /**
   * 是否还有更多数据
   */
  hasMore() {
    return this.items.length < this.totalCount
  }
}

/**
 * 节流函数
 * @param {Function} fn - 要节流的函数
 * @param {Number} delay - 延迟时间（毫秒）
 * @returns {Function} 节流后的函数
 */
function throttle(fn, delay = 16) {
  let timer = null
  let lastTime = 0
  
  return function(...args) {
    const now = Date.now()
    
    if (now - lastTime < delay) {
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        lastTime = now
        fn.apply(this, args)
      }, delay)
    } else {
      lastTime = now
      fn.apply(this, args)
    }
  }
}

/**
 * 防抖函数
 * @param {Function} fn - 要防抖的函数
 * @param {Number} delay - 延迟时间（毫秒）
 * @returns {Function} 防抖后的函数
 */
function debounce(fn, delay = 300) {
  let timer = null
  
  return function(...args) {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      fn.apply(this, args)
    }, delay)
  }
}

/**
 * 批量更新工具
 */
class BatchUpdater {
  constructor(context, delay = 16) {
    this.context = context
    this.delay = delay
    this.updates = {}
    this.timer = null
  }

  /**
   * 添加更新
   * @param {Object} data - 要更新的数据
   */
  add(data) {
    Object.assign(this.updates, data)
    
    if (this.timer) {
      clearTimeout(this.timer)
    }
    
    this.timer = setTimeout(() => {
      this.flush()
    }, this.delay)
  }

  /**
   * 立即执行更新
   */
  flush() {
    if (Object.keys(this.updates).length > 0) {
      this.context.setData(this.updates)
      this.updates = {}
    }
    this.timer = null
  }
}

/**
 * 图片懒加载管理器
 */
class LazyImageLoader {
  constructor(context) {
    this.context = context
    this.observers = new Map()
  }

  /**
   * 观察元素
   * @param {String} selector - 选择器
   * @param {Function} callback - 回调函数
   */
  observe(selector, callback) {
    const observer = wx.createIntersectionObserver(this.context, {
      thresholds: [0.01]
    })
    
    observer.relativeToViewport({ bottom: 100 })
    observer.observe(selector, (res) => {
      if (res.intersectionRatio > 0) {
        callback(res)
      }
    })
    
    this.observers.set(selector, observer)
  }

  /**
   * 停止观察
   * @param {String} selector - 选择器
   */
  unobserve(selector) {
    const observer = this.observers.get(selector)
    if (observer) {
      observer.disconnect()
      this.observers.delete(selector)
    }
  }

  /**
   * 清理所有观察器
   */
  cleanup() {
    this.observers.forEach(observer => observer.disconnect())
    this.observers.clear()
  }
}

/**
 * 性能监控器
 */
class PerformanceMonitor {
  constructor() {
    this.metrics = {
      renderTime: [],
      scrollFPS: [],
      memoryUsage: []
    }
  }

  /**
   * 记录渲染时间
   * @param {Number} time - 渲染时间（毫秒）
   */
  recordRenderTime(time) {
    this.metrics.renderTime.push(time)
    if (this.metrics.renderTime.length > 100) {
      this.metrics.renderTime.shift()
    }
  }

  /**
   * 记录滚动帧率
   * @param {Number} fps - 帧率
   */
  recordScrollFPS(fps) {
    this.metrics.scrollFPS.push(fps)
    if (this.metrics.scrollFPS.length > 100) {
      this.metrics.scrollFPS.shift()
    }
  }

  /**
   * 获取平均渲染时间
   */
  getAverageRenderTime() {
    if (this.metrics.renderTime.length === 0) return 0
    const sum = this.metrics.renderTime.reduce((a, b) => a + b, 0)
    return sum / this.metrics.renderTime.length
  }

  /**
   * 获取平均帧率
   */
  getAverageFPS() {
    if (this.metrics.scrollFPS.length === 0) return 0
    const sum = this.metrics.scrollFPS.reduce((a, b) => a + b, 0)
    return sum / this.metrics.scrollFPS.length
  }

  /**
   * 获取性能报告
   */
  getReport() {
    return {
      averageRenderTime: this.getAverageRenderTime().toFixed(2) + 'ms',
      averageFPS: this.getAverageFPS().toFixed(2),
      renderTimeCount: this.metrics.renderTime.length,
      fpsCount: this.metrics.scrollFPS.length
    }
  }

  /**
   * 重置统计
   */
  reset() {
    this.metrics = {
      renderTime: [],
      scrollFPS: [],
      memoryUsage: []
    }
  }
}

/**
 * 创建列表优化器实例
 * @param {Object} options - 配置选项
 * @returns {ListOptimizer} 优化器实例
 */
function createListOptimizer(options) {
  return new ListOptimizer(options)
}

/**
 * 创建批量更新器实例
 * @param {Object} context - 页面或组件上下文
 * @param {Number} delay - 延迟时间
 * @returns {BatchUpdater} 更新器实例
 */
function createBatchUpdater(context, delay) {
  return new BatchUpdater(context, delay)
}

/**
 * 创建懒加载管理器实例
 * @param {Object} context - 页面或组件上下文
 * @returns {LazyImageLoader} 懒加载管理器实例
 */
function createLazyImageLoader(context) {
  return new LazyImageLoader(context)
}

/**
 * 创建性能监控器实例
 * @returns {PerformanceMonitor} 监控器实例
 */
function createPerformanceMonitor() {
  return new PerformanceMonitor()
}

module.exports = {
  ListOptimizer,
  BatchUpdater,
  LazyImageLoader,
  PerformanceMonitor,
  throttle,
  debounce,
  createListOptimizer,
  createBatchUpdater,
  createLazyImageLoader,
  createPerformanceMonitor
}
