<template>
  <div class="session-management">
    <el-card class="page-header">
      <div class="header-content">
        <div>
          <h1 class="page-title">登录设备管理</h1>
          <p class="page-description">管理您在不同设备上的登录会话</p>
        </div>
        <el-button
          v-if="sessions.length > 1"
          type="danger"
          @click="handleRevokeAll"
        >
          撤销所有其他设备
        </el-button>
      </div>
    </el-card>

    <!-- 会话列表 -->
    <el-card v-loading="loading" class="session-list-card">
      <div v-if="!loading && sessions.length > 0" class="session-list">
        <div
          v-for="session in sessions"
          :key="session.id"
          class="session-item"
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
                <el-tag v-if="session.is_current" type="success" size="small">
                  当前设备
                </el-tag>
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
              @click="handleRevoke(session.id)"
            >
              撤销
            </el-button>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <el-empty
        v-if="!loading && sessions.length === 0"
        description="暂无登录会话"
      />
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Monitor,
  Setting,
  Iphone,
  Location,
  Clock,
  Calendar,
} from '@element-plus/icons-vue'
import { userApi } from '@/api/admin/user'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'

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
async function handleRevoke(sessionId) {
  try {
    await ElMessageBox.confirm(
      '撤销后该设备将需要重新登录，确定要撤销吗？',
      '撤销会话',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )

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
async function handleRevokeAll() {
  try {
    await ElMessageBox.confirm(
      '撤销后所有其他设备将需要重新登录，确定要撤销吗？',
      '撤销所有会话',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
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
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const now = new Date()
  const diff = now - date
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (days > 0) {
    return `${days}天前`
  } else if (hours > 0) {
    return `${hours}小时前`
  } else if (minutes > 0) {
    return `${minutes}分钟前`
  } else {
    return '刚刚'
  }
}
</script>

<style scoped>
.session-management {
  padding: 20px;
}

.page-header {
  margin-bottom: 20px;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 8px 0;
}

.page-description {
  font-size: 14px;
  color: #909399;
  margin: 0;
}

.session-list-card {
  min-height: 400px;
}

.session-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.session-item {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 20px;
  background: #f5f7fa;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  transition: all 0.3s ease;
}

.session-item:hover {
  border-color: #409eff;
  box-shadow: 0 2px 12px rgba(64, 158, 255, 0.1);
}

.session-item.current-session {
  border-color: #67c23a;
  background: #f0f9ff;
}

.session-icon {
  flex-shrink: 0;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  border-radius: 8px;
  color: #409eff;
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
  color: #303133;
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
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
  color: #606266;
}

.detail-item .el-icon {
  font-size: 14px;
  color: #909399;
}

.session-actions {
  flex-shrink: 0;
}

/* 响应式 */
@media (max-width: 768px) {
  .session-management {
    padding: 12px;
  }

  .header-content {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .session-item {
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
