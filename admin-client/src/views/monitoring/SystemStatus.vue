<template>
  <PageContainer title="系统监控" description="实时监控系统运行状态、资源占用和用户活动">
    <template #actions>
      <el-button type="primary" :icon="Refresh" @click="handleRefreshAll"> 全部刷新 </el-button>
    </template>

    <el-row :gutter="20">
      <el-col :span="16" :xs="24">
        <SystemStatusMonitor ref="systemMonitorRef" class="monitor-card" />

        <el-row :gutter="20" class="mt-20">
          <el-col :span="24">
            <CacheStatusMonitor ref="cacheMonitorRef" class="monitor-card" />
          </el-col>
        </el-row>
      </el-col>

      <el-col :span="8" :xs="24">
        <UserActivityMonitor ref="userActivityRef" class="monitor-card" />

        <el-card class="mt-20 monitor-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span>系统信息</span>
            </div>
          </template>
          <div class="system-info-list">
            <div class="info-item">
              <span class="label">前端版本</span>
              <span class="value">{{ systemInfo.frontendVersion }}</span>
            </div>
            <div class="info-item">
              <span class="label">后端引擎</span>
              <span class="value">{{ systemInfo.backendEngine }}</span>
            </div>
            <div class="info-item">
              <span class="label">运行模式</span>
              <span class="value">
                <el-tag size="small" :type="runtimeTagType">
                  {{ systemInfo.runtimeMode }}
                </el-tag>
              </span>
            </div>
            <div class="info-item">
              <span class="label">认证模式</span>
              <span class="value">{{ authModeText }}</span>
            </div>
            <div class="info-item">
              <span class="label">部署环境</span>
              <span class="value">{{ systemInfo.deploymentEnv }}</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </PageContainer>
</template>

<script setup>
  import { ref, computed, onMounted, onUnmounted } from 'vue'
  import { Refresh } from '@element-plus/icons-vue'
  import { ElMessage } from 'element-plus'
  import PageContainer from '@/components/common/PageContainer.vue'
  import SystemStatusMonitor from '@/components/monitoring/SystemStatusMonitor.vue'
  import CacheStatusMonitor from '@/components/monitoring/CacheStatusMonitor.vue'
  import UserActivityMonitor from '@/components/monitoring/UserActivityMonitor.vue'
  import { useAdminStore } from '@/stores/admin'
  import websocket from '@/utils/websocket'
  import monitoringAPI from '@/api/admin/monitoring'

  const adminStore = useAdminStore()
  const WS_ENDPOINT = 'admin/monitoring'

  const systemMonitorRef = ref(null)
  const cacheMonitorRef = ref(null)
  const userActivityRef = ref(null)

  const systemInfo = ref({
    frontendVersion: import.meta.env.VITE_APP_VERSION || '--',
    backendEngine: '--',
    runtimeMode: '--',
    deploymentEnv: '--',
  })

  const authModeText = computed(() => {
    return adminStore.authMode === 'cookie' ? 'HttpOnly Cookie' : 'JWT Token'
  })

  const runtimeTagType = computed(() => {
    if (systemInfo.value.runtimeMode === 'Production') {
      return 'success'
    }
    if (systemInfo.value.runtimeMode === 'Development') {
      return 'info'
    }
    return 'warning'
  })

  const applySystemInfo = (data = {}) => {
    systemInfo.value = {
      frontendVersion: systemInfo.value.frontendVersion,
      backendEngine: data.backend_engine || data.backendEngine || '--',
      runtimeMode: data.runtime_mode || data.runtimeMode || '--',
      deploymentEnv: data.deployment_env || data.deploymentEnv || '--',
    }
  }

  const handleSystemInfoUpdate = data => {
    applySystemInfo(data || {})
  }

  const loadSystemInfoFallback = async () => {
    try {
      const snapshot = await monitoringAPI.getSnapshot()
      if (!snapshot) {
        return
      }
      applySystemInfo(snapshot.system_info || {})
    } catch {
      // Keep default values when fallback request fails.
    }
  }

  const setupSystemInfoWebSocket = () => {
    const token = adminStore.token
    if (!token && adminStore.authMode !== 'cookie') {
      return
    }

    const connected = websocket.connect(token, WS_ENDPOINT)
    if (!connected) {
      return
    }

    websocket.on('admin.system_info', handleSystemInfoUpdate, WS_ENDPOINT)
  }

  const cleanupSystemInfoWebSocket = () => {
    websocket.off('admin.system_info', handleSystemInfoUpdate, WS_ENDPOINT)
  }

  const handleRefreshAll = () => {
    ElMessage.success('正在触发全局监控数据刷新...')
    loadSystemInfoFallback()
    if (systemMonitorRef.value?.refresh) {
      systemMonitorRef.value.refresh()
      return
    }
    if (cacheMonitorRef.value?.refresh) {
      cacheMonitorRef.value.refresh()
      return
    }
    userActivityRef.value?.refresh?.()
  }

  onMounted(() => {
    loadSystemInfoFallback()
    setupSystemInfoWebSocket()
  })

  onUnmounted(() => {
    cleanupSystemInfoWebSocket()
  })
</script>

<style scoped>
  .monitor-card {
    margin-bottom: 20px;
  }

  .mt-20 {
    margin-top: 20px;
  }

  .system-info-list {
    display: flex;
    flex-direction: column;
    gap: 15px;
  }

  .info-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 14px;
  }

  .info-item .label {
    color: var(--el-text-color-secondary);
  }

  .info-item .value {
    color: var(--el-text-color-primary);
    font-weight: 500;
  }
</style>
