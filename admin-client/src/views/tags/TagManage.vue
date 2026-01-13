<template>
  <div class="tag-manage">
    <h1 class="page-title">标签管理</h1>
    
    <!-- Actions -->
    <el-card class="action-card" shadow="never">
      <el-button type="primary" :icon="Plus" @click="handleCreate">创建标签</el-button>
    </el-card>
    
    <!-- Tag Table -->
    <el-card class="table-card" shadow="never">
      <el-table
        :data="tagList"
        v-loading="loading"
        style="width: 100%"
        stripe
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="标签名称" min-width="150" />
        <el-table-column prop="usage_count" label="使用次数" width="120" align="right" />
        <el-table-column prop="created_at" label="创建时间" width="180">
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
              @click="handleEdit(row)"
            >
              编辑
            </el-button>
            <el-button
              type="info"
              size="small"
              link
              @click="handleMerge(row)"
            >
              合并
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
      width="500px"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="80px"
      >
        <el-form-item label="标签名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入标签名称" />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
    
    <!-- Merge Dialog -->
    <el-dialog
      v-model="mergeDialogVisible"
      title="合并标签"
      width="500px"
    >
      <el-form label-width="100px">
        <el-form-item label="源标签">
          <el-input :value="mergeForm.sourceName" disabled />
        </el-form-item>
        <el-form-item label="目标标签">
          <el-select
            v-model="mergeForm.targetId"
            placeholder="请选择目标标签"
            filterable
            style="width: 100%"
          >
            <el-option
              v-for="tag in tagList.filter(t => t.id !== mergeForm.sourceId)"
              :key="tag.id"
              :label="tag.name"
              :value="tag.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="mergeDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleMergeSubmit">确定合并</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import tagAPI from '@/api/admin/tag'

const tagList = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const mergeDialogVisible = ref(false)
const formRef = ref(null)

const pagination = reactive({
  page: 1,
  page_size: 20,
  total: 0,
})

const form = reactive({
  id: null,
  name: '',
})

const mergeForm = reactive({
  sourceId: null,
  sourceName: '',
  targetId: null,
})

const formRules = {
  name: [
    { required: true, message: '请输入标签名称', trigger: 'blur' },
    { min: 1, max: 50, message: '标签名称长度在 1 到 50 个字符', trigger: 'blur' },
  ],
}

const dialogTitle = ref('创建标签')

const loadTagList = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      page_size: pagination.page_size,
    }
    
    const response = await tagAPI.getTagList(params)
    if (response.code === 200) {
      tagList.value = response.data.items
      pagination.total = response.data.total
    }
  } catch (error) {
    console.error('Failed to load tag list:', error)
    ElMessage.error('加载标签列表失败')
  } finally {
    loading.value = false
  }
}

const handlePageChange = (page) => {
  pagination.page = page
  loadTagList()
}

const handleSizeChange = (size) => {
  pagination.page_size = size
  pagination.page = 1
  loadTagList()
}

const handleCreate = () => {
  dialogTitle.value = '创建标签'
  form.id = null
  form.name = ''
  dialogVisible.value = true
}

const handleEdit = (tag) => {
  dialogTitle.value = '编辑标签'
  form.id = tag.id
  form.name = tag.name
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
    
    const data = { name: form.name }
    let response
    
    if (form.id) {
      response = await tagAPI.updateTag(form.id, data)
    } else {
      response = await tagAPI.createTag(data)
    }
    
    if (response.code === 200 || response.code === 201) {
      ElMessage.success(form.id ? '更新成功' : '创建成功')
      dialogVisible.value = false
      loadTagList()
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

const handleMerge = (tag) => {
  mergeForm.sourceId = tag.id
  mergeForm.sourceName = tag.name
  mergeForm.targetId = null
  mergeDialogVisible.value = true
}

const handleMergeSubmit = async () => {
  if (!mergeForm.targetId) {
    ElMessage.warning('请选择目标标签')
    return
  }
  
  try {
    await ElMessageBox.confirm(
      '确定要合并这两个标签吗？源标签将被删除，所有关联内容将转移到目标标签。',
      '确认合并',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )
    
    const response = await tagAPI.mergeTags(mergeForm.sourceId, {
      target_tag_id: mergeForm.targetId,
    })
    
    if (response.code === 200) {
      ElMessage.success('合并成功')
      mergeDialogVisible.value = false
      loadTagList()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Failed to merge tags:', error)
      ElMessage.error('合并失败')
    }
  }
}

const handleDelete = async (tag) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除标签 "${tag.name}" 吗？`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )
    
    const response = await tagAPI.deleteTag(tag.id)
    if (response.code === 200) {
      ElMessage.success('删除成功')
      loadTagList()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Failed to delete tag:', error)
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
  loadTagList()
})
</script>

<style scoped>
.tag-manage {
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
  .tag-manage {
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
