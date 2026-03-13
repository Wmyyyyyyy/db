<template>
  <PageContainer title="登录设备管理" description="管理您在不同设备上的登录会话">
    <template #actions>
      <el-button v-if="sessions.length > 1" type="danger" @click="handleRevokeAll">
        撤销所有其他设备
      </el-button>
    </template>

    <!-- 会话列表 -->
    <div v-loading="loading" class="session-container">
      <div v-if="sessions.length > 0" class="session-list">
        <div
          v-for="session in sessions"
          :key="session.id"
          class="session-item"
          :class="{ 'current-session': session.is_current }"
        >
          <div class="session-icon">
            <el-icon :size="24">
              <Monitor v-if="session.device_type === 'web'" />
              <Setting v-else-if="session.device_type === 'admin'" />
              <Iphone v-else />
            </el-icon>
          </div>

          <div class="session-info">
            <div class="session-header">
              <h3 class="session-device">
                {{ session.device_name }}
                <el-tag v-if="session.is_current" type="success" size="small" effect="plain">
                  当前设备
                </el-tag>
              </h3>
            </div>

            <div class="session-details">
              <div class="detail-item">
                <el-icon><Location /></el-icon>
                <span>IP: {{ session.ip_address }}</span>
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
              撤销会话
            </el-button>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <el-empty v-else-if="!loading" description="暂无登录会话" />
    </div>
  </PageContainer>
</template>

<script setup>
  import { userApi } from '@/api/admin/user'
  import { Calendar, Clock, Iphone, Location, Monitor, Setting } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { onMounted, ref } from 'vue'
  // 导入通用组件
  import PageContainer from '@/components/common/PageContainer.vue'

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
      sessions.value = response.sessions || []
    } catch (error) {
      console.error('加载会话列表失败:', error)
      ElMessage.error(error.message || '加载失败')
    } finally {
      loading.value = false
    }
  }

  /**
   * 撤销单个会话
   */
  async function handleRevoke(sessionId) {
    try {
      await ElMessageBox.confirm('撤销后该设备将需要重新登录，确定要撤销吗？', '撤销会话', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      await userApi.revokeSession(sessionId)
      ElMessage.success('撤销成功')
      loadSessions()
    } catch (error) {
      if (error !== 'cancel') {
        console.error('撤销会话失败:', error)
        ElMessage.error(error.message || '撤销失败')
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
      ElMessage.success(`已撤销 ${response.revoked_count} 个会话`)
      loadSessions()
    } catch (error) {
      if (error !== 'cancel') {
        console.error('撤销所有会话失败:', error)
        ElMessage.error(error.message || '撤销失败')
      }
    }
  }

  /**
   * 格式化时间
   */
  function formatTime(dateStr) {
    if (!dateStr) {
      return ''
    }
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
  .session-container {
    min-height: 400px;
  }

  .session-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
    gap: 20px;
  }

  .session-item {
    display: flex;
    align-items: flex-start;
    gap: 16px;
    padding: 24px;
    background: #fff;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    transition: all 0.3s ease;
  }

  .session-item:hover {
    border-color: #3b82f6;
    box-shadow: 0 4px 12px rgba(59, 130, 246, 0.08);
  }

  .session-item.current-session {
    border-color: #10b981;
    background: #f0fdf4;
  }

  .session-icon {
    flex-shrink: 0;
    width: 48px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #f1f5f9;
    border-radius: 10px;
    color: #3b82f6;
  }

  .current-session .session-icon {
    background: #dcfce7;
    color: #10b981;
  }

  .session-info {
    flex: 1;
    min-width: 0;
  }

  .session-header {
    margin-bottom: 12px;
  }

  .session-device {
    font-size: 16px;
    font-weight: 600;
    color: #1e293b;
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
  }

  .session-details {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .detail-item {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: #64748b;
  }

  .detail-item .el-icon {
    font-size: 14px;
  }

  .session-actions {
    flex-shrink: 0;
    align-self: center;
  }

  /* 响应式 */
  @media (max-width: 768px) {
    .session-list {
      grid-template-columns: 1fr;
    }

    .session-item {
      padding: 16px;
    }
  }
</style>
