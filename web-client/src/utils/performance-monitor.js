/* global screen, PerformanceObserver */

/**
 * 性能监控工具
 *
 * 用于收集和分析应用性能数据
 * 支持自定义事件跟踪和性能指标上报
 */

const PERFORMANCE_EVENTS = new Map()
const METRICS_BUFFER = []
const MAX_BUFFER_SIZE = 100

/**
 * 性能事件配置
 */
const EVENT_CONFIG = {
  'editor-init': {
    category: 'editor',
    label: '编辑器初始化',
    important: true,
  },
  'editor-init-error': {
    category: 'editor',
    label: '编辑器初始化失败',
    important: true,
  },
  'editor-format': {
    category: 'editor',
    label: '编辑器排版',
    important: false,
  },
  'editor-apply-format': {
    category: 'editor',
    label: '应用排版',
    important: false,
  },
  'editor-undo-format': {
    category: 'editor',
    label: '撤销排版',
    important: false,
  },
  'editor-redo-format': {
    category: 'editor',
    label: '重做排版',
    important: false,
  },
  'page-load': {
    category: 'navigation',
    label: '页面加载',
    important: true,
  },
  'api-request': {
    category: 'network',
    label: 'API 请求',
    important: false,
  },
  'image-upload': {
    category: 'upload',
    label: '图片上传',
    important: false,
  },
}

/**
 * 获取性能指标
 */
function getPerformanceMetrics() {
  const metrics = {
    timestamp: Date.now(),
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    screen: {
      width: typeof screen !== 'undefined' ? screen.width : 0,
      height: typeof screen !== 'undefined' ? screen.height : 0,
    },
    memory: null,
    connection: null,
  }

  if (typeof performance !== 'undefined') {
    if (performance.memory) {
      metrics.memory = {
        usedJSHeapSize: performance.memory.usedJSHeapSize,
        totalJSHeapSize: performance.memory.totalJSHeapSize,
      }
    }

    if (navigator.connection) {
      metrics.connection = {
        effectiveType: navigator.connection.effectiveType,
        downlink: navigator.connection.downlink,
        rtt: navigator.connection.rtt,
      }
    }
  }

  return metrics
}

/**
 * 跟踪性能事件
 * @param {string} eventName - 事件名称
 * @param {Object} data - 事件数据
 */
export function trackPerformance(eventName, data = {}) {
  const config = EVENT_CONFIG[eventName] || {
    category: 'custom',
    label: eventName,
    important: false,
  }

  const event = {
    eventName,
    ...config,
    data,
    metrics: getPerformanceMetrics(),
    timestamp: Date.now(),
  }

  PERFORMANCE_EVENTS.set(eventName, event)

  METRICS_BUFFER.push(event)

  if (METRICS_BUFFER.length > MAX_BUFFER_SIZE) {
    METRICS_BUFFER.shift()
  }

  if (config.important) {
    console.log(`[Performance] ${config.label}:`, {
      duration: data.duration,
      ...data,
    })
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('performance-track', {
        detail: event,
      }),
    )
  }
}

/**
 * 获取性能事件
 * @param {string} eventName - 事件名称
 * @returns {Object|null}
 */
export function getPerformanceEvent(eventName) {
  return PERFORMANCE_EVENTS.get(eventName) || null
}

/**
 * 获取所有性能事件
 * @returns {Array}
 */
export function getAllPerformanceEvents() {
  return Array.from(PERFORMANCE_EVENTS.values())
}

/**
 * 获取性能指标缓冲区
 * @returns {Array}
 */
export function getMetricsBuffer() {
  return [...METRICS_BUFFER]
}

/**
 * 清除性能数据
 * @param {string} eventName - 可选，清除特定事件
 */
export function clearPerformanceData(eventName) {
  if (eventName) {
    PERFORMANCE_EVENTS.delete(eventName)
    const index = METRICS_BUFFER.findIndex(e => e.eventName === eventName)
    if (index !== -1) {
      METRICS_BUFFER.splice(index, 1)
    }
  } else {
    PERFORMANCE_EVENTS.clear()
    METRICS_BUFFER.length = 0
  }
}

/**
 * 计算性能统计
 * @param {string} eventName - 事件名称
 * @returns {Object|null}
 */
export function calculatePerformanceStats(eventName) {
  const events = METRICS_BUFFER.filter(e => e.eventName === eventName)

  if (events.length === 0) {
    return null
  }

  const durations = events.map(e => e.data?.duration || 0).filter(d => d > 0)

  if (durations.length === 0) {
    return {
      count: events.length,
      avgDuration: 0,
      minDuration: 0,
      maxDuration: 0,
      totalDuration: 0,
    }
  }

  const total = durations.reduce((sum, d) => sum + d, 0)
  const avg = total / durations.length
  const min = Math.min(...durations)
  const max = Math.max(...durations)

  durations.sort((a, b) => a - b)
  const median = durations[Math.floor(durations.length / 2)]

  return {
    count: events.length,
    avgDuration: Math.round(avg),
    minDuration: Math.round(min),
    maxDuration: Math.round(max),
    medianDuration: Math.round(median),
    totalDuration: Math.round(total),
  }
}

/**
 * 获取所有事件的统计
 * @returns {Object}
 */
export function getAllStats() {
  const stats = {}
  const eventNames = new Set(METRICS_BUFFER.map(e => e.eventName))

  eventNames.forEach(eventName => {
    stats[eventName] = calculatePerformanceStats(eventName)
  })

  return stats
}

/**
 * 导出性能报告
 * @returns {Object}
 */
export function exportPerformanceReport() {
  return {
    timestamp: Date.now(),
    metrics: getPerformanceMetrics(),
    events: getAllPerformanceEvents(),
    stats: getAllStats(),
    buffer: getMetricsBuffer(),
  }
}

/**
 * 监听性能事件
 * @param {Function} callback - 回调函数
 * @returns {Function} 取消监听函数
 */
export function onPerformanceTrack(callback) {
  if (typeof window === 'undefined') {
    return () => {}
  }

  const handler = event => {
    callback(event.detail)
  }

  window.addEventListener('performance-track', handler)

  return () => {
    window.removeEventListener('performance-track', handler)
  }
}

/**
 * 性能监控初始化
 */
export function initPerformanceMonitor() {
  if (typeof window === 'undefined' || typeof performance === 'undefined') {
    return
  }

  if ('PerformanceObserver' in window) {
    try {
      const observer = new PerformanceObserver(list => {
        list.getEntries().forEach(entry => {
          trackPerformance(`perf-${entry.entryType}`, {
            name: entry.name,
            duration: entry.duration,
            startTime: entry.startTime,
          })
        })
      })

      observer.observe({ entryTypes: ['measure', 'navigation', 'paint'] })
    } catch (error) {
      console.warn('[Performance] PerformanceObserver 不支持:', error)
    }
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('load', () => {
      if (performance.getEntriesByType) {
        const navigationEntries = performance.getEntriesByType('navigation')
        if (navigationEntries.length > 0) {
          const nav = navigationEntries[0]
          trackPerformance('page-load', {
            duration: Math.round(nav.loadEventEnd - nav.startTime),
            domContentLoaded: Math.round(nav.domContentLoadedEventEnd - nav.startTime),
            domInteractive: Math.round(nav.domInteractive - nav.startTime),
            dnsLookup: Math.round(nav.domainLookupEnd - nav.domainLookupStart),
            tcpConnect: Math.round(nav.connectEnd - nav.connectStart),
            requestTime: Math.round(nav.responseEnd - nav.requestStart),
          })
        }
      }
    })
  }
}
