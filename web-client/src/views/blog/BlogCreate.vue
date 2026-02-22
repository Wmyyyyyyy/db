<template>
  <div class="blog-create-page min-h-screen bg-background">
    <div class="max-w-5xl mx-auto px-4 py-8">
      <!-- 页面标题 -->
      <div class="mb-6">
        <h1 class="text-3xl font-bold font-serif text-foreground">创建文章</h1>
        <p class="text-muted-foreground mt-2">分享你的知识和见解</p>
      </div>

      <!-- 表单 -->
      <div
        class="bg-card rounded-xl shadow-sm border border-border p-8 transition-shadow duration-300 ease-in-out hover:shadow-lg"
      >
        <el-form ref="formRef"
:model="form"
:rules="rules"
label-position="top"
size="large">
          <!-- 标题 -->
          <el-form-item label="文章标题" prop="title">
            <el-input
              v-model="form.title"
              placeholder="请输入文章标题"
              maxlength="200"
              show-word-limit
            />
          </el-form-item>

          <!-- 专栏选择 -->
          <el-form-item label="所属专栏">
            <div class="flex gap-2">
              <el-select
                v-model="form.column_id"
                placeholder="请选择专栏（可选）"
                clearable
                filterable
                class="flex-1"
              >
                <el-option
                  v-for="column in columns"
                  :key="column.id"
                  :label="column.name"
                  :value="column.id"
                />
              </el-select>
              <el-button type="primary" @click="showCreateColumnDialog">
                <el-icon class="mr-2"><Plus/></el-icon>
                新建专栏
              </el-button>
            </div>
          </el-form-item>

          <!-- 标签选择 -->
          <el-form-item label="文章标签">
            <el-select
              v-model="form.tags"
              multiple
              filterable
              allow-create
              default-first-option
              placeholder="请选择或输入标签"
              class="w-full"
            >
              <el-option v-for="tag in tags"
:key="tag.id"
:label="tag.name"
:value="tag.name" />
            </el-select>
            <div class="text-xs text-slate-500 mt-2">最多选择5个标签，可以输入自定义标签</div>
          </el-form-item>

          <!-- 文章内容 -->
          <el-form-item label="文章内容" prop="content_markdown">
            <BlogEditor
              ref="editorRef"
              v-model="form.content_markdown"
              height="600px"
              placeholder="开始写作..."
            />
          </el-form-item>

          <!-- 操作按钮 -->
          <el-form-item>
            <div class="flex flex-col gap-3">
              <div class="flex gap-3">
                <el-button type="primary"
size="large"
:loading="publishing"
@click="handlePublish">
                  发布文章
                </el-button>
                <el-button size="large" :loading="saving" @click="handleSaveDraft">
                  保存草稿
                </el-button>
                <el-button size="large" @click="handleCancel"> 取消 </el-button>
              </div>
              <div v-if="lastAutosave" class="text-xs text-muted-foreground">
                上次自动保存：{{ lastAutosave }}
              </div>
            </div>
          </el-form-item>
        </el-form>
      </div>
    </div>

    <!-- 创建专栏对话框 -->
    <el-dialog
      v-model="createColumnDialogVisible"
      title="创建专栏"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form ref="columnFormRef"
:model="columnForm"
:rules="columnRules"
label-position="top">
        <el-form-item label="专栏名称" prop="name">
          <el-input
            v-model="columnForm.name"
            placeholder="请输入专栏名称"
            maxlength="50"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="专栏描述" prop="description">
          <el-input
            v-model="columnForm.description"
            type="textarea"
            :rows="4"
            placeholder="请输入专栏描述"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="flex justify-end gap-2">
          <el-button @click="createColumnDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="creatingColumn" @click="handleCreateColumn">
            创建
          </el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 敏感词警告对话框 -->
    <SensitiveWordDialog
      v-model="sensitiveWordDialogVisible"
      :message="sensitiveWordMessage"
      :detected-words="detectedWords"
      :can-force-publish="canForcePublish"
      :risk-level="riskLevel"
      @cancel="handleSensitiveWordCancel"
      @force-publish="handleForcePublish"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import BlogEditor from '@/components/blog/BlogEditor.vue'
import SensitiveWordDialog from '@/components/common/SensitiveWordDialog.vue'
import { blogApi } from '@/api/blog'
import { columnApi } from '@/api/column'
import { tagApi } from '@/api/tag'
import { isSuccess, getData, getPaginatedData, getCreatedId, getErrorMessage } from '@/utils/response'

const AUTOSAVE_KEY = 'blog_autosave'
const AUTOSAVE_INTERVAL = 30000

const router = useRouter()
const authStore = useAuthStore()

const formRef = ref(null)
const editorRef = ref(null)
const columnFormRef = ref(null)

const form = ref({
  title: '',
  content_markdown: '',
  column_id: null,
  tags: [],
})

const columnForm = ref({
  name: '',
  description: '',
})

const rules = {
  title: [
    { required: true, message: '请输入文章标题', trigger: 'blur' },
    { min: 1, max: 200, message: '标题长度在1到200个字符之间', trigger: 'blur' },
  ],
  content_markdown: [
    { required: true, message: '请输入文章内容', trigger: 'blur' },
    { min: 10, message: '文章内容至少10个字符', trigger: 'blur' },
  ],
}

const columnRules = {
  name: [
    { required: true, message: '请输入专栏名称', trigger: 'blur' },
    { min: 2, max: 50, message: '专栏名称长度在2到50个字符之间', trigger: 'blur' },
  ],
  description: [
    { required: true, message: '请输入专栏描述', trigger: 'blur' },
    { min: 2, max: 500, message: '专栏描述长度在2到500个字符之间', trigger: 'blur' },
  ],
}

const publishing = ref(false)
const saving = ref(false)
const columns = ref([])
const tags = ref([])
const createColumnDialogVisible = ref(false)
const creatingColumn = ref(false)
const lastAutosave = ref(null)
const autosaveTimer = ref(null)
const hasUnsavedChanges = ref(false)

const sensitiveWordDialogVisible = ref(false)
const sensitiveWordMessage = ref('')
const detectedWords = ref([])
const canForcePublish = ref(false)
const riskLevel = ref('MEDIUM')
const pendingPublishData = ref(null)

const saveToLocalStorage = () => {
  try {
    const data = {
      form: form.value,
      timestamp: Date.now(),
    }
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(data))
    lastAutosave.value = new Date().toLocaleTimeString()
    hasUnsavedChanges.value = false
  } catch (error) {
    console.error('自动保存失败:', error)
  }
}

const loadFromLocalStorage = () => {
  try {
    const saved = localStorage.getItem(AUTOSAVE_KEY)
    if (saved) {
      const { form: savedForm, timestamp } = JSON.parse(saved)
      const hoursSinceSave = (Date.now() - timestamp) / (1000 * 60 * 60)
      
      if (hoursSinceSave < 24) {
        return { form: savedForm, timestamp }
      } else {
        localStorage.removeItem(AUTOSAVE_KEY)
      }
    }
  } catch (error) {
    console.error('加载自动保存失败:', error)
    localStorage.removeItem(AUTOSAVE_KEY)
  }
  return null
}

const clearAutosave = () => {
  try {
    localStorage.removeItem(AUTOSAVE_KEY)
    lastAutosave.value = null
    hasUnsavedChanges.value = false
  } catch (error) {
    console.error('清除自动保存失败:', error)
  }
}

const startAutosave = () => {
  stopAutosave()
  autosaveTimer.value = setInterval(() => {
    if (hasUnsavedChanges.value && (form.value.title || form.value.content_markdown)) {
      saveToLocalStorage()
    }
  }, AUTOSAVE_INTERVAL)
}

const stopAutosave = () => {
  if (autosaveTimer.value) {
    clearInterval(autosaveTimer.value)
    autosaveTimer.value = null
  }
}

watch(
  () => form.value,
  () => {
    hasUnsavedChanges.value = true
  },
  { deep: true },
)

const loadColumns = async () => {
  try {
    const response = await columnApi.getColumns()
    if (isSuccess(response)) {
      const { items } = getPaginatedData(response)
      columns.value = items
    }
  } catch (error) {
    console.error('加载专栏列表失败:', error)
  }
}

const loadTags = async () => {
  try {
    const response = await tagApi.getTags({ sort: 'popular' })
    if (isSuccess(response)) {
      const data = getData(response)
      const tagList = Array.isArray(data) ? data : data?.items || []
      tags.value = tagList.slice(0, 50)
    }
  } catch (error) {
    console.error('加载标签列表失败:', error)
  }
}

const showCreateColumnDialog = () => {
  columnForm.value = {
    name: '',
    description: '',
  }
  createColumnDialogVisible.value = true
}

const handleCreateColumn = async () => {
  try {
    await columnFormRef.value.validate()

    creatingColumn.value = true

    const response = await columnApi.createColumn(columnForm.value)

    if (isSuccess(response)) {
      const newColumn = getData(response)

      ElMessage.success('专栏创建成功')
      createColumnDialogVisible.value = false
      await loadColumns()
      form.value.column_id = newColumn.id
    } else {
      ElMessage.error(getErrorMessage(response) || '创建专栏失败')
    }
  } catch (error) {
    if (error.errors) {
      return
    }
    console.error('创建专栏失败:', error)
    ElMessage.error(getErrorMessage(error) || '创建专栏失败')
  } finally {
    creatingColumn.value = false
  }
}

const handlePublish = async (forcePublish = false) => {
  try {
    await formRef.value.validate()

    if (!forcePublish) {
      await ElMessageBox.confirm('确定要发布这篇文章吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'info',
      })
    }

    publishing.value = true

    const response = await blogApi.createBlog({
      ...form.value,
      status: 'draft',
      force_publish: forcePublish,
    })

    const blogId = getCreatedId(response)
    if (blogId) {
      const responseData = response.data || response
      
      if (responseData.status === 'pending_review' || forcePublish) {
        clearAutosave()
        ElMessage.success('文章已提交，等待审核')
        router.push(`/blog/${blogId}`)
        return
      }
      
      await blogApi.publishBlog(blogId, forcePublish)

      clearAutosave()
      ElMessage.success('文章发布成功')
      router.push(`/blog/${blogId}`)
    } else {
      const errorData = response.data || response
      if (errorData.detected_words || errorData.errors?.detected_words) {
        handleSensitiveWordResponse(errorData)
        return
      }
      ElMessage.error('创建文章失败')
    }
  } catch (error) {
    if (error === 'cancel') return
    
    const errorResponse = error.response?.data || error
    if (errorResponse.detected_words || errorResponse.errors?.detected_words) {
      handleSensitiveWordResponse(errorResponse)
      return
    }
    
    console.error('发布文章失败:', error)
    ElMessage.error(getErrorMessage(error) || '发布文章失败')
  } finally {
    publishing.value = false
  }
}

const handleSensitiveWordResponse = (errorData) => {
  const errors = errorData.errors || errorData
  
  sensitiveWordMessage.value = errorData.message || '内容包含敏感词'
  detectedWords.value = errors.detected_words || []
  canForcePublish.value = errors.can_force_publish || false
  riskLevel.value = errors.risk_level || 'MEDIUM'
  
  pendingPublishData.value = { ...form.value }
  sensitiveWordDialogVisible.value = true
}

const handleSensitiveWordCancel = () => {
  sensitiveWordDialogVisible.value = false
  pendingPublishData.value = null
}

const handleForcePublish = async () => {
  sensitiveWordDialogVisible.value = false
  if (pendingPublishData.value) {
    form.value = { ...pendingPublishData.value }
    await handlePublish(true)
    pendingPublishData.value = null
  }
}

const handleSaveDraft = async () => {
  try {
    await formRef.value.validate()

    saving.value = true

    const response = await blogApi.createBlog({
      ...form.value,
      status: 'draft',
    })

    const blogId = getCreatedId(response)
    if (blogId) {
      clearAutosave()
      ElMessage.success('草稿保存成功')
      router.push('/user/blogs')
    } else {
      ElMessage.error('保存草稿失败')
    }
  } catch (error) {
    console.error('保存草稿失败:', error)
    ElMessage.error(getErrorMessage(error) || '保存草稿失败')
  } finally {
    saving.value = false
  }
}

const handleCancel = async () => {
  if (hasUnsavedChanges.value && (form.value.title || form.value.content_markdown)) {
    try {
      await ElMessageBox.confirm('确定要取消吗？未保存的内容将丢失', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '继续编辑',
        type: 'warning',
      })
      router.back()
    } catch (error) {
      // 用户取消
    }
  } else {
    router.back()
  }
}

const restoreDraft = (savedData) => {
  form.value = savedData.form
  ElMessage.success('已恢复上次编辑的内容')
}

const checkAndRestoreDraft = async () => {
  const savedData = loadFromLocalStorage()
  if (savedData && (savedData.form.title || savedData.form.content_markdown)) {
    try {
      await ElMessageBox.confirm(
        `检测到未保存的草稿（保存于 ${new Date(savedData.timestamp).toLocaleString()}），是否恢复？`,
        '恢复草稿',
        {
          confirmButtonText: '恢复',
          cancelButtonText: '不恢复',
          type: 'info',
        },
      )
      restoreDraft(savedData)
    } catch {
      clearAutosave()
    }
  }
}

onMounted(async () => {
  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }
  
  await loadColumns()
  await loadTags()
  await checkAndRestoreDraft()
  startAutosave()
})

onUnmounted(() => {
  stopAutosave()
})
</script>
