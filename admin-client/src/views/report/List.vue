<template>
  <PageContainer title="举报管理" description="管理用户提交的举报内容">
    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :span="6" :xs="12" :sm="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon pending">
              <el-icon><Clock /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ stats.pending }}</div>
              <div class="stat-label">待处理</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6" :xs="12" :sm="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon resolved">
              <el-icon><Check /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ stats.resolved }}</div>
              <div class="stat-label">已处理</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6" :xs="12" :sm="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon rejected">
              <el-icon><Close /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ stats.rejected }}</div>
              <div class="stat-label">已驳回</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6" :xs="12" :sm="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon total">
              <el-icon><Document /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ stats.total }}</div>
              <div class="stat-label">总举报数</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 筛选和搜索 -->
    <SearchFilter v-model="filters" @search="loadReports" @reset="handleReset">
      <el-form-item label="状态">
        <el-select
          v-model="filters.status"
          placeholder="全部状态"
          clearable
          @change="handleFilterChange"
        >
          <el-option label="待处理" value="pending" />
          <el-option label="处理中" value="reviewing" />
          <el-option label="已处理" value="resolved" />
          <el-option label="已驳回" value="rejected" />
        </el-select>
      </el-form-item>

      <el-form-item label="内容类型">
        <el-select
          v-model="filters.content_type"
          placeholder="全部类型"
          clearable
          @change="handleFilterChange"
        >
          <el-option label="博客" value="blog" />
          <el-option label="评论" value="comment" />
          <el-option label="用户" value="user" />
          <el-option label="专栏" value="column" />
          <el-option label="动态" value="dynamic" />
        </el-select>
      </el-form-item>
    </SearchFilter>

    <!-- 举报列表表格 -->
    <DataTable
      v-model:page="currentPage"
      v-model:limit="pageSize"
      :data="reports"
      :loading="loading"
      :total="total"
      @change="loadReports"
    >
      <el-table-column prop="id" label="ID" width="80" />

      <el-table-column label="举报人" width="150">
        <template #default="{ row }">
          <div class="user-cell">
            <el-avatar :size="32" :src="row.reporter?.avatar_url">
              {{ row.reporter?.username?.charAt(0) }}
            </el-avatar>
            <span class="ml-2">{{ row.reporter?.username }}</span>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="被举报内容" min-width="200">
        <template #default="{ row }">
          <div>
            <el-tag size="small" class="mb-1">
              {{ row.content_type_display || row.content_type }}
            </el-tag>
            <div class="text-sm text-gray-600">{{ row.content_title }}</div>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="内容作者" width="150">
        <template #default="{ row }">
          <div v-if="row.content_author" class="user-cell">
            <el-avatar :size="32" :src="row.content_author?.avatar_url">
              {{ row.content_author?.username?.charAt(0) }}
            </el-avatar>
            <span class="ml-2">{{ row.content_author?.username }}</span>
          </div>
          <span v-else class="text-gray-400">-</span>
        </template>
      </el-table-column>

      <el-table-column label="举报原因" width="120">
        <template #default="{ row }">
          <el-tag type="warning" size="small">
            {{ row.reason_display }}
          </el-tag>
        </template>
      </el-table-column>

      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="getStatusType(row.status)" size="small">
            {{ row.status_display }}
          </el-tag>
        </template>
      </el-table-column>

      <el-table-column label="提交时间" width="180">
        <template #default="{ row }">
          {{ formatDateTime(row.created_at) }}
        </template>
      </el-table-column>

      <el-table-column label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" size="small" @click="handleView(row)"> 查看详情 </el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 详情对话框 -->
    <ReportDetailDialog
      v-model:visible="detailDialogVisible"
      :report-id="selectedReportId"
      @handled="handleReportHandled"
    />
  </PageContainer>
</template>

<script setup>
  import { reportApi } from '@/api/report'
  import { Check, Clock, Close, Document } from '@element-plus/icons-vue'
  import { ElMessage } from 'element-plus'
  import { onMounted, ref } from 'vue'
  import ReportDetailDialog from './ReportDetailDialog.vue'
  // 导入通用组件
  import DataTable from '@/components/common/DataTable.vue'
  import PageContainer from '@/components/common/PageContainer.vue'
  import SearchFilter from '@/components/common/SearchFilter.vue'

  // 状态
  const loading = ref(false)
  const reports = ref([])
  const stats = ref({
    total: 0,
    pending: 0,
    reviewing: 0,
    resolved: 0,
    rejected: 0,
  })

  // 筛选条件
  const filters = ref({
    status: '',
    content_type: '',
  })

  // 分页
  const currentPage = ref(1)
  const pageSize = ref(20)
  const total = ref(0)

  // 详情对话框
  const detailDialogVisible = ref(false)
  const selectedReportId = ref(null)
  let latestReportRequestId = 0

  const normalizeStatsPayload = payload => {
    const byStatus = payload?.by_status || {}
    return {
      total: Number(payload?.total || 0),
      pending: Number(payload?.pending ?? byStatus.pending ?? 0),
      reviewing: Number(payload?.reviewing ?? byStatus.reviewing ?? 0),
      resolved: Number(payload?.resolved ?? byStatus.resolved ?? byStatus.processed ?? 0),
      rejected: Number(payload?.rejected ?? byStatus.rejected ?? 0),
    }
  }

  /**
   * 加载统计数据
   */
  const loadStats = async () => {
    try {
      const response = await reportApi.getReportStats()
      stats.value = normalizeStatsPayload(response)
    } catch (error) {
      console.error('加载统计数据失败:', error)
    }
  }

  /**
   * 加载举报列表
   */
  const loadReports = async () => {
    const requestId = ++latestReportRequestId
    loading.value = true
    try {
      const response = await reportApi.getReports({
        status: filters.value.status,
        content_type: filters.value.content_type,
        page: currentPage.value,
        page_size: pageSize.value,
      })

      if (requestId !== latestReportRequestId) {
        return
      }
      reports.value = response.items || []
      total.value = response.total || 0
    } catch (error) {
      console.error('加载举报列表失败:', error)
      ElMessage.error('加载举报列表失败')
    } finally {
      if (requestId === latestReportRequestId) {
        loading.value = false
      }
    }
  }

  /**
   * 筛选条件变化
   */
  const handleFilterChange = () => {
    currentPage.value = 1
    loadReports()
  }

  /**
   * 重置筛选条件
   */
  const handleReset = () => {
    filters.value = {
      status: '',
      content_type: '',
    }
    currentPage.value = 1
    loadReports()
  }

  /**
   * 查看举报详情
   */
  const handleView = report => {
    selectedReportId.value = report.id
    detailDialogVisible.value = true
  }

  /**
   * 举报处理完成回调
   */
  const handleReportHandled = () => {
    loadReports()
    loadStats()
  }

  /**
   * 获取状态标签类型
   */
  const getStatusType = status => {
    const typeMap = {
      pending: 'warning',
      reviewing: 'info',
      resolved: 'success',
      processed: 'success',
      rejected: 'danger',
      ignored: 'danger',
    }
    return typeMap[status] || 'info'
  }

  /**
   * 格式化日期时间
   */
  const formatDateTime = dateString => {
    if (!dateString) {
      return '-'
    }
    const date = new Date(dateString)
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // 初始化
  onMounted(() => {
    loadStats()
    loadReports()
  })
</script>

<style scoped>
  .stats-row {
    margin-bottom: 24px;
  }

  .stat-card {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .stat-icon {
    width: 48px;
    height: 48px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 24px;
  }

  .stat-icon.pending {
    background: #fef0c7;
    color: #f79009;
  }

  .stat-icon.resolved {
    background: #d1fae5;
    color: #10b981;
  }

  .stat-icon.rejected {
    background: #fee2e2;
    color: #ef4444;
  }

  .stat-icon.total {
    background: #dbeafe;
    color: #3b82f6;
  }

  .stat-content {
    flex: 1;
  }

  .stat-value {
    font-size: 24px;
    font-weight: 600;
    color: #303133;
    line-height: 1;
    margin-bottom: 4px;
  }

  .stat-label {
    font-size: 14px;
    color: #909399;
  }

  .user-cell {
    display: flex;
    align-items: center;
  }

  /* 响应式调整 */
  @media (max-width: 768px) {
    .stats-row .el-col {
      margin-bottom: 16px;
    }
  }
</style>
