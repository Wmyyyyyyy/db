import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import BlogEditor from '@/components/blog/BlogEditor.vue'
import SensitiveWordDialog from '@/components/common/SensitiveWordDialog.vue'
import { blogApi } from '@/api/blog'
import { columnApi } from '@/api/column'
import { tagApi } from '@/api/tag'
import { isSuccess, getData, getPaginatedData, getCreatedId, getErrorMessage } from '@/utils/response'
import { toBlogDetailLocation } from '@/utils/semantic-url'

const AUTOSAVE_KEY = 'blog_autosave'
const AUTOSAVE_INTERVAL = 30000

export function useBlogCreatePage() {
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
      { min: 1, max: 200, message: '标题长度在 1 到 200 个字符之间', trigger: 'blur' },
    ],
    content_markdown: [
      { required: true, message: '请输入文章内容', trigger: 'blur' },
      { min: 10, message: '文章内容至少10个字符', trigger: 'blur' },
    ],
  }

  const columnRules = {
    name: [
      { required: true, message: '请输入专栏名称', trigger: 'blur' },
      { min: 2, max: 50, message: '专栏名称长度在 2 到 50 个字符之间', trigger: 'blur' },
    ],
    description: [
      { required: true, message: '请输入专栏描述', trigger: 'blur' },
      { min: 2, max: 500, message: '专栏描述长度在 2 到 500 个字符之间', trigger: 'blur' },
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

  const getLocalStorage = () => {
    if (typeof window === 'undefined') return null
    try {
      return window.localStorage
    } catch {
      return null
    }
  }

  const saveToLocalStorage = () => {
    const storage = getLocalStorage()
    if (!storage) return

    try {
      const data = {
        form: form.value,
        timestamp: Date.now(),
      }
      storage.setItem(AUTOSAVE_KEY, JSON.stringify(data))
      lastAutosave.value = new Date().toLocaleTimeString()
      hasUnsavedChanges.value = false
    } catch (error) {
      console.error('自动保存失败:', error)
    }
  }

  const loadFromLocalStorage = () => {
    const storage = getLocalStorage()
    if (!storage) return null

    try {
      const saved = storage.getItem(AUTOSAVE_KEY)
      if (!saved) return null

      const { form: savedForm, timestamp } = JSON.parse(saved)
      const hoursSinceSave = (Date.now() - timestamp) / (1000 * 60 * 60)

      if (hoursSinceSave < 24) {
        return { form: savedForm, timestamp }
      }
      storage.removeItem(AUTOSAVE_KEY)
    } catch (error) {
      console.error('加载自动保存失败:', error)
      storage.removeItem(AUTOSAVE_KEY)
    }
    return null
  }

  const clearAutosave = () => {
    const storage = getLocalStorage()

    try {
      storage?.removeItem(AUTOSAVE_KEY)
      lastAutosave.value = null
      hasUnsavedChanges.value = false
    } catch (error) {
      console.error('清除自动保存失败:', error)
    }
  }

  const startAutosave = () => {
    stopAutosave()
    autosaveTimer.value = setInterval(() => {
      if (!hasUnsavedChanges.value) return
      if (!form.value.title && !form.value.content_markdown) return
      saveToLocalStorage()
    }, AUTOSAVE_INTERVAL)
  }

  const stopAutosave = () => {
    if (!autosaveTimer.value) return
    clearInterval(autosaveTimer.value)
    autosaveTimer.value = null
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
      if (!isSuccess(response)) return
      const { items } = getPaginatedData(response)
      columns.value = items
    } catch (error) {
      console.error('加载专栏列表失败:', error)
    }
  }

  const loadTags = async () => {
    try {
      const response = await tagApi.getTags({ sort: 'popular' })
      if (!isSuccess(response)) return

      const data = getData(response)
      const tagList = Array.isArray(data) ? data : data?.items || []
      tags.value = tagList.slice(0, 50)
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
      if (!isSuccess(response)) {
        ElMessage.error(getErrorMessage(response) || '创建专栏失败')
        return
      }

      const newColumn = getData(response)
      ElMessage.success('专栏创建成功')
      createColumnDialogVisible.value = false
      await loadColumns()
      form.value.column_id = newColumn.id
    } catch (error) {
      if (error?.errors) return
      console.error('创建专栏失败:', error)
      ElMessage.error(getErrorMessage(error) || '创建专栏失败')
    } finally {
      creatingColumn.value = false
    }
  }

  const handleSensitiveWordResponse = errorData => {
    const errors = errorData.errors || errorData

    sensitiveWordMessage.value = errorData.message || '内容包含敏感词'
    detectedWords.value = errors.detected_words || []
    canForcePublish.value = errors.can_force_publish || false
    riskLevel.value = errors.risk_level || 'MEDIUM'

    pendingPublishData.value = { ...form.value }
    sensitiveWordDialogVisible.value = true
  }

  const validatePublishForm = async () => {
    await formRef.value.validate()
  }

  const confirmPublishIfNeeded = async (forcePublish) => {
    if (!forcePublish) {
      await ElMessageBox.confirm('确定要发布这篇文章吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'info',
      })
    }
  }

  const createBlogRequest = async (forcePublish) => {
    return await blogApi.createBlog({
      ...form.value,
      status: 'draft',
      force_publish: forcePublish,
    })
  }

  const handleCreateBlogResponse = async (response, forcePublish) => {
    const blogId = getCreatedId(response)
    if (!blogId) {
      const errorData = response.data || response
      if (errorData.detected_words || errorData.errors?.detected_words) {
        handleSensitiveWordResponse(errorData)
        return false
      }
      ElMessage.error('创建文章失败')
      return false
    }

    const responseData = response.data || response
    if (responseData.status === 'pending_review' || forcePublish) {
      clearAutosave()
      ElMessage.success('文章已提交，等待审核')
      const target = toBlogDetailLocation(blogId, form.value.title)
      if (target) {
        router.push(target)
      }
      return true
    }

    await blogApi.publishBlog(blogId, forcePublish)
    clearAutosave()
    ElMessage.success('文章发布成功')
    const target = toBlogDetailLocation(blogId, form.value.title)
    if (target) {
      router.push(target)
    }
    return true
  }

  const handlePublishError = (error) => {
    if (error === 'cancel') return false

    const errorResponse = error.response?.data || error
    if (errorResponse.detected_words || errorResponse.errors?.detected_words) {
      handleSensitiveWordResponse(errorResponse)
      return false
    }

    console.error('发布文章失败:', error)
    ElMessage.error(getErrorMessage(error) || '发布文章失败')
    return false
  }

  const handlePublish = async (forcePublish = false) => {
    try {
      await validatePublishForm()
      await confirmPublishIfNeeded(forcePublish)
      publishing.value = true

      const response = await createBlogRequest(forcePublish)
      await handleCreateBlogResponse(response, forcePublish)
    } catch (error) {
      handlePublishError(error)
    } finally {
      publishing.value = false
    }
  }

  const handleSensitiveWordCancel = () => {
    sensitiveWordDialogVisible.value = false
    pendingPublishData.value = null
  }

  const handleForcePublish = async () => {
    sensitiveWordDialogVisible.value = false
    if (!pendingPublishData.value) return

    form.value = { ...pendingPublishData.value }
    await handlePublish(true)
    pendingPublishData.value = null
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
      if (!blogId) {
        ElMessage.error('保存草稿失败')
        return
      }

      clearAutosave()
      ElMessage.success('草稿保存成功')
      router.push('/user/blogs')
    } catch (error) {
      console.error('保存草稿失败:', error)
      ElMessage.error(getErrorMessage(error) || '保存草稿失败')
    } finally {
      saving.value = false
    }
  }

  const handleCancel = async () => {
    const hasContent = Boolean(form.value.title || form.value.content_markdown)
    if (!hasUnsavedChanges.value || !hasContent) {
      router.back()
      return
    }

    try {
      await ElMessageBox.confirm('确定要取消吗？未保存的内容将丢失', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '继续编辑',
        type: 'warning',
      })
      router.back()
    } catch {
      // user canceled
    }
  }

  const restoreDraft = savedData => {
    form.value = savedData.form
    ElMessage.success('已恢复上次编辑的内容')
  }

  const checkAndRestoreDraft = async () => {
    const savedData = loadFromLocalStorage()
    if (!savedData) return
    if (!savedData.form.title && !savedData.form.content_markdown) return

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

  return {
    BlogEditor,
    SensitiveWordDialog,
    formRef,
    editorRef,
    columnFormRef,
    form,
    columnForm,
    rules,
    columnRules,
    publishing,
    saving,
    columns,
    tags,
    createColumnDialogVisible,
    creatingColumn,
    lastAutosave,
    sensitiveWordDialogVisible,
    sensitiveWordMessage,
    detectedWords,
    canForcePublish,
    riskLevel,
    showCreateColumnDialog,
    handleCreateColumn,
    handlePublish,
    handleSaveDraft,
    handleCancel,
    handleSensitiveWordCancel,
    handleForcePublish,
  }
}
