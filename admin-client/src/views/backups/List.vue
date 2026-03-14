<template>
  <PageContainer title="备份管理" description="管理数据库、媒体文件和图片的备份">
    <!-- Worker 状态提示 -->
    <el-alert
      v-if="celeryStatus.workers_online === false"
      title="Celery Worker 未运行"
      type="warning"
      :closable="false"
      show-icon
      style="margin-bottom: 20px"
    >
      <template #default>
        <p>当前 Celery Worker 未运行，备份将使用同步模式执行。</p>
        <p>如需启用异步备份，请启动 Celery Worker 服务。</p>
      </template>
    </el-alert>

    <!-- Worker 状态显示 -->
    <div v-if="celeryStatus.workers_online" class="worker-status">
      <el-tag type="success">
        <el-icon><CircleCheck /></el-icon>
        Celery Worker 在线 ({{ celeryStatus.worker_count }} 个)
      </el-tag>
      <el-tag type="info" style="margin-left: 10px">
        活跃任务: {{ celeryStatus.active_tasks }}
      </el-tag>
      <el-tag type="warning" style="margin-left: 10px">
        待处理: {{ celeryStatus.reserved_tasks }}
      </el-tag>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-cards">
      <el-row :gutter="20">
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-label">总备份数</div>
              <div class="stat-value">{{ stats.total_count || 0 }}</div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-label">已完成</div>
              <div class="stat-value success">
                {{ stats.completed_count || 0 }}
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-label">进行中</div>
              <div class="stat-value warning">
                {{ stats.running_count || 0 }}
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-label">失败</div>
              <div class="stat-value danger">{{ stats.failed_count || 0 }}</div>
            </div>
          </el-card>
        </el-col>
      </el-row>
      <el-row :gutter="20" style="margin-top: 20px">
        <el-col :span="12">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-label">总存储空间</div>
              <div class="stat-value">
                {{ formatFileSize(stats.total_size || 0) }}
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="12">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-label">最后备份时间</div>
              <div class="stat-value" style="font-size: 16px">
                {{ stats.last_backup_time ? formatDate(stats.last_backup_time) : '-' }}
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 操作区域 -->
    <div class="action-bar">
      <el-button type="primary" @click="showCreateDialog = true">
        <el-icon><Plus /></el-icon>
        创建备份
      </el-button>
      <el-button @click="loadBackupStats">
        <el-icon><Refresh /></el-icon>
        刷新统计
      </el-button>
      <el-button @click="loadCeleryStatus">
        <el-icon><Connection /></el-icon>
        检查 Worker
      </el-button>
    </div>

    <!-- 筛选区域 -->
    <SearchFilter v-model="filterForm" @search="handleSearch" @reset="handleReset">
      <el-form-item label="备份类型">
        <el-select
          v-model="filterForm.backup_type"
          placeholder="全部类型"
          clearable
          @change="handleSearch"
        >
          <el-option label="完整备份" value="full" />
          <el-option label="仅数据库" value="database" />
          <el-option label="仅媒体文件" value="media" />
        </el-select>
      </el-form-item>

      <el-form-item label="状态">
        <el-select
          v-model="filterForm.status"
          placeholder="全部状态"
          clearable
          @change="handleSearch"
        >
          <el-option label="待处理" value="pending" />
          <el-option label="进行中" value="running" />
          <el-option label="已完成" value="completed" />
          <el-option label="失败" value="failed" />
        </el-select>
      </el-form-item>
    </SearchFilter>

    <!-- 备份表格 -->
    <DataTable
      v-model:page="pagination.page"
      v-model:limit="pagination.page_size"
      :data="backupList"
      :loading="loading"
      :total="pagination.total"
      @change="loadBackupList"
    >
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="file_name" label="备份名称" min-width="200" show-overflow-tooltip />
      <el-table-column prop="backup_type" label="备份类型" width="120">
        <template #default="{ row }">
          <el-tag :type="getBackupTypeTagType(row.backup_type)">
            {{ getBackupTypeLabel(row.backup_type) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="getStatusTagType(row.status)">
            {{ getStatusLabel(row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="file_size_display" label="文件大小" width="120" />
      <el-table-column prop="created_by" label="创建者" width="120">
        <template #default="{ row }">
          {{ row.created_by?.username || '-' }}
        </template>
      </el-table-column>
      <el-table-column prop="created_at" label="创建时间" width="180">
        <template #default="{ row }">
          {{ formatDate(row.created_at) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="240" fixed="right">
        <template #default="{ row }">
          <el-button-group>
            <el-button
              v-if="row.status === 'completed'"
              type="primary"
              size="small"
              @click="handleDownload(row)"
            >
              <el-icon><Download /></el-icon>
              下载
            </el-button>
            <el-button type="info" size="small" @click="handleViewDetail(row)">
              <el-icon><View /></el-icon>
              详情
            </el-button>
            <el-button
              v-if="row.status !== 'running'"
              type="danger"
              size="small"
              @click="handleDelete(row)"
            >
              <el-icon><Delete /></el-icon>
              删除
            </el-button>
          </el-button-group>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 创建备份对话框 -->
    <el-dialog v-model="showCreateDialog" title="创建备份" width="500px" @close="resetCreateForm">
      <el-form :model="createForm" label-width="100px">
        <el-form-item label="备份类型">
          <el-radio-group v-model="createForm.backup_type">
            <el-radio value="full">完整备份</el-radio>
            <el-radio value="database">仅数据库</el-radio>
            <el-radio value="media">仅媒体文件</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="执行模式">
          <el-switch v-model="createForm.sync" active-text="同步执行" inactive-text="异步执行" />
        </el-form-item>
        <el-form-item>
          <el-alert title="提示" type="info" :closable="false" show-icon>
            <template #default>
              <p>完整备份将包含数据库和所有媒体文件。</p>
              <p v-if="celeryStatus.workers_online === false">
                <strong>注意：</strong>Celery Worker 未运行，将自动使用同步模式。
              </p>
              <p v-else>异步模式由后台任务执行，同步模式会阻塞直到完成。</p>
            </template>
          </el-alert>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreateDialog = false">取消</el-button>
        <el-button type="primary" :loading="creating" @click="handleCreateBackup">
          创建备份
        </el-button>
      </template>
    </el-dialog>

    <!-- 备份详情对话框 -->
    <el-dialog v-model="showDetailDialog" title="备份详情" width="600px">
      <el-descriptions v-if="currentBackup" :column="1" border>
        <el-descriptions-item label="备份ID">{{ currentBackup.id }}</el-descriptions-item>
        <el-descriptions-item label="备份名称">{{ currentBackup.file_name }}</el-descriptions-item>
        <el-descriptions-item label="备份类型">
          <el-tag :type="getBackupTypeTagType(currentBackup.backup_type)">
            {{ getBackupTypeLabel(currentBackup.backup_type) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="getStatusTagType(currentBackup.status)">
            {{ getStatusLabel(currentBackup.status) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="文件大小">{{
          currentBackup.file_size_display || '-'
        }}</el-descriptions-item>
        <el-descriptions-item label="校验码">{{
          currentBackup.checksum || '-'
        }}</el-descriptions-item>
        <el-descriptions-item label="创建者">{{
          currentBackup.created_by?.username || '-'
        }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{
          formatDate(currentBackup.created_at)
        }}</el-descriptions-item>
        <el-descriptions-item label="完成时间">{{
          formatDate(currentBackup.completed_at)
        }}</el-descriptions-item>
      </el-descriptions>
      <template #footer>
        <el-button
          v-if="currentBackup?.status === 'completed'"
          type="primary"
          @click="handleDownload(currentBackup)"
        >
          <el-icon><Download /></el-icon>
          下载
        </el-button>
        <el-button @click="showDetailDialog = false">关闭</el-button>
      </template>
    </el-dialog>
  </PageContainer>
</template>

<script setup>
  import backupAPI from '@/api/admin/backup'
  import DataTable from '@/components/common/DataTable.vue'
  import PageContainer from '@/components/common/PageContainer.vue'
  import SearchFilter from '@/components/common/SearchFilter.vue'
  import {
    Delete,
    Download,
    Plus,
    Refresh,
    View,
    CircleCheck,
    Connection,
  } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { onMounted, onUnmounted, reactive, ref } from 'vue'

  // 备份数据
  const backupList = ref([])
  const loading = ref(false)
  const creating = ref(false)

  // 统计数据
  const stats = ref({})

  // Celery 状态
  const celeryStatus = ref({
    workers_online: null,
    worker_count: 0,
    active_tasks: 0,
    scheduled_tasks: 0,
    reserved_tasks: 0,
  })

  // 轮询定时器
  let pollTimer = null

  // 筛选表单
  const filterForm = reactive({
    backup_type: '',
    status: '',
  })

  // 分页配置
  const pagination = reactive({
    page: 1,
    page_size: 20,
    total: 0,
  })

  // 对话框状态
  const showCreateDialog = ref(false)
  const showDetailDialog = ref(false)
  const currentBackup = ref(null)

  // 创建备份表单
  const createForm = reactive({
    backup_type: 'full',
    sync: false,
  })

  /**
   * 加载备份列表
   */
  const loadBackupList = async () => {
    loading.value = true
    try {
      const params = {
        page: pagination.page,
        page_size: pagination.page_size,
        backup_type: filterForm.backup_type || undefined,
        status: filterForm.status || undefined,
      }

      const response = await backupAPI.getBackupList(params)
      backupList.value = response.items
      pagination.total = response.total
    } catch (error) {
      console.error('Failed to load backup list:', error)
      ElMessage.error('加载备份列表失败')
    } finally {
      loading.value = false
    }
  }

  /**
   * 加载备份统计
   */
  const loadBackupStats = async () => {
    try {
      const response = await backupAPI.getBackupStats()
      stats.value = response
    } catch (error) {
      console.error('Failed to load backup stats:', error)
    }
  }

  /**
   * 加载 Celery 状态
   */
  const loadCeleryStatus = async () => {
    try {
      const response = await backupAPI.getCeleryStatus()
      celeryStatus.value = response
    } catch (error) {
      console.error('Failed to load celery status:', error)
      celeryStatus.value = {
        workers_online: false,
        worker_count: 0,
        active_tasks: 0,
        scheduled_tasks: 0,
        reserved_tasks: 0,
      }
    }
  }

  /**
   * 检查是否有待处理任务
   */
  const hasPendingTasks = () => {
    return backupList.value.some(
      backup => backup.status === 'pending' || backup.status === 'running'
    )
  }

  /**
   * 启动轮询
   */
  const startPolling = () => {
    if (pollTimer) {
      clearInterval(pollTimer)
    }
    pollTimer = setInterval(() => {
      if (hasPendingTasks()) {
        loadBackupList()
        loadBackupStats()
      }
    }, 5000)
  }

  /**
   * 停止轮询
   */
  const stopPolling = () => {
    if (pollTimer) {
      clearInterval(pollTimer)
      pollTimer = null
    }
  }

  /**
   * 处理搜索
   */
  const handleSearch = () => {
    pagination.page = 1
    loadBackupList()
  }

  /**
   * 处理重置
   */
  const handleReset = () => {
    filterForm.backup_type = ''
    filterForm.status = ''
    pagination.page = 1
    loadBackupList()
  }

  /**
   * 重置创建表单
   */
  const resetCreateForm = () => {
    createForm.backup_type = 'full'
    createForm.sync = false
  }

  /**
   * 处理创建备份
   */
  const handleCreateBackup = async () => {
    creating.value = true
    try {
      const response = await backupAPI.createBackup(createForm)
      const message = response.message || '备份任务已提交'
      ElMessage.success(message)
      showCreateDialog.value = false
      loadBackupList()
      loadBackupStats()
      loadCeleryStatus()

      if (response.execution_mode === 'async') {
        startPolling()
      }
    } catch (error) {
      console.error('Failed to create backup:', error)
      ElMessage.error(error.response?.data?.message || '创建备份失败')
    } finally {
      creating.value = false
    }
  }

  /**
   * 处理下载备份
   */
  const handleDownload = async backup => {
    try {
      const response = await backupAPI.downloadBackup(backup.id)
      const url = window.URL.createObjectURL(new Blob([response]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `${backup.file_name}.tar.gz`)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      ElMessage.success('下载开始')
    } catch (error) {
      console.error('Failed to download backup:', error)
      ElMessage.error('下载备份失败')
    }
  }

  /**
   * 处理查看详情
   */
  const handleViewDetail = async backup => {
    try {
      const response = await backupAPI.getBackupDetail(backup.id)
      currentBackup.value = response
      showDetailDialog.value = true
    } catch (error) {
      console.error('Failed to load backup detail:', error)
      ElMessage.error('加载备份详情失败')
    }
  }

  /**
   * 处理删除备份
   */
  const handleDelete = async backup => {
    try {
      await ElMessageBox.confirm(
        `确定要删除备份"${backup.file_name}"吗？此操作不可恢复。`,
        '确认删除',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
      )

      await backupAPI.deleteBackup(backup.id)
      ElMessage.success('删除备份成功')
      loadBackupList()
      loadBackupStats()
    } catch (error) {
      if (error !== 'cancel') {
        console.error('Failed to delete backup:', error)
        ElMessage.error('删除备份失败')
      }
    }
  }

  /**
   * 获取备份类型标签类型
   */
  const getBackupTypeTagType = type => {
    const map = {
      full: 'danger',
      database: 'primary',
      media: 'success',
    }
    return map[type] || 'info'
  }

  /**
   * 获取备份类型标签
   */
  const getBackupTypeLabel = type => {
    const map = {
      full: '完整备份',
      database: '仅数据库',
      media: '仅媒体文件',
    }
    return map[type] || type
  }

  /**
   * 获取状态标签类型
   */
  const getStatusTagType = status => {
    const map = {
      pending: 'info',
      running: 'warning',
      completed: 'success',
      failed: 'danger',
    }
    return map[status] || 'info'
  }

  /**
   * 获取状态标签
   */
  const getStatusLabel = status => {
    const map = {
      pending: '待处理',
      running: '进行中',
      completed: '已完成',
      failed: '失败',
    }
    return map[status] || status
  }

  /**
   * 格式化日期
   */
  const formatDate = dateString => {
    if (!dateString) {
      return '-'
    }
    const date = new Date(dateString)
    return date.toLocaleString('zh-CN')
  }

  /**
   * 格式化文件大小
   */
  const formatFileSize = bytes => {
    if (!bytes) {
      return '0 B'
    }
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  onMounted(() => {
    loadBackupList()
    loadBackupStats()
    loadCeleryStatus()
    startPolling()
  })

  onUnmounted(() => {
    stopPolling()
  })
</script>

<style scoped>
  .stats-cards {
    margin-bottom: 20px;
  }

  .stat-card {
    text-align: center;
  }

  .stat-content {
    padding: 10px 0;
  }

  .stat-label {
    font-size: 14px;
    color: #606266;
    margin-bottom: 8px;
  }

  .stat-value {
    font-size: 24px;
    font-weight: bold;
    color: #303133;
  }

  .stat-value.success {
    color: #67c23a;
  }

  .stat-value.warning {
    color: #e6a23c;
  }

  .stat-value.danger {
    color: #f56c6c;
  }

  .action-bar {
    margin-bottom: 20px;
  }

  .worker-status {
    margin-bottom: 20px;
  }
</style>
