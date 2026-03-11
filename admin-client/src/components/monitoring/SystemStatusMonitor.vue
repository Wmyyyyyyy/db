<template>
  <el-card class="system-status-monitor" shadow="hover">
    <template #header>
      <div class="card-header">
        <span class="title">
          <el-icon><Monitor /></el-icon>
          系统状态监控
        </span>
        <el-tag :type="getSystemStatusType()" size="small">
          {{ getSystemStatusText() }}
        </el-tag>
      </div>
    </template>

    <!-- 系统健康状态 -->
    <div class="health-status">
      <div class="health-item">
        <div class="health-label">
          <el-icon><CircleCheck /></el-icon>
          数据库
        </div>
        <el-tag :type="getStatusType(systemStatus.database)" size="small">
          {{ getStatusText(systemStatus.database) }}
        </el-tag>
      </div>
      <div class="health-item">
        <div class="health-label">
          <el-icon><CircleCheck /></el-icon>
          Redis
        </div>
        <el-tag :type="getStatusType(systemStatus.redis)" size="small">
          {{ getStatusText(systemStatus.redis) }}
        </el-tag>
      </div>
      <div class="health-item">
        <div class="health-label">
          <el-icon><CircleCheck /></el-icon>
          WebSocket
        </div>
        <el-tag :type="getStatusType(systemStatus.websocket)" size="small">
          {{ getStatusText(systemStatus.websocket) }}
        </el-tag>
      </div>
      <div class="health-item">
        <div class="health-label">
          <el-icon><CircleCheck /></el-icon>
          Celery
        </div>
        <el-tag :type="getStatusType(systemStatus.celery)" size="small">
          {{ getStatusText(systemStatus.celery) }}
        </el-tag>
      </div>
    </div>

    <el-divider />

    <!-- 性能指标 -->
    <div class="performance-metrics">
      <div class="section-title">性能指标</div>

      <div class="metric-item">
        <div class="metric-label">CPU 使用率</div>
        <el-progress
          :percentage="metrics.cpu"
          :color="getProgressColor(metrics.cpu)"
          :stroke-width="12"
        />
      </div>

      <div class="metric-item">
        <div class="metric-label">内存使用率</div>
        <el-progress
          :percentage="metrics.memory"
          :color="getProgressColor(metrics.memory)"
          :stroke-width="12"
        />
      </div>

      <div class="metric-item">
        <div class="metric-label">磁盘使用率</div>
        <el-progress
          :percentage="metrics.disk"
          :color="getProgressColor(metrics.disk)"
          :stroke-width="12"
        />
      </div>

      <div class="metric-item">
        <div class="metric-label">网络流量</div>
        <div class="metric-value">
          <span class="value-text">{{ formatBytes(metrics.networkIn) }}/s ↓</span>
          <span class="value-text">{{ formatBytes(metrics.networkOut) }}/s ↑</span>
        </div>
      </div>
    </div>

    <el-divider />

    <!-- 连接统计 -->
    <div class="connection-stats">
      <div class="section-title">连接统计</div>

      <div class="stats-grid">
        <div class="stat-box">
          <div class="stat-label">WebSocket 连接</div>
          <div class="stat-value">{{ connectionStats.websocket }}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">数据库连接</div>
          <div class="stat-value">{{ connectionStats.database }}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">Redis 连接</div>
          <div class="stat-value">{{ connectionStats.redis }}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">活跃请求</div>
          <div class="stat-value">{{ connectionStats.activeRequests }}</div>
        </div>
      </div>
    </div>

    <!-- 最后更新时间 -->
    <div class="last-update">最后更新: {{ lastUpdateTime }}</div>
  </el-card>
</template>

<script setup>
  import { ref, onMounted, onUnmounted } from 'vue'
  import { Monitor, CircleCheck } from '@element-plus/icons-vue'
  import websocket from '@/utils/websocket'
  import { useAdminStore } from '@/stores/admin'
  import monitoringAPI from '@/api/admin/monitoring'

  const adminStore = useAdminStore()

  // 状态
  const systemStatus = ref({
    database: 'healthy',
    redis: 'healthy',
    websocket: 'healthy',
    celery: 'healthy',
  })

  const metrics = ref({
    cpu: 0,
    memory: 0,
    disk: 0,
    networkIn: 0,
    networkOut: 0,
  })

  const connectionStats = ref({
    websocket: 0,
    database: 0,
    redis: 0,
    activeRequests: 0,
  })

  const lastUpdateTime = ref('--')
  const WS_ENDPOINT = 'admin/monitoring'

  // 计算系统整体状态
  const getSystemStatusType = () => {
    const statuses = Object.values(systemStatus.value)
    if (statuses.includes('error')) {
      return 'danger'
    }
    if (statuses.includes('warning')) {
      return 'warning'
    }
    return 'success'
  }

  const getSystemStatusText = () => {
    const statuses = Object.values(systemStatus.value)
    if (statuses.includes('error')) {
      return '异常'
    }
    if (statuses.includes('warning')) {
      return '警告'
    }
    return '正常'
  }

  // 获取状态类型
  const getStatusType = status => {
    const typeMap = {
      healthy: 'success',
      warning: 'warning',
      error: 'danger',
      unknown: 'info',
    }
    return typeMap[status] || 'info'
  }

  // 获取状态文本
  const getStatusText = status => {
    const textMap = {
      healthy: '正常',
      warning: '警告',
      error: '异常',
      unknown: '未知',
    }
    return textMap[status] || '未知'
  }

  // 获取进度条颜色
  const getProgressColor = percentage => {
    if (percentage < 60) {
      return '#67c23a'
    }
    if (percentage < 80) {
      return '#e6a23c'
    }
    return '#f56c6c'
  }

  // 格式化字节
  const formatBytes = bytes => {
    if (bytes === 0) {
      return '0 B'
    }
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
  }

  // 格式化时间
  const formatTime = timestamp => {
    const date = new Date(timestamp)
    return date.toLocaleTimeString('zh-CN')
  }

  const handleSystemStatusUpdate = data => {
    systemStatus.value = {
      database: data.database || data.db || 'unknown',
      redis: data.redis || 'unknown',
      websocket: data.websocket || data.ws || 'unknown',
      celery: data.celery || 'unknown',
    }
    lastUpdateTime.value = formatTime(Date.now())
  }

  const handlePerformanceMetricsUpdate = data => {
    metrics.value = {
      cpu: Math.round(data.cpu ?? data.cpu_usage ?? 0),
      memory: Math.round(data.memory ?? data.memory_usage ?? 0),
      disk: Math.round(data.disk ?? data.disk_usage ?? 0),
      networkIn: data.network_in ?? data.networkIn ?? 0,
      networkOut: data.network_out ?? data.networkOut ?? 0,
    }
    lastUpdateTime.value = formatTime(Date.now())
  }

  const handleConnectionStatsUpdate = data => {
    connectionStats.value = {
      websocket: data.websocket ?? data.ws_connections ?? 0,
      database: data.database ?? data.db_connections ?? 0,
      redis: data.redis ?? data.redis_connections ?? 0,
      activeRequests: data.active_requests ?? data.activeRequests ?? 0,
    }
    lastUpdateTime.value = formatTime(Date.now())
  }

  const requestSnapshot = () => {
    websocket.send(
      {
        type: 'admin.refresh_monitoring',
        data: {},
      },
      WS_ENDPOINT
    )
  }

  const loadSnapshotFallback = async () => {
    try {
      const snapshot = await monitoringAPI.getSnapshot()
      if (!snapshot) {
        return
      }
      handleSystemStatusUpdate(snapshot.system_status || {})
      handlePerformanceMetricsUpdate(snapshot.performance_metrics || {})
      handleConnectionStatsUpdate(snapshot.connection_stats || {})
    } catch {
      // Keep default values when fallback request fails.
    }
  }

  // 设置 WebSocket 监听
  const setupWebSocket = () => {
    const token = adminStore.token
    if (!token && adminStore.authMode !== 'cookie') {
      return
    }

    const connected = websocket.connect(token, WS_ENDPOINT)
    if (!connected) {
      return
    }

    websocket.on('admin.system_status', handleSystemStatusUpdate, WS_ENDPOINT)
    websocket.on('admin.performance_metrics', handlePerformanceMetricsUpdate, WS_ENDPOINT)
    websocket.on('admin.connection_stats', handleConnectionStatsUpdate, WS_ENDPOINT)
  }

  // 清理 WebSocket
  const cleanupWebSocket = () => {
    websocket.off('admin.system_status', handleSystemStatusUpdate, WS_ENDPOINT)
    websocket.off('admin.performance_metrics', handlePerformanceMetricsUpdate, WS_ENDPOINT)
    websocket.off('admin.connection_stats', handleConnectionStatsUpdate, WS_ENDPOINT)
  }

  // 初始化
  onMounted(() => {
    loadSnapshotFallback()
    setupWebSocket()
  })

  // 清理
  onUnmounted(() => {
    cleanupWebSocket()
  })

  defineExpose({
    refresh: requestSnapshot,
  })
</script>

<style scoped>
  .system-status-monitor {
    height: 100%;
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 600;
  }

  .health-status {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
    margin-bottom: 16px;
  }

  .health-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px;
    background: var(--el-fill-color-light);
    border-radius: 8px;
    transition: all 0.3s ease;
  }

  .health-item:hover {
    background: var(--el-fill-color);
  }

  .health-label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    font-weight: 500;
  }

  .section-title {
    font-size: 14px;
    font-weight: 600;
    margin-bottom: 16px;
    color: var(--el-text-color-primary);
  }

  .performance-metrics {
    margin-bottom: 16px;
  }

  .metric-item {
    margin-bottom: 16px;
  }

  .metric-item:last-child {
    margin-bottom: 0;
  }

  .metric-label {
    font-size: 13px;
    color: var(--el-text-color-secondary);
    margin-bottom: 8px;
  }

  .metric-value {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 12px;
    background: var(--el-fill-color-light);
    border-radius: 6px;
  }

  .value-text {
    font-size: 14px;
    font-weight: 500;
    color: var(--el-text-color-primary);
  }

  .connection-stats {
    margin-bottom: 16px;
  }

  .stats-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }

  .stat-box {
    text-align: center;
    padding: 16px;
    background: var(--el-fill-color-light);
    border-radius: 8px;
    transition: all 0.3s ease;
  }

  .stat-box:hover {
    background: var(--el-fill-color);
    transform: translateY(-2px);
  }

  .stat-label {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    margin-bottom: 8px;
  }

  .stat-value {
    font-size: 20px;
    font-weight: 600;
    color: var(--el-color-primary);
  }

  .last-update {
    text-align: center;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    padding-top: 12px;
    border-top: 1px solid var(--el-border-color-lighter);
  }
</style>
