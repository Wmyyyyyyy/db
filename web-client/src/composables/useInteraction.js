import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'

const DEFAULT_INTERACTION_OPTIONS = {
  requireAuth: true,
  needConfirm: false,
  confirmTitle: '确认操作',
  confirmMessage: '确定要执行此操作吗？',
  confirmType: 'warning',
  withAnimation: false,
  animationDuration: 300,
  showSuccessMessage: false,
  successMessage: '操作成功',
  showErrorMessage: true,
  errorMessage: '操作失败',
  optimisticUpdate: null,
  rollbackUpdate: null,
  onBefore: null,
  onSuccess: null,
  onError: null,
  onFinally: null,
}

const isFn = value => typeof value === 'function'

async function runBeforeHook(onBefore) {
  if (!isFn(onBefore)) return true
  const shouldContinue = await onBefore()
  return shouldContinue !== false
}

async function runConfirmDialog({ needConfirm, confirmMessage, confirmTitle, confirmType }) {
  if (!needConfirm) return true
  try {
    await ElMessageBox.confirm(confirmMessage, confirmTitle, {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: confirmType,
    })
    return true
  } catch {
    return false
  }
}

function runRollback(rollbackUpdate) {
  if (isFn(rollbackUpdate)) {
    rollbackUpdate()
  }
}

function runErrorCallback(onError, payload) {
  if (isFn(onError)) {
    onError(payload)
  }
}

function runFinallyCallback(onFinally) {
  if (isFn(onFinally)) {
    onFinally()
  }
}

function showErrorIfNeeded(showErrorMessage, message) {
  if (showErrorMessage) {
    ElMessage.error(message)
  }
}

function showSuccessIfNeeded(showSuccessMessage, message) {
  if (showSuccessMessage) {
    ElMessage.success(message)
  }
}

function buildFailedResult(error, message = '') {
  return {
    success: false,
    error,
    ...(message ? { message } : {}),
  }
}

export function useInteraction() {
  const router = useRouter()
  const authStore = useAuthStore()
  const isAnimating = ref(false)

  const checkAuth = () => {
    if (authStore.isAuthenticated) return true
    ElMessage.warning('请先登录')
    router.push({
      path: '/login',
      query: {
        redirect: router.currentRoute.value.fullPath,
      },
    })
    return false
  }

  const triggerAnimation = (duration = 300) => {
    isAnimating.value = true
    setTimeout(() => {
      isAnimating.value = false
    }, duration)
  }

  const handleInteraction = async (apiCall, options = {}) => {
    const settings = {
      ...DEFAULT_INTERACTION_OPTIONS,
      ...options,
    }

    if (settings.requireAuth && !checkAuth()) {
      return { success: false, reason: 'unauthorized' }
    }

    const beforeHookPassed = await runBeforeHook(settings.onBefore)
    if (!beforeHookPassed) {
      return { success: false, reason: 'cancelled_by_before' }
    }

    const confirmPassed = await runConfirmDialog(settings)
    if (!confirmPassed) {
      return { success: false, reason: 'cancelled', cancelled: true }
    }

    if (isFn(settings.optimisticUpdate)) {
      settings.optimisticUpdate()
    }

    if (settings.withAnimation) {
      triggerAnimation(settings.animationDuration)
    }

    try {
      const response = await apiCall()
      if (!isSuccess(response)) {
        runRollback(settings.rollbackUpdate)
        const errMsg = getErrorMessage(response) || settings.errorMessage
        showErrorIfNeeded(settings.showErrorMessage, errMsg)
        runErrorCallback(settings.onError, response)
        return buildFailedResult(response, errMsg)
      }

      const data = getData(response)
      showSuccessIfNeeded(settings.showSuccessMessage, settings.successMessage)
      if (isFn(settings.onSuccess)) {
        settings.onSuccess(data, response)
      }

      return { success: true, data, response }
    } catch (error) {
      runRollback(settings.rollbackUpdate)
      console.error('Interaction failed:', error)
      showErrorIfNeeded(settings.showErrorMessage, settings.errorMessage)
      runErrorCallback(settings.onError, error)
      return buildFailedResult(error)
    } finally {
      runFinallyCallback(settings.onFinally)
    }
  }

  const handleLike = async (apiCall, options = {}) =>
    handleInteraction(apiCall, {
      requireAuth: true,
      withAnimation: true,
      showSuccessMessage: false,
      ...options,
    })

  const handleCollect = async (apiCall, options = {}) =>
    handleInteraction(apiCall, {
      requireAuth: true,
      withAnimation: true,
      showSuccessMessage: false,
      ...options,
    })

  const handleDelete = async (apiCall, options = {}) =>
    handleInteraction(apiCall, {
      requireAuth: true,
      needConfirm: true,
      confirmTitle: '确认删除',
      confirmMessage: '确定要删除吗？此操作不可恢复',
      showSuccessMessage: true,
      successMessage: '删除成功',
      errorMessage: '删除失败',
      ...options,
    })

  const handleReport = async (apiCall, options = {}) =>
    handleInteraction(apiCall, {
      requireAuth: true,
      showSuccessMessage: true,
      successMessage: '举报提交成功',
      errorMessage: '举报失败',
      ...options,
    })

  const handleFollow = async (apiCall, options = {}) =>
    handleInteraction(apiCall, {
      requireAuth: true,
      withAnimation: false,
      showSuccessMessage: false,
      ...options,
    })

  const handleShare = async (options = {}) => {
    const fallbackUrl = typeof window !== 'undefined' ? window.location.href : ''
    const fallbackTitle = typeof document !== 'undefined' ? document.title : ''

    const {
      url = fallbackUrl,
      title = fallbackTitle,
      text = '',
      successMessage = '链接已复制到剪贴板',
      errorMessage = '分享失败',
    } = options

    try {
      if (typeof navigator === 'undefined') {
        throw new Error('当前环境不支持分享')
      }

      if (navigator.share) {
        await navigator.share({ url, title, text })
        return { success: true, method: 'native' }
      }

      if (!navigator.clipboard?.writeText) {
        throw new Error('当前环境不支持剪贴板写入')
      }
      await navigator.clipboard.writeText(url)
      ElMessage.success(successMessage)
      return { success: true, method: 'clipboard' }
    } catch (error) {
      console.error('Share operation failed:', error)
      ElMessage.error(errorMessage)
      return { success: false, error }
    }
  }

  const handleComment = async (apiCall, options = {}) =>
    handleInteraction(apiCall, {
      requireAuth: true,
      showSuccessMessage: true,
      successMessage: '评论成功',
      errorMessage: '评论失败',
      ...options,
    })

  const handleSubscribe = async (apiCall, options = {}) =>
    handleInteraction(apiCall, {
      requireAuth: true,
      withAnimation: false,
      showSuccessMessage: false,
      ...options,
    })

  return {
    isAnimating,
    checkAuth,
    triggerAnimation,
    handleInteraction,
    handleLike,
    handleCollect,
    handleDelete,
    handleReport,
    handleFollow,
    handleShare,
    handleComment,
    handleSubscribe,
  }
}
