import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { createStatus } from '@/api/dynamic'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'
import { toDynamicDetailLocation } from '@/utils/semantic-url'

export function useDynamicCreate() {
  const router = useRouter()
  const authStore = useAuthStore()

  const statusContent = ref('')
  const uploadedImages = ref([])
  const visibility = ref('public')
  const publishing = ref(false)

  const uploadState = ref({
    active: false,
    activeUploadCount: 0,
    percentage: 0,
  })

  const publishFeedback = ref({
    visible: false,
    reviewing: false,
    description: '',
    dynamic: null,
  })

  const contentLength = computed(() => statusContent.value.trim().length)
  const canPublish = computed(() =>
    Boolean(statusContent.value.trim() || uploadedImages.value.length)
  )
  const publishHelperText = computed(() => {
    if (uploadState.value.active) return '图片还在上传中，请稍后再发布'
    if (!canPublish.value) return '输入文字或添加图片后即可发布'
    return '发布后会根据可见范围展示给对应用户'
  })

  const visibilityOptions = [
    { label: '公开', value: 'public', description: '所有人可见' },
    { label: '仅关注者', value: 'followers', description: '关注你的人可见' },
    { label: '私密', value: 'private', description: '仅自己可见' },
  ]

  const activeVisibilityLabel = computed(
    () => visibilityOptions.find(option => option.value === visibility.value)?.label || '公开'
  )

  const publishStatus = async () => {
    if (publishing.value) return
    if (!authStore.isAuthenticated) {
      ElMessage.warning('请先登录')
      router.push('/login')
      return
    }
    if (uploadState.value.active) {
      ElMessage.warning('图片仍在上传中，请稍后再发布')
      return
    }
    if (!statusContent.value.trim() && uploadedImages.value.length === 0) {
      ElMessage.warning('请输入内容或上传图片')
      return
    }
    publishing.value = true
    const imageCount = uploadedImages.value.length
    try {
      const response = await createStatus({
        content: statusContent.value,
        images: uploadedImages.value,
        visibility: visibility.value,
      })
      if (isSuccess(response)) {
        const createdDynamic = getData(response)
        const reviewing = String(response?.message || '').includes('审核')
        updatePublishFeedback({
          reviewing,
          dynamic: createdDynamic,
          message: response?.message,
          imageCount,
        })
        resetComposer()
        router.push('/dynamics')
      } else {
        ElMessage.error(getErrorMessage(response))
      }
    } catch (error) {
      console.error('publish status failed:', error)
      const status = error?.response?.status
      const errorCode = error?.code
      if (status === 413 || errorCode === 'PAYLOAD_TOO_LARGE') {
        ElMessage.error('图片文件过大，请压缩后重试')
      } else if (errorCode === 'NETWORK_ERROR' || !navigator.onLine) {
        ElMessage.error('网络连接失败，请检查网络')
      } else if (status === 429) {
        ElMessage.error('操作过于频繁，请稍后再试')
      } else if (status === 401) {
        ElMessage.error('登录已过期，请重新登录')
        router.push('/login')
      } else {
        ElMessage.error('发布失败，请重试')
      }
    } finally {
      publishing.value = false
    }
  }

  const handleUploadProgress = progress => {
    uploadState.value = {
      active: Boolean(progress?.active),
      activeUploadCount: Number(progress?.activeUploadCount || 0),
      percentage: Number(progress?.percentage || 0),
    }
  }

  const handleUploadSuccess = () => {
    uploadState.value = {
      active: false,
      activeUploadCount: 0,
      percentage: 100,
    }
  }

  const handleUploadError = error => {
    console.error('upload failed:', error)
    uploadState.value = {
      active: false,
      activeUploadCount: 0,
      percentage: 0,
    }
  }

  const updatePublishFeedback = ({ reviewing, dynamic, message, imageCount }) => {
    publishFeedback.value = {
      visible: true,
      reviewing,
      dynamic,
      description: reviewing
        ? message || '审核通过后会自动展示到对应范围。'
        : `已按"${activeVisibilityLabel.value}"发布${imageCount > 0 ? `，包含 ${imageCount} 张图片` : ''}。`,
    }
  }

  const dismissPublishFeedback = () => {
    publishFeedback.value.visible = false
    resetComposer()
  }

  const viewPublishedDynamic = () => {
    if (!publishFeedback.value.dynamic) return
    const target = toDynamicDetailLocation(publishFeedback.value.dynamic)
    if (!target) return
    router.push(target)
  }

  const resetComposer = () => {
    statusContent.value = ''
    uploadedImages.value = []
    visibility.value = 'public'
    uploadState.value = {
      active: false,
      activeUploadCount: 0,
      percentage: 0,
    }
  }

  return {
    statusContent,
    uploadedImages,
    visibility,
    publishing,
    uploadState,
    publishFeedback,
    contentLength,
    canPublish,
    publishHelperText,
    visibilityOptions,
    activeVisibilityLabel,
    publishStatus,
    handleUploadProgress,
    handleUploadSuccess,
    handleUploadError,
    dismissPublishFeedback,
    viewPublishedDynamic,
    resetComposer,
  }
}
