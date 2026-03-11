<template>
  <PageContainer title="标签管理">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="handleCreate">创建标签</el-button>
    </template>

    <!-- 标签列表表格 -->
    <DataTable
      v-model:page="pagination.page"
      v-model:limit="pagination.page_size"
      :data="tagList"
      :loading="loading"
      :total="pagination.total"
      @change="loadTagList"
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
          <el-button type="primary" size="small" link @click="handleEdit(row)"> 编辑 </el-button>
          <el-button type="info" size="small" link @click="handleMerge(row)"> 合并 </el-button>
          <el-button type="danger" size="small" link @click="handleDelete(row)"> 删除 </el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 创建/编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px">
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="80px">
        <el-form-item label="标签名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入标签名称" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <!-- 合并弹窗 -->
    <el-dialog v-model="mergeDialogVisible" title="合并标签" width="500px">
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
  </PageContainer>
</template>

<script setup>
  import tagAPI from '@/api/admin/tag'
  import { Plus } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { onMounted, reactive, ref } from 'vue'
  // 导入通用组件
  import DataTable from '@/components/common/DataTable.vue'
  import PageContainer from '@/components/common/PageContainer.vue'

  // 标签列表数据
  const tagList = ref([])
  const loading = ref(false)
  const dialogVisible = ref(false)
  const mergeDialogVisible = ref(false)
  const formRef = ref(null)

  // 分页配置
  const pagination = reactive({
    page: 1,
    page_size: 20,
    total: 0,
  })

  // 表单数据
  const form = reactive({
    id: null,
    name: '',
  })

  // 合并表单数据
  const mergeForm = reactive({
    sourceId: null,
    sourceName: '',
    targetId: null,
  })

  // 表单校验规则
  const formRules = {
    name: [
      { required: true, message: '请输入标签名称', trigger: 'blur' },
      {
        min: 1,
        max: 50,
        message: '标签名称长度在 1 到 50 个字符',
        trigger: 'blur',
      },
    ],
  }

  const dialogTitle = ref('创建标签')

  /**
   * 加载标签列表
   */
  const loadTagList = async () => {
    loading.value = true
    try {
      const params = {
        page: pagination.page,
        page_size: pagination.page_size,
      }

      const response = await tagAPI.getTagList(params)
      tagList.value = response.items
      pagination.total = response.total
    } catch (error) {
      console.error('Failed to load tag list:', error)
      ElMessage.error('加载标签列表失败')
    } finally {
      loading.value = false
    }
  }

  /**
   * 处理创建操作
   */
  const handleCreate = () => {
    dialogTitle.value = '创建标签'
    form.id = null
    form.name = ''
    dialogVisible.value = true
  }

  /**
   * 处理编辑操作
   */
  const handleEdit = tag => {
    dialogTitle.value = '编辑标签'
    form.id = tag.id
    form.name = tag.name
    dialogVisible.value = true
  }

  /**
   * 处理表单提交
   */
  const handleSubmit = async () => {
    if (!formRef.value) {
      return
    }

    try {
      await formRef.value.validate()

      const data = { name: form.name }

      if (form.id) {
        await tagAPI.updateTag(form.id, data)
      } else {
        await tagAPI.createTag(data)
      }

      ElMessage.success(form.id ? '更新成功' : '创建成功')
      dialogVisible.value = false
      loadTagList()
    } catch (error) {
      if (error instanceof Error) {
        // eslint-disable-next-line no-console
        console.log('Validation failed')
      } else {
        console.error('Failed to submit:', error)
        ElMessage.error('操作失败')
      }
    }
  }

  /**
   * 处理合并操作
   */
  const handleMerge = tag => {
    mergeForm.sourceId = tag.id
    mergeForm.sourceName = tag.name
    mergeForm.targetId = null
    mergeDialogVisible.value = true
  }

  /**
   * 提交合并操作
   */
  const handleMergeSubmit = async () => {
    if (!mergeForm.targetId) {
      ElMessage.warning('请选择目标标签')
      return
    }

    try {
      await ElMessageBox.confirm(
        `确定要将标签 "${mergeForm.sourceName}" 合并到目标标签中吗？此操作不可逆，原标签下的内容将迁移。`,
        '确认合并',
        {
          confirmButtonText: '确定合并',
          cancelButtonText: '取消',
          type: 'warning',
        }
      )

      await tagAPI.mergeTags(mergeForm.sourceId, mergeForm.targetId)
      ElMessage.success('合并成功')
      mergeDialogVisible.value = false
      loadTagList()
    } catch (error) {
      if (error !== 'cancel') {
        console.error('Failed to merge tags:', error)
        ElMessage.error('合并失败')
      }
    }
  }

  /**
   * 处理删除操作
   */
  const handleDelete = async tag => {
    try {
      await ElMessageBox.confirm(`确定要删除标签 "${tag.name}" 吗？此操作不可逆。`, '确认删除', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'danger',
      })

      await tagAPI.deleteTag(tag.id)
      ElMessage.success('删除成功')
      loadTagList()
    } catch (error) {
      if (error !== 'cancel') {
        console.error('Failed to delete tag:', error)
        ElMessage.error('删除失败')
      }
    }
  }

  /**
   * 格式化日期
   */
  const formatDate = dateString => {
    if (!dateString) {
      return '-'
    }
    const date = new Date(dateString)
    return date.toLocaleString()
  }

  onMounted(() => {
    loadTagList()
  })
</script>

<style scoped>
  /* 样式已由通用组件处理 */
</style>
