<template>
  <PageContainer title="公告管理">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="handleCreate">创建公告</el-button>
    </template>

    <!-- 公告列表表格 -->
    <DataTable
      :data="announcementList"
      :loading="loading"
      v-model:page="pagination.page"
      v-model:limit="pagination.page_size"
      :total="pagination.total"
      @change="loadAnnouncementList"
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
    </DataTable>

    <!-- 创建/编辑弹窗 -->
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
  </PageContainer>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import announcementAPI from '@/api/admin/announcement'
// 导入通用组件
import PageContainer from '@/components/common/PageContainer.vue'
import DataTable from '@/components/common/DataTable.vue'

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

/**
 * 加载公告列表
 */
const loadAnnouncementList = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      page_size: pagination.page_size,
    }
    
    const response = await announcementAPI.getAnnouncementList(params)
    announcementList.value = response.items
    pagination.total = response.total
  } catch (error) {
    console.error('Failed to load announcement list:', error)
    ElMessage.error('加载公告列表失败')
  } finally {
    loading.value = false
  }
}

/**
 * 处理创建操作
 */
const handleCreate = () => {
  dialogTitle.value = '创建公告'
  form.id = null
  form.title = ''
  form.content = ''
  form.type = 'notice'
  form.dateRange = null
  dialogVisible.value = true
}

/**
 * 处理编辑操作
 */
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

/**
 * 处理提交操作
 */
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
    
    if (form.id) {
      await announcementAPI.updateAnnouncement(form.id, data)
    } else {
      await announcementAPI.createAnnouncement(data)
    }
    
    ElMessage.success(form.id ? '更新成功' : '创建成功')
    dialogVisible.value = false
    loadAnnouncementList()

  } catch (error) {
    if (error instanceof Error) {
      console.log('Validation failed')
    } else {
      console.error('Failed to submit:', error)
      ElMessage.error('操作失败')
    }
  }
}

/**
 * 处理发布操作
 */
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
    
    await announcementAPI.publishAnnouncement(announcement.id)
    ElMessage.success('发布成功')
    loadAnnouncementList()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Failed to publish announcement:', error)
      ElMessage.error('发布失败')
    }
  }
}

/**
 * 处理删除操作
 */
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
    
    await announcementAPI.deleteAnnouncement(announcement.id)
    ElMessage.success('删除成功')
    loadAnnouncementList()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Failed to delete announcement:', error)
      ElMessage.error('删除失败')
    }
  }
}

/**
 * 格式化日期
 */
const formatDate = (dateString) => {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN')
}

// 生命周期
onMounted(() => {
  loadAnnouncementList()
})
</script>

<style scoped>
/* 样式已迁移至通用组件 */
</style>
