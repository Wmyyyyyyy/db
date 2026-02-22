<template>
  <PageContainer
    title="系统监控"
    description="实时监控系统运行状态、资源占用及用户活动"
  >
    <template #extra>
      <el-button type="primary" :icon="Refresh" @click="handleRefreshAll">
        全部刷新
      </el-button>
    </template>

    <el-row :gutter="20">
      <!-- 左侧：系统基础状态与性能指标 -->
      <el-col :span="16" :xs="24">
        <SystemStatusMonitor ref="systemMonitorRef" class="monitor-card" />

        <el-row :gutter="20" class="mt-20">
          <el-col :span="24">
            <CacheStatusMonitor ref="cacheMonitorRef" class="monitor-card" />
          </el-col>
        </el-row>
      </el-col>

      <!-- 右侧：实时用户活动 -->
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
              <span class="value">v1.2.0</span>
            </div>
            <div class="info-item">
              <span class="label">后端引擎</span>
              <span class="value">Django 4.2 / Ninja</span>
            </div>
            <div class="info-item">
              <span class="label">运行模式</span>
              <span class="value">
                <el-tag size="small" type="success">Production</el-tag>
              </span>
            </div>
            <div class="info-item">
              <span class="label">认证模式</span>
              <span class="value">{{ authModeText }}</span>
            </div>
            <div class="info-item">
              <span class="label">部署环境</span>
              <span class="value">Docker / Kubernetes</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </PageContainer>
</template>

<script setup>
import { ref, computed } from "vue";
import { Refresh } from "@element-plus/icons-vue";
import { ElMessage } from "element-plus";
import PageContainer from "@/components/common/PageContainer.vue";
import SystemStatusMonitor from "@/components/monitoring/SystemStatusMonitor.vue";
import CacheStatusMonitor from "@/components/monitoring/CacheStatusMonitor.vue";
import UserActivityMonitor from "@/components/monitoring/UserActivityMonitor.vue";
import { useAdminStore } from "@/stores/admin";

const adminStore = useAdminStore();

const systemMonitorRef = ref(null);
const cacheMonitorRef = ref(null);
const userActivityRef = ref(null);

const authModeText = computed(() => {
  return adminStore.authMode === "cookie" ? "HttpOnly Cookie" : "JWT Token";
});

const handleRefreshAll = () => {
  ElMessage.success("正在触发全局监控数据更新...");
  // 通过 refs 触发各组件的刷新逻辑（如果组件暴露了相关方法）
  if (cacheMonitorRef.value && cacheMonitorRef.value.refreshCache) {
    cacheMonitorRef.value.refreshCache();
  }
};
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
