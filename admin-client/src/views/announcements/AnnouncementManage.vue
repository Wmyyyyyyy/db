<template>
  <div class="announcement-manage">
    <h1 class="page-title">公告管理</h1>
    
    <!-- Actions -->
    <el-card class="action-card" shadow="never">
      <el-button type="primary" :icon="Plus" @click="handleCreate">创建公告</el-button>
    </el-card>
    
    <!-- Announcement Table -->
    <el-card class="table-card" shadow="never">
      <el-table
        :data="announcementList"
        v-loading="loading"
        style="width: 100%"
        stripe
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="title" label="标题" min-width="150" />
        <el-table-column prop="type" label="类型" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.type === 'notice'" type="info" size="small">通知</el-tag>
            <el-tag v-else-if="row.type === 'warning'" type="warning" size="small">警告</el-tag>
            <el-tag v-else type="danger" size="small">重要</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.status === 'published'" type="success" size="small">已发布</el-tag>
            <el-tag v-else type="info" size="small">草稿</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="start_time" label="开始时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.start_time) }}
          </template>
        </el-table-column>
        <el-table-column prop="end_time" label="结束时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.end_time) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="250" fixed="right">
          <template #default="{ row }">
            <el-button
              type="primary"
              size="small"
              link
              @click="handleEdit(row)"
            >
              编辑
            </el-button>
            <el-button
              v-if="row.status === 'draft'"
              type="success"
              size="small"
              link
              @click="handlePublish(row)"
            >
              发布
            </el-button>
            <el-button
              type="danger"
              size="small"
              link
              @click="handleDelete(row)"
            >
              删除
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
    
    <!-- Create/Edit Dialog -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="700px"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入公告标题" />
        </el-form-item>
        <el-form-item label="内容" prop="content">
          <el-input
            v-model="form.content"
            type="textarea"
            :rows="5"
            placeholder="请输入公告内容"
          />
        </el-form-item>
        <el-form-item label="类型" prop="type">
          <el-radio-group v-model="form.type">
            <el-radio value="notice">通知</el-radio>
            <el-radio value="warning">警告</el-radio>
            <el-radio value="important">重要</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="有效期" prop="dateRange">
          <el-date-picker
            v-model="form.dateRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            style="width: 100%"
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import announcementAPI from '@/api/admin/announcement'

const announcementList = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const formRef = ref(null)

const pagination = reactive({
  page: 1,
  page_size: 20,
  total: 0,
})

const form = reactive({
  id: null,
  title: '',
  content: '',
  type: 'notice',
  dateRange: null,
})

const formRules = {
  title: [
    { required: true, message: '请输入公告标题', trigger: 'blur' },
  ],
  content: [
    { required: true, message: '请输入公告内容', trigger: 'blur' },
  ],
  type: [
    { required: true, message: '请选择公告类型', trigger: 'change' },
  ],
}

const dialogTitle = ref('创建公告')

const loadAnnouncementList = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      page_size: pagination.page_size,
    }
    
    const response = await announcementAPI.getAnnouncementList(params)
    if (response.code === 200) {
      announcementList.value = response.data.items
      pagination.total = response.data.total
    }
  } catch (error) {
    console.error('Failed to load announcement list:', error)
    ElMessage.error('加载公告列表失败')
  } finally {
    loading.value = false
  }
}

const handlePageChange = (page) => {
  pagination.page = page
  loadAnnouncementList()
}

const handleSizeChange = (size) => {
  pagination.page_size = size
  pagination.page = 1
  loadAnnouncementList()
}

const handleCreate = () => {
  dialogTitle.value = '创建公告'
  form.id = null
  form.title = ''
  form.content = ''
  form.type = 'notice'
  form.dateRange = null
  dialogVisible.value = true
}

const handleEdit = (announcement) => {
  dialogTitle.value = '编辑公告'
  form.id = announcement.id
  form.title = announcement.title
  form.content = announcement.content
  form.type = announcement.type
  form.dateRange = announcement.start_time && announcement.end_time
    ? [new Date(announcement.start_time), new Date(announcement.end_time)]
    : null
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
    
    const data = {
      title: form.title,
      content: form.content,
      type: form.type,
      start_time: form.dateRange?.[0] || null,
      end_time: form.dateRange?.[1] || null,
    }
    
    let response
    if (form.id) {
      response = await announcementAPI.updateAnnouncement(form.id, data)
    } else {
      response = await announcementAPI.createAnnouncement(data)
    }
    
    if (response.code === 200 || response.code === 201) {
      ElMessage.success(form.id ? '更新成功' : '创建成功')
      dialogVisible.value = false
      loadAnnouncementList()
    }
  } catch (error) {
    if (error instanceof Error) {
      console.log('Validation failed')
    } else {
      console.error('Failed to submit:', error)
      ElMessage.error('操作失败')
    }
  }
}

const handlePublish = async (announcement) => {
  try {
    await ElMessageBox.confirm(
      `确定要发布公告 "${announcement.title}" 吗？`,
      '确认发布',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'success',
      }
    )
    
    const response = await announcementAPI.publishAnnouncement(announcement.id)
    if (response.code === 200) {
      ElMessage.success('发布成功')
      loadAnnouncementList()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Failed to publish announcement:', error)
      ElMessage.error('发布失败')
    }
  }
}

const handleDelete = async (announcement) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除公告 "${announcement.title}" 吗？`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )
    
    const response = await announcementAPI.deleteAnnouncement(announcement.id)
    if (response.code === 200) {
      ElMessage.success('删除成功')
      loadAnnouncementList()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Failed to delete announcement:', error)
      ElMessage.error('删除失败')
    }
  }
}

const formatDate = (dateString) => {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN')
}

onMounted(() => {
  loadAnnouncementList()
})
</script>

<style scoped>
.announcement-manage {
  padding: 24px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 24px 0;
  font-family: 'Noto Serif TC', serif;
}

.action-card {
  margin-bottom: 16px;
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
  .announcement-manage {
    padding: 16px;
  }
  
  .page-title {
    font-size: 20px;
    margin-bottom: 16px;
  }
  
  .pagination-container {
    justify-content: center;
  }
}
</style>
