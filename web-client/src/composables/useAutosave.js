const AUTOSAVE_PREFIX = 'blog_autosave:create'
const AUTOSAVE_INTERVAL = 30000

function createSessionId() {
  if (
    typeof window !== 'undefined' &&
    window.crypto &&
    typeof window.crypto.randomUUID === 'function'
  ) {
    return window.crypto.randomUUID()
  }

  return `session_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}

export function useAutosave(form, draftId, authStore, route) {
  const lastAutosave = ref(null)
  const autosaveTimer = ref(null)
  const hasUnsavedChanges = ref(false)
  const autosaveSessionId = ref('')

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
  const getRouteKey = () =>
    String(route.name || route.path || 'blog-create').replace(/[^\w-]/g, '_')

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
        })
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

  const restoreDraft = savedData => {
    form.value = savedData.form
    draftId.value = savedData.draftId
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
        }
      )
      restoreDraft(savedData)
    } catch {
      clearAutosave()
    }
  }

  return {
    lastAutosave,
    hasUnsavedChanges,
    autosaveSessionId,
    ensureAutosaveSessionId,
    saveToLocalStorage,
    loadFromLocalStorage,
    clearAutosave,
    startAutosave,
    stopAutosave,
    checkAndRestoreDraft,
  }
}

import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
