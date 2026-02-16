<template>
  <div class="sessions-page">
    <div class="page-header">
      <h1 class="page-title">登录设备管理</h1>
      <p class="page-description">管理您在不同设备上的登录会话</p>
    </div>

    <!-- 会话列表 -->
    <div v-if="!loading && sessions.length > 0" class="sessions-list">
      <div
        v-for="session in sessions"
        :key="session.id"
        class="session-card"
        :class="{ 'current-session': session.is_current }"
      >
        <div class="session-icon">
          <el-icon :size="32">
            <Monitor v-if="session.device_type === 'web'" />
            <Setting v-else-if="session.device_type === 'admin'" />
            <Iphone v-else />
          </el-icon>
        </div>

        <div class="session-info">
          <div class="session-header">
            <h3 class="session-device">
              {{ session.device_name }}
              <el-tag v-if="session.is_current" type="success" size="small">当前设备</el-tag>
            </h3>
          </div>

          <div class="session-details">
            <div class="detail-item">
              <el-icon><Location /></el-icon>
              <span>{{ session.ip_address }}</span>
            </div>
            <div class="detail-item">
              <el-icon><Clock /></el-icon>
              <span>最后活跃: {{ formatTime(session.last_active) }}</span>
            </div>
            <div class="detail-item">
              <el-icon><Calendar /></el-icon>
              <span>登录时间: {{ formatTime(session.created_at) }}</span>
            </div>
          </div>
        </div>

        <div class="session-actions">
          <el-button
            v-if="!session.is_current"
            type="danger"
            size="small"
            plain
            @click="revokeSession(session.id)"
          >
            撤销
          </el-button>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <el-empty v-if="!loading && sessions.length === 0" description="暂无登录会话" />

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-container">
      <el-skeleton :rows="3" animated />
    </div>

    <!-- 批量操作 -->
    <div v-if="sessions.length > 1" class="batch-actions">
      <el-button type="danger" @click="revokeAllSessions"> 撤销所有其他设备 </el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Monitor, Setting, Iphone, Location, Clock, Calendar } from '@element-plus/icons-vue'
import { userApi } from '@/api/user'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'
import { formatDistanceToNow } from '@/utils/format'

const sessions = ref([])
const loading = ref(false)

onMounted(() => {
  loadSessions()
})

/**
   * 加载会话列表
   */
async function loadSessions() {
  loading.value = true
  try {
    const response = await userApi.getSessions()
    if (isSuccess(response)) {
      const data = getData(response)
      sessions.value = data.sessions
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    console.error('加载会话列表失败:', error)
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

/**
   * 撤销单个会话
   */
async function revokeSession(sessionId) {
  try {
    await ElMessageBox.confirm('撤销后该设备将需要重新登录，确定要撤销吗？', '撤销会话', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })

    const response = await userApi.revokeSession(sessionId)
    if (isSuccess(response)) {
      ElMessage.success('撤销成功')
      loadSessions()
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('撤销会话失败:', error)
      ElMessage.error('撤销失败')
    }
  }
}

/**
   * 撤销所有其他会话
   */
async function revokeAllSessions() {
  try {
    await ElMessageBox.confirm(
      '撤销后所有其他设备将需要重新登录，确定要撤销吗？',
      '撤销所有会话',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      },
    )

    const response = await userApi.revokeAllSessions()
    if (isSuccess(response)) {
      const data = getData(response)
      ElMessage.success(`已撤销 ${data.revoked_count} 个会话`)
      loadSessions()
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('撤销所有会话失败:', error)
      ElMessage.error('撤销失败')
    }
  }
}

/**
   * 格式化时间
   */
function formatTime(dateStr) {
  return formatDistanceToNow(dateStr)
}
</script>

<style scoped>
  .sessions-page {
    max-width: 900px;
    margin: 0 auto;
    padding: 24px;
  }

  .page-header {
    margin-bottom: 32px;
  }

  .page-title {
    font-size: 28px;
    font-weight: 600;
    color: var(--foreground);
    margin-bottom: 8px;
  }

  .page-description {
    font-size: 14px;
    color: var(--muted-foreground);
  }

  .sessions-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin-bottom: 24px;
  }

  .session-card {
    display: flex;
    align-items: flex-start;
    gap: 16px;
    padding: 20px;
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 12px;
    transition: all 0.3s ease;
  }

  .session-card:hover {
    border-color: var(--primary);
    box-shadow: 0 4px 12px rgba(90, 125, 110, 0.1);
  }

  .session-card.current-session {
    border-color: var(--primary);
    background: var(--secondary);
  }

  .session-icon {
    flex-shrink: 0;
    width: 48px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--muted);
    border-radius: 8px;
    color: var(--primary);
  }

  .session-info {
    flex: 1;
    min-width: 0;
  }

  .session-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
  }

  .session-device {
    font-size: 16px;
    font-weight: 500;
    color: var(--foreground);
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .session-details {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .detail-item {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: var(--muted-foreground);
  }

  .detail-item .el-icon {
    font-size: 14px;
  }

  .session-actions {
    flex-shrink: 0;
  }

  .loading-container {
    padding: 24px;
  }

  .batch-actions {
    display: flex;
    justify-content: center;
    padding: 24px 0;
    border-top: 1px solid var(--border);
  }

  /* 响应式 */
  @media (max-width: 768px) {
    .sessions-page {
      padding: 16px;
    }

    .session-card {
      flex-direction: column;
      gap: 12px;
    }

    .session-actions {
      width: 100%;
    }

    .session-actions .el-button {
      width: 100%;
    }
  }
</style>
