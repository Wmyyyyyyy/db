<template>
  <PageContainer title="反馈建议" description="管理用户提交的功能建议和反馈内容">
    <!-- 筛选和搜索 -->
    <SearchFilter v-model="filters" @search="loadFeedbacks" @reset="handleReset">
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
          <el-option label="已忽略" value="ignored" />
        </el-select>
      </el-form-item>

      <el-form-item label="类型">
        <el-select
          v-model="filters.type"
          placeholder="全部类型"
          clearable
          @change="handleFilterChange"
        >
          <el-option label="功能建议" value="suggestion" />
          <el-option label="程序错误" value="bug" />
          <el-option label="内容投诉" value="complaint" />
          <el-option label="其他" value="other" />
        </el-select>
      </el-form-item>
    </SearchFilter>

    <!-- 反馈列表表格 -->
    <DataTable
      v-model:page="currentPage"
      v-model:limit="pageSize"
      :data="feedbacks"
      :loading="loading"
      :total="total"
      @change="loadFeedbacks"
    >
      <el-table-column prop="id" label="ID" width="80" />

      <el-table-column label="反馈人" width="180">
        <template #default="{ row }">
          <div v-if="row.user" class="user-cell">
            <el-avatar :size="24" :src="row.user.avatar_url">
              {{ row.user.username.charAt(0) }}
            </el-avatar>
            <span class="ml-2">{{ row.user.username }}</span>
          </div>
          <div v-else class="text-gray-400">
            <span>匿名用户</span>
            <div v-if="row.email" class="text-xs">{{ row.email }}</div>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="反馈类型" width="120">
        <template #default="{ row }">
          <el-tag :type="getTypeStyle(row.type)" size="small">
            {{ row.type_display }}
          </el-tag>
        </template>
      </el-table-column>

      <el-table-column label="反馈内容" min-width="300" show-overflow-tooltip>
        <template #default="{ row }">
          <div class="content-preview">{{ row.content }}</div>
        </template>
      </el-table-column>

      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="getStatusStyle(row.status)" size="small">
            {{ row.status_display }}
          </el-tag>
        </template>
      </el-table-column>

      <el-table-column label="提交时间" width="170">
        <template #default="{ row }">
          {{ formatDateTime(row.created_at) }}
        </template>
      </el-table-column>

      <el-table-column label="操作" width="120" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="handleView(row)"> 查看详情 </el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 详情对话框 -->
    <el-dialog v-model="detailVisible" title="反馈详情" width="600px" destroy-on-close>
      <div v-if="selectedFeedback" class="feedback-detail">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="反馈类型">
            <el-tag :type="getTypeStyle(selectedFeedback.type)">
              {{ selectedFeedback.type_display }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="反馈用户">
            {{ selectedFeedback.user?.username || '匿名用户' }}
          </el-descriptions-item>
          <el-descriptions-item label="联系邮箱">
            {{ selectedFeedback.email || '未提供' }}
          </el-descriptions-item>
          <el-descriptions-item label="提交时间">
            {{ formatDateTime(selectedFeedback.created_at) }}
          </el-descriptions-item>
          <el-descriptions-item label="反馈内容">
            <div class="detail-content">{{ selectedFeedback.content }}</div>
          </el-descriptions-item>
          <el-descriptions-item label="当前状态">
            <el-tag :type="getStatusStyle(selectedFeedback.status)">
              {{ selectedFeedback.status_display }}
            </el-tag>
          </el-descriptions-item>

          <template v-if="selectedFeedback.status !== 'pending'">
            <el-descriptions-item label="处理人">
              {{ selectedFeedback.handler?.username }}
            </el-descriptions-item>
            <el-descriptions-item label="处理时间">
              {{ formatDateTime(selectedFeedback.handled_at) }}
            </el-descriptions-item>
            <el-descriptions-item label="处理说明">
              {{ selectedFeedback.handle_note || '无' }}
            </el-descriptions-item>
          </template>
        </el-descriptions>

        <!-- 处理表单 -->
        <div
          v-if="['pending', 'reviewing'].includes(selectedFeedback.status)"
          class="handle-section mt-4"
        >
          <h4 class="mb-2">处理反馈</h4>
          <el-form :model="handleForm" label-width="80px">
            <el-form-item label="处理状态">
              <el-radio-group v-model="handleForm.status">
                <el-radio label="reviewing">处理中</el-radio>
                <el-radio label="resolved">已解决</el-radio>
                <el-radio label="ignored">忽略</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="处理说明">
              <el-input
                v-model="handleForm.note"
                type="textarea"
                rows="3"
                placeholder="请输入处理说明..."
              />
            </el-form-item>
          </el-form>
        </div>
      </div>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="detailVisible = false">取消</el-button>
          <el-button
            v-if="selectedFeedback && ['pending', 'reviewing'].includes(selectedFeedback.status)"
            type="primary"
            :loading="submitting"
            @click="submitHandle"
          >
            确认处理
          </el-button>
        </div>
      </template>
    </el-dialog>
  </PageContainer>
</template>

<script setup>
  import { ref, reactive, onMounted } from 'vue'
  import { ElMessage } from 'element-plus'
  import { feedbackAPI } from '@/api/admin'
  import dayjs from 'dayjs'

  // 通用组件
  import PageContainer from '@/components/common/PageContainer.vue'
  import DataTable from '@/components/common/DataTable.vue'
  import SearchFilter from '@/components/common/SearchFilter.vue'

  // 状态
  const loading = ref(false)
  const feedbacks = ref([])
  const total = ref(0)
  const currentPage = ref(1)
  const pageSize = ref(20)

  // 筛选
  const filters = reactive({
    status: '',
    type: '',
  })

  // 详情和处理
  const detailVisible = ref(false)
  const selectedFeedback = ref(null)
  const submitting = ref(false)
  const handleForm = reactive({
    status: 'resolved',
    note: '',
  })

  /**
   * 加载反馈列表
   */
  const loadFeedbacks = async () => {
    loading.value = true
    try {
      const params = {
        page: currentPage.value,
        page_size: pageSize.value,
        ...filters,
      }
      const res = await feedbackAPI.getFeedbackList(params)
      if (res.code === 200) {
        feedbacks.value = res.data.items
        total.value = res.data.total
      }
    } catch (error) {
      console.error('Load feedbacks error:', error)
      ElMessage.error('加载列表失败')
    } finally {
      loading.value = false
    }
  }

  /**
   * 查看详情
   */
  const handleView = async row => {
    try {
      const res = await feedbackAPI.getFeedbackDetail(row.id)
      if (res.code === 200) {
        selectedFeedback.value = res.data
        handleForm.status = res.data.status === 'pending' ? 'resolved' : res.data.status
        handleForm.note = res.data.handle_note || ''
        detailVisible.value = true
      }
    } catch (error) {
      ElMessage.error('获取详情失败')
    }
  }

  /**
   * 提交处理
   */
  const submitHandle = async () => {
    if (!selectedFeedback.value) {
      return
    }

    submitting.value = true
    try {
      const res = await feedbackAPI.handleFeedback(selectedFeedback.value.id, handleForm)
      if (res.code === 200) {
        ElMessage.success('处理成功')
        detailVisible.value = false
        loadFeedbacks()
      }
    } catch (error) {
      ElMessage.error('处理失败')
    } finally {
      submitting.value = false
    }
  }

  /**
   * 筛选变更
   */
  const handleFilterChange = () => {
    currentPage.value = 1
    loadFeedbacks()
  }

  /**
   * 重置筛选
   */
  const handleReset = () => {
    filters.status = ''
    filters.type = ''
    handleFilterChange()
  }

  /**
   * 样式工具
   */
  const getTypeStyle = type => {
    const styles = {
      suggestion: 'success',
      bug: 'danger',
      complaint: 'warning',
      other: 'info',
    }
    return styles[type] || 'info'
  }

  const getStatusStyle = status => {
    const styles = {
      pending: 'info',
      reviewing: 'warning',
      resolved: 'success',
      ignored: 'info',
    }
    return styles[status] || 'info'
  }

  const formatDateTime = date => {
    return date ? dayjs(date).format('YYYY-MM-DD HH:mm:ss') : '-'
  }

  onMounted(() => {
    loadFeedbacks()
  })
</script>

<style scoped>
  .user-cell {
    display: flex;
    align-items: center;
  }
  .ml-2 {
    margin-left: 8px;
  }
  .mt-4 {
    margin-top: 16px;
  }
  .mb-2 {
    margin-bottom: 8px;
  }
  .detail-content {
    white-space: pre-wrap;
    word-break: break-all;
    max-height: 200px;
    overflow-y: auto;
  }
  .content-preview {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
