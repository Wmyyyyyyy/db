<template>
  <div class="report-list">
    <h1 class="page-title">举报处理</h1>
    
    <!-- Filter -->
    <el-card class="filter-card" shadow="never">
      <el-form :inline="true" :model="filterForm" class="filter-form">
        <el-form-item label="状态">
          <el-select
            v-model="filterForm.status"
            placeholder="全部状态"
            clearable
            @change="handleSearch"
          >
            <el-option label="待处理" value="pending" />
            <el-option label="已处理" value="processed" />
            <el-option label="已忽略" value="ignored" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="内容类型">
          <el-select
            v-model="filterForm.content_type"
            placeholder="全部类型"
            clearable
            @change="handleSearch"
          >
            <el-option label="博客" value="blog" />
            <el-option label="问题" value="question" />
            <el-option label="答案" value="answer" />
            <el-option label="评论" value="comment" />
          </el-select>
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
    
    <!-- Report Table -->
    <el-card class="table-card" shadow="never">
      <el-table
        :data="reportList"
        v-loading="loading"
        style="width: 100%"
        stripe
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="reporter" label="举报者" width="120">
          <template #default="{ row }">
            {{ row.reporter?.username || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="content_type" label="内容类型" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.content_type === 'blog'" type="primary" size="small">博客</el-tag>
            <el-tag v-else-if="row.content_type === 'question'" type="success" size="small">问题</el-tag>
            <el-tag v-else-if="row.content_type === 'answer'" type="info" size="small">答案</el-tag>
            <el-tag v-else type="warning" size="small">评论</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="reason" label="举报原因" min-width="150" show-overflow-tooltip />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.status === 'pending'" type="warning" size="small">待处理</el-tag>
            <el-tag v-else-if="row.status === 'processed'" type="success" size="small">已处理</el-tag>
            <el-tag v-else type="info" size="small">已忽略</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="举报时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button
              type="primary"
              size="small"
              link
              @click="handleViewDetail(row)"
            >
              查看详情
            </el-button>
            <el-button
              v-if="row.status === 'pending'"
              type="success"
              size="small"
              link
              @click="handleProcess(row)"
            >
              处理
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- Pagination -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.page_size"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>
    
    <!-- Detail Dialog -->
    <el-dialog
      v-model="detailDialogVisible"
      title="举报详情"
      width="600px"
    >
      <el-descriptions v-if="currentReport" :column="1" border>
        <el-descriptions-item label="举报者">
          {{ currentReport.reporter?.username || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="内容类型">
          {{ getContentTypeLabel(currentReport.content_type) }}
        </el-descriptions-item>
        <el-descriptions-item label="内容ID">
          {{ currentReport.content_id }}
        </el-descriptions-item>
        <el-descriptions-item label="举报原因">
          {{ currentReport.reason }}
        </el-descriptions-item>
        <el-descriptions-item label="举报时间">
          {{ formatDate(currentReport.created_at) }}
        </el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag v-if="currentReport.status === 'pending'" type="warning">待处理</el-tag>
          <el-tag v-else-if="currentReport.status === 'processed'" type="success">已处理</el-tag>
          <el-tag v-else type="info">已忽略</el-tag>
        </el-descriptions-item>
        <el-descriptions-item v-if="currentReport.handle_result" label="处理结果">
          {{ currentReport.handle_result }}
        </el-descriptions-item>
      </el-descriptions>
    </el-dialog>
    
    <!-- Process Dialog -->
    <el-dialog
      v-model="processDialogVisible"
      title="处理举报"
      width="500px"
    >
      <el-form
        ref="processFormRef"
        :model="processForm"
        :rules="processFormRules"
        label-width="100px"
      >
        <el-form-item label="处理方式" prop="action">
          <el-radio-group v-model="processForm.action">
            <el-radio value="delete">删除内容</el-radio>
            <el-radio value="warn">警告用户</el-radio>
            <el-radio value="ignore">忽略举报</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="处理说明" prop="result">
          <el-input
            v-model="processForm.result"
            type="textarea"
            :rows="3"
            placeholder="请输入处理说明"
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="processDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleProcessSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import reportAPI from '@/api/admin/report'

const reportList = ref([])
const loading = ref(false)
const detailDialogVisible = ref(false)
const processDialogVisible = ref(false)
const currentReport = ref(null)
const processFormRef = ref(null)

const filterForm = reactive({
  status: '',
  content_type: '',
})

const pagination = reactive({
  page: 1,
  page_size: 20,
  total: 0,
})

const processForm = reactive({
  action: 'delete',
  result: '',
})

const processFormRules = {
  action: [
    { required: true, message: '请选择处理方式', trigger: 'change' },
  ],
  result: [
    { required: true, message: '请输入处理说明', trigger: 'blur' },
  ],
}

const loadReportList = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      page_size: pagination.page_size,
      status: filterForm.status || undefined,
      content_type: filterForm.content_type || undefined,
    }
    
    const response = await reportAPI.getReportList(params)
    if (response.code === 200) {
      reportList.value = response.data.items
      pagination.total = response.data.total
    }
  } catch (error) {
    console.error('Failed to load report list:', error)
    ElMessage.error('加载举报列表失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadReportList()
}

const handleReset = () => {
  filterForm.status = ''
  filterForm.content_type = ''
  pagination.page = 1
  loadReportList()
}

const handlePageChange = (page) => {
  pagination.page = page
  loadReportList()
}

const handleSizeChange = (size) => {
  pagination.page_size = size
  pagination.page = 1
  loadReportList()
}

const handleViewDetail = (report) => {
  currentReport.value = report
  detailDialogVisible.value = true
}

const handleProcess = (report) => {
  currentReport.value = report
  processForm.action = 'delete'
  processForm.result = ''
  processDialogVisible.value = true
}

const handleProcessSubmit = async () => {
  if (!processFormRef.value) return
  
  try {
    await processFormRef.value.validate()
    
    const data = {
      action: processForm.action,
      result: processForm.result,
    }
    
    const response = await reportAPI.handleReport(currentReport.value.id, data)
    if (response.code === 200) {
      ElMessage.success('处理成功')
      processDialogVisible.value = false
      loadReportList()
    }
  } catch (error) {
    if (error instanceof Error) {
      console.log('Validation failed')
    } else {
      console.error('Failed to process report:', error)
      ElMessage.error('处理失败')
    }
  }
}

const getContentTypeLabel = (type) => {
  const labels = {
    blog: '博客',
    question: '问题',
    answer: '答案',
    comment: '评论',
  }
  return labels[type] || type
}

const formatDate = (dateString) => {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN')
}

onMounted(() => {
  loadReportList()
})
</script>

<style scoped>
.report-list {
  padding: 24px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 24px 0;
  font-family: 'Noto Serif TC', serif;
}

.filter-card {
  margin-bottom: 16px;
}

.filter-form {
  margin-bottom: 0;
}

.table-card {
  margin-bottom: 16px;
}

.pagination-container {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}

@media (max-width: 768px) {
  .report-list {
    padding: 16px;
  }
  
  .page-title {
    font-size: 20px;
    margin-bottom: 16px;
  }
  
  .filter-form {
    display: block;
  }
  
  .filter-form :deep(.el-form-item) {
    display: block;
    margin-right: 0;
  }
  
  .pagination-container {
    justify-content: center;
  }
}
</style>
