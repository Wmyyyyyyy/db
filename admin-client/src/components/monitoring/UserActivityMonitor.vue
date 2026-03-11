<template>
  <el-card class="user-activity-monitor" shadow="hover">
    <template #header>
      <div class="card-header">
        <span class="title">
          <el-icon><User /></el-icon>
          实时用户活动
        </span>
        <el-tag :type="isConnected ? 'success' : 'danger'" size="small">
          {{ isConnected ? '已连接' : '未连接' }}
        </el-tag>
      </div>
    </template>

    <!-- 统计概览 -->
    <div class="stats-overview">
      <div class="stat-item">
        <div class="stat-label">在线用户</div>
        <div class="stat-value">{{ stats.onlineUsers }}</div>
      </div>
      <div class="stat-item">
        <div class="stat-label">活跃用户</div>
        <div class="stat-value">{{ stats.activeUsers }}</div>
      </div>
      <div class="stat-item">
        <div class="stat-label">今日新增</div>
        <div class="stat-value">{{ stats.newUsersToday }}</div>
      </div>
      <div class="stat-item">
        <div class="stat-label">总用户数</div>
        <div class="stat-value">{{ stats.totalUsers }}</div>
      </div>
    </div>

    <!-- 最近活动 -->
    <el-divider />

    <div class="recent-activities">
      <div class="section-title">最近活动</div>
      <el-scrollbar height="300px">
        <div v-for="activity in recentActivities" :key="activity.id" class="activity-item">
          <el-avatar :size="32" :src="activity.user.avatar">
            {{ activity.user.username.charAt(0) }}
          </el-avatar>
          <div class="activity-content">
            <div class="activity-text">
              <span class="username">{{ activity.user.username }}</span>
              <span class="action">{{ getActionText(activity.action) }}</span>
              <span v-if="activity.target" class="target">
                {{ activity.target }}
              </span>
            </div>
            <div class="activity-time">
              {{ formatTime(activity.timestamp) }}
            </div>
          </div>
          <el-tag :type="getActionType(activity.action)" size="small">
            {{ activity.action }}
          </el-tag>
        </div>
        <el-empty v-if="recentActivities.length === 0" description="暂无活动记录" />
      </el-scrollbar>
    </div>
  </el-card>
</template>

<script setup>
  import { ref, onMounted, onUnmounted } from 'vue'
  import { User } from '@element-plus/icons-vue'
  import websocket from '@/utils/websocket'
  import { useAdminStore } from '@/stores/admin'
  import monitoringAPI from '@/api/admin/monitoring'

  const adminStore = useAdminStore()

  // 状态
  const isConnected = ref(false)
  const stats = ref({
    onlineUsers: 0,
    activeUsers: 0,
    newUsersToday: 0,
    totalUsers: 0,
  })
  const recentActivities = ref([])
  const WS_ENDPOINT = 'admin/monitoring'

  // 获取操作文本
  const getActionText = action => {
    const actionMap = {
      login: '登录了系统',
      logout: '退出了系统',
      create_blog: '发布了博客',
      create_comment: '发表了评论',
      like: '点赞了',
      collect: '收藏了',
      follow: '关注了',
    }
    return actionMap[action] || action
  }

  // 获取操作类型
  const getActionType = action => {
    const typeMap = {
      login: 'success',
      logout: 'info',
      create_blog: 'primary',
      create_comment: '',
      like: 'danger',
      collect: 'warning',
      follow: 'primary',
    }
    return typeMap[action] || ''
  }

  // 格式化时间
  const formatTime = timestamp => {
    const now = new Date()
    const time = new Date(timestamp)
    const diff = Math.floor((now - time) / 1000)

    if (diff < 60) {
      return '刚刚'
    }
    if (diff < 3600) {
      return `${Math.floor(diff / 60)}分钟前`
    }
    if (diff < 86400) {
      return `${Math.floor(diff / 3600)}小时前`
    }
    return time.toLocaleDateString('zh-CN')
  }

  const handleConnectionSuccess = () => {
    isConnected.value = true
  }

  const handleConnectionError = () => {
    isConnected.value = false
  }

  const handleUserStats = data => {
    stats.value = {
      onlineUsers: data.online_users ?? data.online ?? 0,
      activeUsers: data.active_users ?? data.active ?? 0,
      newUsersToday: data.new_users_today ?? data.new_today ?? 0,
      totalUsers: data.total_users ?? data.total ?? 0,
    }
  }

  const handleUserActivity = data => {
    const user = data.user || {
      username: data.username || '未知用户',
      avatar: data.avatar || data.avatar_url || '',
    }

    recentActivities.value.unshift({
      id: data.id || Date.now(),
      user,
      action: data.action,
      target: data.target || data.content_title || '',
      timestamp: data.timestamp || data.created_at || new Date().toISOString(),
    })

    if (recentActivities.value.length > 50) {
      recentActivities.value = recentActivities.value.slice(0, 50)
    }
  }

  const refresh = () => {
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
      handleUserStats(snapshot.user_stats || {})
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

    websocket.on('connection.success', handleConnectionSuccess, WS_ENDPOINT)
    websocket.on('error', handleConnectionError, WS_ENDPOINT)
    websocket.on('admin.user_stats', handleUserStats, WS_ENDPOINT)
    websocket.on('admin.user_activity', handleUserActivity, WS_ENDPOINT)
  }

  // 清理 WebSocket
  const cleanupWebSocket = () => {
    websocket.off('connection.success', handleConnectionSuccess, WS_ENDPOINT)
    websocket.off('error', handleConnectionError, WS_ENDPOINT)
    websocket.off('admin.user_stats', handleUserStats, WS_ENDPOINT)
    websocket.off('admin.user_activity', handleUserActivity, WS_ENDPOINT)
    isConnected.value = false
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
    refresh,
  })
</script>

<style scoped>
  .user-activity-monitor {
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

  .stats-overview {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
    margin-bottom: 16px;
  }

  .stat-item {
    text-align: center;
    padding: 16px;
    background: var(--el-fill-color-light);
    border-radius: 8px;
    transition: all 0.3s ease;
  }

  .stat-item:hover {
    background: var(--el-fill-color);
    transform: translateY(-2px);
  }

  .stat-label {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    margin-bottom: 8px;
  }

  .stat-value {
    font-size: 24px;
    font-weight: 600;
    color: var(--el-color-primary);
  }

  .section-title {
    font-size: 14px;
    font-weight: 600;
    margin-bottom: 12px;
    color: var(--el-text-color-primary);
  }

  .recent-activities {
    margin-top: 16px;
  }

  .activity-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    border-radius: 8px;
    transition: background 0.3s ease;
  }

  .activity-item:hover {
    background: var(--el-fill-color-light);
  }

  .activity-content {
    flex: 1;
    min-width: 0;
  }

  .activity-text {
    font-size: 14px;
    color: var(--el-text-color-primary);
    margin-bottom: 4px;
  }

  .username {
    font-weight: 600;
    color: var(--el-color-primary);
  }

  .action {
    margin: 0 4px;
  }

  .target {
    color: var(--el-text-color-secondary);
  }

  .activity-time {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
</style>
