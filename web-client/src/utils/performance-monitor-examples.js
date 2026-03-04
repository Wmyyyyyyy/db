/**
 * 性能监控使用示例
 * 
 * 展示如何在应用中使用性能监控工具
 */

import {
  trackPerformance,
  getPerformanceEvent,
  getAllPerformanceEvents,
  calculatePerformanceStats,
  getAllStats,
  exportPerformanceReport,
  onPerformanceTrack,
  initPerformanceMonitor,
} from '@/utils/performance-monitor'

// 1. 初始化性能监控（在应用启动时）
initPerformanceMonitor()

// 2. 监听性能事件
const unsubscribe = onPerformanceTrack(event => { // eslint-disable-line no-unused-vars
  console.log('性能事件:', event)

  if (event.important) {
    console.log(`重要事件：${event.label}`, event.data)
  }
})

// 3. 跟踪自定义事件
function trackAPIRequest(apiName, startTime, endTime) { // eslint-disable-line no-unused-vars
  trackPerformance('api-request', {
    api: apiName,
    duration: Math.round(endTime - startTime),
    success: true,
  })
}

// 4. 获取特定事件的统计
const formatStats = calculatePerformanceStats('editor-format')
console.log('排版性能统计:', formatStats)
// 输出:
// {
//   count: 10,
//   avgDuration: 150,
//   minDuration: 80,
//   maxDuration: 300,
//   medianDuration: 140,
//   totalDuration: 1500
// }

// 5. 获取所有事件的统计
const allStats = getAllStats()
console.log('所有事件统计:', allStats)

// 6. 导出性能报告
const report = exportPerformanceReport()
console.log('性能报告:', report)

// 7. 在组件中使用示例（Vue 3）
/*
<script setup>
import { onMounted, onBeforeUnmount } from 'vue'
import { trackPerformance, onPerformanceTrack } from '@/utils/performance-monitor'

let unsubscribe

onMounted(() => {
  // 监听性能事件
  unsubscribe = onPerformanceTrack(event => {
    if (event.eventName.startsWith('editor-')) {
      console.log('编辑器性能:', event)
    }
  })

  // 跟踪组件挂载
  trackPerformance('component-mount', {
    component: 'BlogEditor',
  })
})

onBeforeUnmount(() => {
  // 取消监听
  unsubscribe()

  // 跟踪组件卸载
  trackPerformance('component-unmount', {
    component: 'BlogEditor',
  })
})
</script>
*/

// 8. 异步操作性能跟踪示例
async function trackAsyncOperation(operationName, operation) {
  const startTime = performance.now()

  try {
    const result = await operation()

    trackPerformance(`${operationName}-success`, {
      duration: Math.round(performance.now() - startTime),
    })

    return result
  } catch (error) {
    trackPerformance(`${operationName}-error`, {
      duration: Math.round(performance.now() - startTime),
      error: error.message,
    })

    throw error
  }
}

// 使用示例
/*
await trackAsyncOperation('image-upload', async () => {
  return await uploadImage(file)
})
*/

// 9. 性能阈值告警
function checkPerformanceThreshold(eventName, threshold) {
  const event = getPerformanceEvent(eventName)
  if (!event) return

  const duration = event.data?.duration || 0

  if (duration > threshold) {
    console.warn(`性能告警：${eventName} 耗时 ${duration}ms，超过阈值 ${threshold}ms`)

    // 可以发送告警到监控系统
    // sendAlert(eventName, duration, threshold)
  }
}

// 使用示例
/*
trackPerformance('editor-init', { duration: 800 })
checkPerformanceThreshold('editor-init', 500)
// 输出：性能告警：editor-init 耗时 800ms，超过阈值 500ms
*/

// 10. 批量跟踪事件
function batchTrackEvents(events) {
  events.forEach(event => {
    trackPerformance(event.name, event.data)
  })
}

// 使用示例
/*
batchTrackEvents([
  { name: 'page-view', data: { page: '/editor' } },
  { name: 'user-action', data: { action: 'click-format' } },
  { name: 'api-call', data: { api: '/api/articles', duration: 120 } },
])
*/

// 11. 性能数据清理
function cleanupOldPerformanceData(maxAge = 5 * 60 * 1000) {
  const now = Date.now()
  const buffer = getAllPerformanceEvents()

  buffer.forEach(event => {
    if (now - event.timestamp > maxAge) {
      // 清理旧数据
      // clearPerformanceData(event.eventName)
    }
  })
}

// 12. 性能监控最佳实践
/*
- 在关键操作前后添加性能跟踪
- 为重要操作设置性能阈值告警
- 定期导出性能报告进行分析
- 监控用户设备性能指标（内存、网络等）
- 结合业务指标分析性能数据
- 建立性能基线和持续优化机制
*/

export {
  trackAsyncOperation,
  checkPerformanceThreshold,
  batchTrackEvents,
  cleanupOldPerformanceData,
}
