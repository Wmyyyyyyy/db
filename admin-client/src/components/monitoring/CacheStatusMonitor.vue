<template>
  <el-card class="cache-status-monitor" shadow="hover">
    <template #header>
      <div class="card-header">
        <span class="title">
          <el-icon><DataAnalysis /></el-icon>
          缓存状态监控
        </span>
        <el-button size="small" @click="refreshCache">
          <el-icon><Refresh /></el-icon>
          刷新
        </el-button>
      </div>
    </template>

    <!-- Redis 状态 -->
    <div class="redis-status">
      <div class="status-header">
        <span class="status-title">Redis 服务</span>
        <el-tag :type="redisStatus.connected ? 'success' : 'danger'" size="small">
          {{ redisStatus.connected ? '已连接' : '未连接' }}
        </el-tag>
      </div>

      <div class="status-details">
        <div class="detail-item">
          <span class="detail-label">版本:</span>
          <span class="detail-value">{{ redisStatus.version || '--' }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">运行时间:</span>
          <span class="detail-value">{{ redisStatus.uptime || '--' }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">已用内存:</span>
          <span class="detail-value">{{ formatBytes(redisStatus.usedMemory) }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">峰值内存:</span>
          <span class="detail-value">{{ formatBytes(redisStatus.peakMemory) }}</span>
        </div>
      </div>
    </div>

    <el-divider />

    <!-- 缓存统计 -->
    <div class="cache-stats">
      <div class="section-title">缓存统计</div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon">
            <el-icon color="#409eff"><Key /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-label">总键数</div>
            <div class="stat-value">{{ cacheStats.totalKeys }}</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">
            <el-icon color="#67c23a"><CircleCheck /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-label">命中率</div>
            <div class="stat-value">{{ cacheStats.hitRate }}%</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">
            <el-icon color="#e6a23c"><Timer /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-label">平均响应</div>
            <div class="stat-value">{{ cacheStats.avgResponseTime }}ms</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">
            <el-icon color="#f56c6c"><Warning /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-label">过期键数</div>
            <div class="stat-value">{{ cacheStats.expiredKeys }}</div>
          </div>
        </div>
      </div>
    </div>

    <el-divider />

    <!-- 缓存类型分布 -->
    <div class="cache-distribution">
      <div class="section-title">缓存类型分布</div>

      <div class="distribution-list">
        <div v-for="item in cacheDistribution" :key="item.type" class="distribution-item">
          <div class="distribution-header">
            <span class="distribution-label">{{ item.label }}</span>
            <span class="distribution-count">{{ item.count }} 个</span>
          </div>
          <el-progress :percentage="item.percentage" :color="item.color" :stroke-width="8" />
        </div>
      </div>
    </div>

    <el-divider />

    <!-- 热门缓存键 -->
    <div class="hot-keys">
      <div class="section-title">热门缓存键 (Top 10)</div>

      <el-table :data="hotKeys" size="small" stripe>
        <el-table-column prop="key" label="键名" min-width="200" show-overflow-tooltip />
        <el-table-column prop="hits" label="访问次数" width="100" align="right" />
        <el-table-column prop="size" label="大小" width="100" align="right">
          <template #default="{ row }">
            {{ formatBytes(row.size) }}
          </template>
        </el-table-column>
        <el-table-column prop="ttl" label="TTL" width="100" align="right">
          <template #default="{ row }">
            {{ formatTTL(row.ttl) }}
          </template>
        </el-table-column>
      </el-table>
    </div>
  </el-card>
</template>

<script setup>
  import { ref, onMounted, onUnmounted } from 'vue'
  import { DataAnalysis, Refresh, Key, CircleCheck, Timer, Warning } from '@element-plus/icons-vue'
  import { ElMessage } from 'element-plus'
  import websocket from '@/utils/websocket'
  import { useAdminStore } from '@/stores/admin'
  import monitoringAPI from '@/api/admin/monitoring'

  const adminStore = useAdminStore()

  // Redis 状态
  const redisStatus = ref({
    connected: false,
    version: '',
    uptime: '',
    usedMemory: 0,
    peakMemory: 0,
  })

  // 缓存统计
  const cacheStats = ref({
    totalKeys: 0,
    hitRate: 0,
    avgResponseTime: 0,
    expiredKeys: 0,
  })

  // 缓存类型分布
  const cacheDistribution = ref([
    {
      type: 'like',
      label: '点赞计数',
      count: 0,
      percentage: 0,
      color: '#409eff',
    },
    { type: 'hot', label: '热门内容', count: 0, percentage: 0, color: '#67c23a' },
    {
      type: 'session',
      label: '用户会话',
      count: 0,
      percentage: 0,
      color: '#e6a23c',
    },
    {
      type: 'search',
      label: '搜索热词',
      count: 0,
      percentage: 0,
      color: '#f56c6c',
    },
    { type: 'other', label: '其他', count: 0, percentage: 0, color: '#909399' },
  ])

  // 热门缓存键
  const hotKeys = ref([])
  const WS_ENDPOINT = 'admin/monitoring'

  // 格式化字节
  const formatBytes = bytes => {
    if (!bytes || bytes === 0) {
      return '0 B'
    }
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
  }

  // 格式化 TTL
  const formatTTL = ttl => {
    if (ttl === -1) {
      return '永久'
    }
    if (ttl < 60) {
      return `${ttl}秒`
    }
    if (ttl < 3600) {
      return `${Math.floor(ttl / 60)}分钟`
    }
    if (ttl < 86400) {
      return `${Math.floor(ttl / 3600)}小时`
    }
    return `${Math.floor(ttl / 86400)}天`
  }

  // 刷新缓存数据
  const refreshCache = () => {
    ElMessage.info('正在刷新缓存数据...')
    websocket.send(
      {
        type: 'admin.refresh_monitoring',
        data: {},
      },
      WS_ENDPOINT
    )
  }

  const handleRedisStatus = data => {
    redisStatus.value = {
      connected: data.connected || false,
      version: data.version || '',
      uptime: data.uptime || '',
      usedMemory: data.used_memory ?? data.usedMemory ?? 0,
      peakMemory: data.peak_memory ?? data.peakMemory ?? 0,
    }
  }

  const handleCacheStats = data => {
    cacheStats.value = {
      totalKeys: data.total_keys ?? data.totalKeys ?? 0,
      hitRate: Math.round((data.hit_rate ?? data.hitRate ?? 0) * 100) / 100,
      avgResponseTime:
        Math.round((data.avg_response_time ?? data.avgResponseTime ?? 0) * 100) / 100,
      expiredKeys: data.expired_keys ?? data.expiredKeys ?? 0,
    }
  }

  const handleCacheDistribution = data => {
    const total = data.total || 1
    cacheDistribution.value = [
      {
        type: 'like',
        label: '点赞计数',
        count: data.like || 0,
        percentage: Math.round(((data.like || 0) / total) * 100),
        color: '#409eff',
      },
      {
        type: 'hot',
        label: '热门内容',
        count: data.hot || 0,
        percentage: Math.round(((data.hot || 0) / total) * 100),
        color: '#67c23a',
      },
      {
        type: 'session',
        label: '用户会话',
        count: data.session || 0,
        percentage: Math.round(((data.session || 0) / total) * 100),
        color: '#e6a23c',
      },
      {
        type: 'search',
        label: '搜索热词',
        count: data.search || 0,
        percentage: Math.round(((data.search || 0) / total) * 100),
        color: '#f56c6c',
      },
      {
        type: 'other',
        label: '其他',
        count: data.other || 0,
        percentage: Math.round(((data.other || 0) / total) * 100),
        color: '#909399',
      },
    ]
  }

  const handleHotKeys = data => {
    hotKeys.value = data.keys || data.hot_keys || []
  }

  const loadSnapshotFallback = async () => {
    try {
      const snapshot = await monitoringAPI.getSnapshot()
      if (!snapshot) {
        return
      }
      handleRedisStatus(snapshot.redis_status || {})
      handleCacheStats(snapshot.cache_stats || {})
      handleCacheDistribution(snapshot.cache_distribution || {})
      handleHotKeys(snapshot.hot_keys || { keys: [] })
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

    websocket.on('admin.redis_status', handleRedisStatus, WS_ENDPOINT)
    websocket.on('admin.cache_stats', handleCacheStats, WS_ENDPOINT)
    websocket.on('admin.cache_distribution', handleCacheDistribution, WS_ENDPOINT)
    websocket.on('admin.hot_keys', handleHotKeys, WS_ENDPOINT)
  }

  // 清理 WebSocket
  const cleanupWebSocket = () => {
    websocket.off('admin.redis_status', handleRedisStatus, WS_ENDPOINT)
    websocket.off('admin.cache_stats', handleCacheStats, WS_ENDPOINT)
    websocket.off('admin.cache_distribution', handleCacheDistribution, WS_ENDPOINT)
    websocket.off('admin.hot_keys', handleHotKeys, WS_ENDPOINT)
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
    refresh: refreshCache,
    refreshCache,
  })
</script>

<style scoped>
  .cache-status-monitor {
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

  .redis-status {
    margin-bottom: 16px;
  }

  .status-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
  }

  .status-title {
    font-size: 14px;
    font-weight: 600;
  }

  .status-details {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }

  .detail-item {
    display: flex;
    justify-content: space-between;
    padding: 8px 12px;
    background: var(--el-fill-color-light);
    border-radius: 6px;
    font-size: 13px;
  }

  .detail-label {
    color: var(--el-text-color-secondary);
  }

  .detail-value {
    font-weight: 500;
    color: var(--el-text-color-primary);
  }

  .section-title {
    font-size: 14px;
    font-weight: 600;
    margin-bottom: 16px;
    color: var(--el-text-color-primary);
  }

  .cache-stats {
    margin-bottom: 16px;
  }

  .stats-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }

  .stat-card {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 16px;
    background: var(--el-fill-color-light);
    border-radius: 8px;
    transition: all 0.3s ease;
  }

  .stat-card:hover {
    background: var(--el-fill-color);
    transform: translateY(-2px);
  }

  .stat-icon {
    font-size: 32px;
  }

  .stat-content {
    flex: 1;
  }

  .stat-label {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    margin-bottom: 4px;
  }

  .stat-value {
    font-size: 20px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  .cache-distribution {
    margin-bottom: 16px;
  }

  .distribution-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .distribution-item {
    padding: 12px;
    background: var(--el-fill-color-light);
    border-radius: 8px;
  }

  .distribution-header {
    display: flex;
    justify-content: space-between;
    margin-bottom: 8px;
    font-size: 13px;
  }

  .distribution-label {
    font-weight: 500;
    color: var(--el-text-color-primary);
  }

  .distribution-count {
    color: var(--el-text-color-secondary);
  }

  .hot-keys {
    margin-bottom: 16px;
  }
</style>
