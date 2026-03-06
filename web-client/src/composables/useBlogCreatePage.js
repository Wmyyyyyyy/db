import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import BlogEditor from '@/components/blog/BlogEditor.vue'
import SensitiveWordDialog from '@/components/common/SensitiveWordDialog.vue'
import { blogApi } from '@/api/blog'
import { columnApi } from '@/api/column'
import { tagApi } from '@/api/tag'
import {
  getCreatedId,
  getData,
  getErrorMessage,
  getPaginatedData,
  isSuccess,
  normalizeValidationError,
} from '@/utils/response'
import { toBlogDetailLocation } from '@/utils/semantic-url'

const AUTOSAVE_PREFIX = 'blog_autosave:create'
const AUTOSAVE_INTERVAL = 30000
const FORM_FIELDS = ['title', 'content_markdown', 'column_id', 'tags']

function createSessionId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `session_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}

export function useBlogCreatePage() {
  const router = useRouter()
  const route = useRoute()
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

  const fieldErrors = ref({})
  const draftId = ref(null)
  const autosaveSessionId = ref('')

  const rules = {
    title: [
      { required: true, message: '请输入文章标题', trigger: 'blur' },
      { min: 1, max: 200, message: '标题长度需在 1 到 200 个字符之间', trigger: 'blur' },
    ],
    content_markdown: [
      { required: true, message: '请输入文章内容', trigger: 'blur' },
      { min: 10, message: '文章内容至少需要 10 个字符', trigger: 'blur' },
    ],
  }

  const columnRules = {
    name: [
      { required: true, message: '请输入专栏名称', trigger: 'blur' },
      { min: 2, max: 50, message: '专栏名称长度需在 2 到 50 个字符之间', trigger: 'blur' },
    ],
    description: [
      { required: true, message: '请输入专栏描述', trigger: 'blur' },
      { min: 2, max: 500, message: '专栏描述长度需在 2 到 500 个字符之间', trigger: 'blur' },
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

  const getSessionStorage = () => {
    if (typeof window === 'undefined') return null

    try {
      return window.sessionStorage
    } catch {
      return null
    }
  }

  const getUserKey = () => String(authStore.user?.id || 'anonymous')
  const getRouteKey = () => String(route.name || route.path || 'blog-create').replace(/[^\w-]/g, '_')

  const ensureAutosaveSessionId = () => {
    if (autosaveSessionId.value) return autosaveSessionId.value

    const storage = getSessionStorage()
    const sessionKey = `${AUTOSAVE_PREFIX}:session:${getRouteKey()}`
    const savedSessionId = storage?.getItem(sessionKey)
    const nextSessionId = savedSessionId || createSessionId()

    autosaveSessionId.value = nextSessionId

    try {
      storage?.setItem(sessionKey, nextSessionId)
    } catch {
      // ignore storage errors
    }

    return nextSessionId
  }

  const getAutosaveKey = () => {
    const sessionId = ensureAutosaveSessionId()
    const draftKey = draftId.value ? `draft:${draftId.value}` : 'draft:new'
    return [AUTOSAVE_PREFIX, getUserKey(), getRouteKey(), draftKey, sessionId].join(':')
  }

  const clearFieldErrors = (fields = Object.keys(fieldErrors.value)) => {
    if (!fields.length) return

    const nextErrors = { ...fieldErrors.value }
    fields.forEach(field => {
      delete nextErrors[field]
    })
    fieldErrors.value = nextErrors
  }

  const applyValidationErrors = async (error, fallbackMessage) => {
    const normalized = normalizeValidationError(error)
    const nextFieldErrors = {}

    Object.entries(normalized.fieldErrors).forEach(([field, message]) => {
      if (FORM_FIELDS.includes(field)) {
        nextFieldErrors[field] = message
      }
    })

    fieldErrors.value = nextFieldErrors

    const firstField = Object.keys(nextFieldErrors)[0]
    if (firstField) {
      await nextTick()
      formRef.value?.scrollToField?.(firstField)
    }

    const hasFieldErrors = Boolean(firstField)
    const shouldToast = !hasFieldErrors || normalized.generalMessages.length > 0
    if (shouldToast) {
      ElMessage.error(normalized.message || fallbackMessage)
    }

    return hasFieldErrors
  }

  const saveToLocalStorage = () => {
    const storage = getLocalStorage()
    if (!storage) return

    try {
      storage.setItem(
        getAutosaveKey(),
        JSON.stringify({
          form: form.value,
          draftId: draftId.value,
          timestamp: Date.now(),
        }),
      )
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
      const saved = storage.getItem(getAutosaveKey())
      if (!saved) return null

      const parsed = JSON.parse(saved)
      const hoursSinceSave = (Date.now() - parsed.timestamp) / (1000 * 60 * 60)

      if (hoursSinceSave < 24) {
        return parsed
      }

      storage.removeItem(getAutosaveKey())
    } catch (error) {
      console.error('加载自动保存失败:', error)
      storage.removeItem(getAutosaveKey())
    }

    return null
  }

  const clearAutosave = () => {
    const storage = getLocalStorage()

    try {
      storage?.removeItem(getAutosaveKey())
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
    canForcePublish.value = Boolean(errors.can_force_publish)
    riskLevel.value = errors.risk_level || 'MEDIUM'
    pendingPublishData.value = {
      form: { ...form.value },
      draftId: draftId.value,
    }
    sensitiveWordDialogVisible.value = true
  }

  const isSensitiveWordError = errorData =>
    Boolean(errorData?.detected_words || errorData?.errors?.detected_words)

  const handleMutationFailure = async (error, fallbackMessage) => {
    const errorData = error?.response?.data || error

    if (isSensitiveWordError(errorData)) {
      handleSensitiveWordResponse(errorData)
      return true
    }

    return applyValidationErrors(error, fallbackMessage)
  }

  const buildDraftPayload = () => ({
    ...form.value,
    status: 'draft',
  })

  const setDraftState = blogId => {
    draftId.value = blogId || null
  }

  const createDraft = async ({ forcePublish = false } = {}) => {
    const response = await blogApi.createBlog({
      ...buildDraftPayload(),
      force_publish: forcePublish,
    })

    const blogId = getCreatedId(response)
    if (blogId) {
      setDraftState(blogId)
    }

    return { response, blogId }
  }

  const updateDraft = async () => {
    if (!draftId.value) return null
    return blogApi.updateBlog(draftId.value, buildDraftPayload())
  }

  const finalizePublish = async (blogId, response, forcePublish) => {
    clearAutosave()

    const responseData = response?.data || response || {}
    const pendingReview = responseData.status === 'pending_review' || forcePublish
    ElMessage.success(pendingReview ? '文章已提交，等待审核' : '文章发布成功')

    const target = toBlogDetailLocation(blogId, form.value.title)
    if (target) {
      await router.push(target)
    }

    return true
  }

  const publishCurrentDraft = async (forcePublish = false) => {
    if (!draftId.value) return false

    const syncResponse = await updateDraft()
    if (!isSuccess(syncResponse)) {
      await handleMutationFailure(syncResponse, '更新草稿失败')
      return false
    }

    const publishResponse = await blogApi.publishBlog(draftId.value, forcePublish)
    if (!isSuccess(publishResponse)) {
      await handleMutationFailure(publishResponse, '发布文章失败')
      return false
    }

    return finalizePublish(draftId.value, publishResponse, forcePublish)
  }

  const validatePublishForm = async () => {
    clearFieldErrors()
    await formRef.value.validate()
  }

  const validateDraftForm = () => {
    clearFieldErrors()

    const hasTitle = Boolean(form.value.title?.trim())
    const hasContent = Boolean(form.value.content_markdown?.trim())
    if (hasTitle || hasContent) {
      return true
    }

    ElMessage.warning('请至少填写标题或正文后再保存草稿')
    return false
  }

  const confirmPublishIfNeeded = async forcePublish => {
    if (forcePublish) return

    await ElMessageBox.confirm('确定要发布这篇文章吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'info',
    })
  }

  const isLocalValidationFailure = error =>
    !error?.response && normalizeValidationError(error).hasFieldErrors

  const handlePublishError = async error => {
    if (error === 'cancel') return false
    if (isLocalValidationFailure(error)) return false

    const handled = await handleMutationFailure(error, '发布文章失败')
    if (!handled) {
      console.error('发布文章失败:', error)
      ElMessage.error(getErrorMessage(error) || '发布文章失败')
    }
    return false
  }

  const handlePublish = async (forcePublish = false) => {
    try {
      await validatePublishForm()
      await confirmPublishIfNeeded(forcePublish)
      publishing.value = true

      if (draftId.value) {
        await publishCurrentDraft(forcePublish)
        return
      }

      const { response, blogId } = await createDraft({ forcePublish })
      if (!blogId) {
        await handleMutationFailure(response, '创建文章失败')
        return
      }

      const responseData = response?.data || response || {}
      if (responseData.status === 'pending_review' || forcePublish) {
        await finalizePublish(blogId, response, forcePublish)
        return
      }

      await publishCurrentDraft(false)
    } catch (error) {
      if (error?.code === 'PUBLISH_IN_PROGRESS') {
        ElMessage.warning('文章正在发布中，请勿重复操作')
        return
      }
      if (error?.code === 'PUBLISH_FAILED_KEEP_DRAFT') {
        ElMessage.error('发布失败，草稿已保留，可重新尝试发布')
        return
      }
      await handlePublishError(error)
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

    form.value = { ...pendingPublishData.value.form }
    setDraftState(pendingPublishData.value.draftId)
    await handlePublish(true)
    pendingPublishData.value = null
  }

  const handleSaveDraft = async () => {
    if (!validateDraftForm()) return

    try {
      saving.value = true

      if (draftId.value) {
        const updateResponse = await updateDraft()
        if (!isSuccess(updateResponse)) {
          await handleMutationFailure(updateResponse, '保存草稿失败')
          return
        }
      } else {
        const { response, blogId } = await createDraft()
        if (!blogId) {
          await handleMutationFailure(response, '保存草稿失败')
          return
        }
      }

      clearAutosave()
      ElMessage.success('草稿保存成功')
      await router.push('/user/blogs')
    } catch (error) {
      if (isLocalValidationFailure(error)) return

      const handled = await handleMutationFailure(error, '保存草稿失败')
      if (!handled) {
        console.error('保存草稿失败:', error)
        ElMessage.error(getErrorMessage(error) || '保存草稿失败')
      }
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
    setDraftState(savedData.draftId)
    ElMessage.success('已恢复上次编辑的内容')
  }

  const checkAndRestoreDraft = async () => {
    const savedData = loadFromLocalStorage()
    if (!savedData) return
    if (!savedData.form?.title && !savedData.form?.content_markdown) return

    try {
      await ElMessageBox.confirm(
        `检测到未保存的草稿，保存时间为 ${new Date(savedData.timestamp).toLocaleString()}，是否恢复？`,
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

  watch(
    () => form.value,
    () => {
      hasUnsavedChanges.value = true
    },
    { deep: true },
  )

  watch(
    () => form.value.title,
    () => clearFieldErrors(['title']),
  )
  watch(
    () => form.value.content_markdown,
    () => clearFieldErrors(['content_markdown']),
  )
  watch(
    () => form.value.column_id,
    () => clearFieldErrors(['column_id']),
  )
  watch(
    () => JSON.stringify(form.value.tags),
    () => clearFieldErrors(['tags']),
  )

  onMounted(async () => {
    ensureAutosaveSessionId()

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
    fieldErrors,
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
