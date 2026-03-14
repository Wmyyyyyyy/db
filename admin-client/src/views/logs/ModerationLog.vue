<template>
  <div class="moderation-log-list">
    <el-card class="search-card">
      <template #header>
        <div class="card-header">
          <span>审核日志</span>
        </div>
      </template>
      <el-form :inline="true" :model="filterForm">
        <el-form-item label="内容类型">
          <el-select
            v-model="filterForm.content_type"
            placeholder="全部类型"
            clearable
            @change="handleSearch"
          >
            <el-option label="博客" value="blog" />
            <el-option label="动态" value="dynamic" />
            <el-option label="评论" value="comment" />
          </el-select>
        </el-form-item>
        <el-form-item label="处理结果">
          <el-select
            v-model="filterForm.result"
            placeholder="全部结果"
            clearable
            @change="handleSearch"
          >
            <el-option label="通过" value="approved" />
            <el-option label="拒绝" value="rejected" />
            <el-option label="待审核" value="reviewing" />
          </el-select>
        </el-form-item>
        <el-form-item label="风险等级">
          <el-select
            v-model="filterForm.risk_level"
            placeholder="全部等级"
            clearable
            @change="handleSearch"
          >
            <el-option label="低风险" value="LOW" />
            <el-option label="中风险" value="MEDIUM" />
            <el-option label="高风险" value="HIGH" />
            <el-option label="严重" value="CRITICAL" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="handleReset">
            <el-icon><Refresh /></el-icon>
            重置
          </el-button>
          <el-button @click="goToPending">
            <el-icon><Document /></el-icon>
            审核队列
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-row :gutter="20" class="stats-row">
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-value">{{ stats.total }}</div>
            <div class="stat-label">总记录数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-value text-warning">{{ stats.reviewing }}</div>
            <div class="stat-label">待审核</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-value text-danger">{{ stats.rejected }}</div>
            <div class="stat-label">已拒绝</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-value text-success">{{ stats.approved }}</div>
            <div class="stat-label">已通过</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card class="table-card">
      <el-table v-loading="tableLoading" :data="logs" stripe border style="width: 100%">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column label="内容类型" width="100">
          <template #default="{ row }">
            <el-tag :type="contentTypeTag[row.content_type] || 'info'">
              {{ contentTypeLabel[row.content_type] || row.content_type }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="内容预览" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">
            <el-link
              v-if="row.content_id"
              type="primary"
              :underline="false"
              @click="goToContent(row)"
            >
              {{ row.content_preview || '-' }}
            </el-link>
            <span v-else>{{ row.content_preview || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="用户" width="120">
          <template #default="{ row }">
            {{ row.user_name || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="审核人" width="120">
          <template #default="{ row }">
            {{ row.moderator_name || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="风险等级" width="100">
          <template #default="{ row }">
            <el-tag :type="riskLevelTag[row.risk_level] || 'info'" size="small">
              {{ row.risk_level }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="处理结果" width="100">
          <template #default="{ row }">
            <el-tag :type="resultTag[row.result] || 'info'" size="small">
              {{ resultLabel[row.result] || row.result }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="敏感词" width="150">
          <template #default="{ row }">
            <template v-if="row.detected_words && row.detected_words.length > 0">
              <el-tag
                v-for="(word, index) in row.detected_words.slice(0, 3)"
                :key="index"
                size="small"
                type="warning"
                class="word-tag"
              >
                {{ word }}
              </el-tag>
              <span v-if="row.detected_words.length > 3" class="more-words">
                +{{ row.detected_words.length - 3 }}
              </span>
            </template>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="ip_address" label="IP地址" width="130" />
        <el-table-column prop="reason" label="拒绝理由" min-width="150" show-overflow-tooltip />
        <el-table-column label="时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
      </el-table>
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        @current-change="handlePageChange"
        @size-change="handleSizeChange"
      />
    </el-card>
  </div>
</template>

<script setup>
  import { ref, reactive, onMounted } from 'vue'
  import { ElMessage } from 'element-plus'
  import { useRouter } from 'vue-router'
  import { Search, Refresh, Document } from '@element-plus/icons-vue'
  import { sensitiveWordAPI } from '@/api/admin/sensitiveWord'

  const router = useRouter()

  const filterForm = reactive({
    content_type: '',
    result: '',
    risk_level: '',
  })

  const goToPending = () => {
    router.push('/content/moderation/pending')
  }

  const goToContent = row => {
    if (row.content_type === 'blog') {
      router.push('/content/blogs')
    } else if (row.content_type === 'comment') {
      router.push('/content/comments')
    } else if (row.content_type === 'dynamic') {
      ElMessage.info('动态内容管理页面开发中')
    }
  }

  const tableLoading = ref(false)
  const logs = ref([])
  const total = ref(0)
  const page = ref(1)
  const pageSize = ref(20)

  const stats = reactive({
    total: 0,
    reviewing: 0,
    rejected: 0,
    approved: 0,
  })

  const contentTypeLabel = {
    blog: '博客',
    dynamic: '动态',
    comment: '评论',
  }

  const contentTypeTag = {
    blog: 'primary',
    dynamic: 'success',
    comment: 'warning',
  }

  const riskLevelTag = {
    LOW: 'success',
    MEDIUM: 'warning',
    HIGH: 'danger',
    CRITICAL: 'danger',
  }

  const resultLabel = {
    approved: '通过',
    rejected: '拒绝',
    reviewing: '待审核',
  }

  const resultTag = {
    approved: 'success',
    rejected: 'danger',
    reviewing: 'warning',
  }

  const formatDate = dateStr => {
    if (!dateStr) {
      return '-'
    }
    const date = new Date(dateStr)
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  }

  const loadLogs = async () => {
    tableLoading.value = true
    try {
      const params = {
        page: page.value,
        page_size: pageSize.value,
        ...filterForm,
      }
      const response = await sensitiveWordAPI.getModerationLogs(params)
      logs.value = response.items || []
      total.value = response.total || 0
      // 优先使用后端返回的统计数据
      if (response.stats) {
        stats.total = response.stats.total
        stats.reviewing = response.stats.reviewing
        stats.rejected = response.stats.rejected
        stats.approved = response.stats.approved
      } else {
        updateStats()
      }
    } catch (error) {
      console.error('Load logs error:', error)
      ElMessage.error('加载审核日志失败')
    } finally {
      tableLoading.value = false
    }
  }

  const updateStats = () => {
    stats.total = total.value
    stats.reviewing = logs.value.filter(l => l.result === 'reviewing').length
    stats.rejected = logs.value.filter(l => l.result === 'rejected').length
    stats.approved = logs.value.filter(l => l.result === 'approved').length
  }

  const handleSearch = () => {
    page.value = 1
    loadLogs()
  }

  const handleReset = () => {
    filterForm.content_type = ''
    filterForm.result = ''
    filterForm.risk_level = ''
    handleSearch()
  }

  const handlePageChange = newPage => {
    page.value = newPage
    loadLogs()
  }

  const handleSizeChange = newSize => {
    pageSize.value = newSize
    page.value = 1
    loadLogs()
  }

  onMounted(() => {
    loadLogs()
  })
</script>

<style scoped>
  .moderation-log-list {
    padding: 20px;
  }

  .search-card {
    margin-bottom: 20px;
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .stats-row {
    margin-bottom: 20px;
  }

  .stat-card {
    height: 100px;
  }

  .stat-content {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    height: 100%;
  }

  .stat-value {
    font-size: 28px;
    font-weight: bold;
    color: #409eff;
  }

  .stat-value.text-warning {
    color: #e6a23c;
  }

  .stat-value.text-danger {
    color: #f56c6c;
  }

  .stat-value.text-success {
    color: #67c23a;
  }

  .stat-label {
    font-size: 14px;
    color: #909399;
    margin-top: 8px;
  }

  .table-card {
    margin-bottom: 20px;
  }

  .word-tag {
    margin-right: 4px;
    margin-bottom: 2px;
  }

  .more-words {
    color: #909399;
    font-size: 12px;
  }
</style>
