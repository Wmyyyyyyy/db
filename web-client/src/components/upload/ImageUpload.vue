<template>
  <div class="image-upload">
    <div class="upload-header">
      <div class="upload-heading">
        <div class="upload-title-row">
          <h3 class="upload-title">图片</h3>
          <span class="upload-counter">{{ imageList.length }}/{{ maxCount }}</span>
        </div>
        <p class="upload-subtitle">
          {{ uploadSubtitle }}
        </p>
      </div>

      <div class="upload-status-pill" :class="{ active: activeUploadCount > 0, full: !canAddMore }">
        <template v-if="activeUploadCount > 0">
          正在上传 {{ activeUploadCount }} 张
        </template>
        <template v-else-if="canAddMore">
          还可添加 {{ remainingCount }} 张
        </template>
        <template v-else>
          已达到上限
        </template>
      </div>
    </div>

    <div class="upload-meta">
      <div v-for="tip in uploadTips" :key="tip.label" class="tip-item">
        <el-icon class="tip-icon"><component :is="tip.icon" /></el-icon>
        <span class="tip-text">{{ tip.label }}</span>
      </div>
    </div>

    <div v-if="activeUploadCount > 0" class="upload-progress-banner">
      <div class="upload-progress-copy">
        <div class="upload-progress-header">
          <span class="progress-title">上传进度</span>
          <span class="progress-percentage">{{ overallProgress }}%</span>
        </div>
        <span class="progress-description">
          已完成 {{ completedCount }} 张
        </span>
      </div>
      <div class="progress-track">
        <div class="progress-track-bar" :style="{ width: `${overallProgress}%` }" />
      </div>
    </div>

    <div class="upload-area">
      <TransitionGroup name="image-list">
        <div
          v-for="(image, index) in imageList"
          :key="image.id"
          class="image-item"
          :class="{ uploading: image.uploading }"
        >
          <div class="image-wrapper">
            <img :src="image.url" :alt="`图片${index + 1}`" />

            <div v-if="image.uploading" class="upload-progress">
              <div class="progress-ring">
                <svg class="progress-svg" viewBox="0 0 50 50">
                  <circle class="progress-circle-bg" cx="25" cy="25" r="20" />
                  <circle
                    class="progress-circle"
                    cx="25"
                    cy="25"
                    r="20"
                    :style="{ strokeDashoffset: progressOffset(image.progress) }"
                  />
                </svg>
                <span class="progress-text">{{ image.progress }}%</span>
              </div>
              <p class="progress-caption">上传中</p>
              <button
                type="button"
                class="cancel-button"
                @click="handleCancelUpload(index)"
                aria-label="取消上传"
              >
                <el-icon><Close /></el-icon>
              </button>
            </div>

            <div v-else class="image-actions">
              <button
                type="button"
                class="action-button preview-button"
                @click="handlePreview(index)"
                aria-label="预览图片"
              >
                <el-icon><ZoomIn /></el-icon>
              </button>
              <button
                type="button"
                class="action-button delete-button"
                @click="handleRemove(index)"
                aria-label="删除图片"
              >
                <el-icon><Delete /></el-icon>
              </button>
            </div>

            <div class="image-index">{{ index + 1 }}</div>
          </div>
        </div>
      </TransitionGroup>

      <button
        v-if="canAddMore"
        type="button"
        class="upload-button"
        :class="{ disabled: uploading }"
        :disabled="uploading"
        @click="handleSelectImage"
      >
        <div class="upload-button-content">
          <div class="upload-icon-wrapper">
            <el-icon class="upload-icon" :class="{ pulse: uploading }">
              <Plus />
            </el-icon>
            <div class="upload-icon-bg" />
          </div>

          <div class="upload-text-wrapper">
            <span class="upload-text">{{ uploadButtonText }}</span>
            <span class="upload-hint">{{ canAddMore ? uploadButtonHint : '已达到数量上限' }}</span>
          </div>
        </div>
      </button>
    </div>

    <input
      ref="fileInputRef"
      type="file"
      accept="image/*"
      multiple
      class="hidden"
      @change="handleFileChange"
    />

    <ImagePreview
      v-if="showPreview"
      :images="imageList.map(img => img.url)"
      :initial-index="previewIndex"
      @close="showPreview = false"
    />
  </div>
</template>

<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, ZoomIn, Delete, Picture, Files, Grid, Close } from '@element-plus/icons-vue'
import ImagePreview from './ImagePreview.vue'
import { uploadApi, UploadError, UploadErrorType } from '@/api/upload'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'

const props = defineProps({
  modelValue: {
    type: Array,
    default: () => [],
  },
  maxCount: {
    type: Number,
    default: 9,
  },
  maxSize: {
    type: Number,
    default: 5,
  },
  compress: {
    type: Boolean,
    default: true,
  },
  compressOptions: {
    type: Object,
    default: () => ({
      maxWidth: 1920,
      maxHeight: 1080,
      quality: 0.85,
    }),
  },
})

const emit = defineEmits([
  'update:modelValue',
  'upload-success',
  'upload-error',
  'upload-progress',
])

const uploadTips = [
  { icon: Picture, label: '支持 JPG、PNG、GIF、WebP' },
  { icon: Files, label: `单张不超过 ${props.maxSize}MB` },
  { icon: Grid, label: `最多上传 ${props.maxCount} 张` },
]

const fileInputRef = ref(null)
const imageList = ref([])
const showPreview = ref(false)
const previewIndex = ref(0)
const uploading = ref(false)
const uploadControllers = ref(new Map())

const activeUploadCount = computed(() => imageList.value.filter(image => image.uploading).length)
const completedCount = computed(() => imageList.value.filter(image => !image.uploading).length)
const remainingCount = computed(() => Math.max(0, props.maxCount - imageList.value.length))
const canAddMore = computed(() => imageList.value.length < props.maxCount)
const overallProgress = computed(() => {
  if (activeUploadCount.value <= 0) return uploading.value ? 0 : 100

  const total = imageList.value
    .filter(image => image.uploading)
    .reduce((sum, image) => sum + Number(image.progress || 0), 0)

  return Math.round(total / activeUploadCount.value)
})
const uploadSubtitle = computed(() => {
  if (activeUploadCount.value > 0) {
    return `保持当前页面即可继续上传，完成后会自动加入发布区。`
  }

  if (imageList.value.length > 0) {
    return `已添加 ${completedCount.value} 张图片，可继续追加或直接发布。`
  }

  return '支持多次选择图片，移动端会优先展示删除和预览按钮。'
})
const uploadButtonText = computed(() => {
  if (uploading.value) return '上传中...'
  return imageList.value.length > 0 ? '继续添加' : '添加图片'
})
const uploadButtonHint = computed(() => {
  if (!canAddMore.value) return '已达到数量上限'
  if (uploading.value) return '请稍候'
  return `还可上传 ${remainingCount.value} 张`
})

const progressOffset = progress => {
  const circumference = 2 * Math.PI * 20
  return circumference - (progress / 100) * circumference
}

const normalizeModelImage = (item, index) => {
  if (!item) return null

  if (typeof item === 'string') {
    return {
      id: `remote-${index}-${item}`,
      url: item,
      uploading: false,
      progress: 100,
    }
  }

  if (typeof item === 'object') {
    const url = item.url || item.path || item.src
    if (!url) return null

    return {
      id: item.id ?? `remote-${index}-${url}`,
      url,
      file: item.file,
      uploading: Boolean(item.uploading),
      progress: item.uploading ? Number(item.progress || 0) : 100,
    }
  }

  return null
}

const normalizeIncomingImages = value => {
  if (!Array.isArray(value)) return []
  return value
    .map((item, index) => normalizeModelImage(item, index))
    .filter(Boolean)
}

const revokeBlobUrl = url => {
  if (url?.startsWith('blob:')) {
    URL.revokeObjectURL(url)
  }
}

const syncImageListFromModel = value => {
  const normalized = normalizeIncomingImages(value)
  const uploadingItems = imageList.value.filter(item => item.uploading)
  const merged = [
    ...normalized,
    ...uploadingItems.filter(item => !normalized.some(normalizedItem => normalizedItem.id === item.id)),
  ]
  const nextUrls = new Set(merged.map(item => item.url))

  imageList.value.forEach(item => {
    if (!nextUrls.has(item.url)) {
      revokeBlobUrl(item.url)
    }
  })

  imageList.value = merged
}

const collectUploadedUrls = () =>
  imageList.value
    .filter(image => !image.uploading && image.url)
    .map(image => image.url)

const emitUploadedUrls = () => {
  emit('update:modelValue', collectUploadedUrls())
}

const emitUploadProgress = () => {
  emit('upload-progress', {
    active: activeUploadCount.value > 0,
    activeUploadCount: activeUploadCount.value,
    uploadedCount: completedCount.value,
    percentage: overallProgress.value,
    totalCount: imageList.value.length,
    maxCount: props.maxCount,
  })
}

const getTempImageIndex = tempId => imageList.value.findIndex(image => image.id === tempId)

const createTempImage = file => {
  const tempId = Date.now() + Math.random()
  imageList.value.push({
    id: tempId,
    url: URL.createObjectURL(file),
    file,
    uploading: true,
    progress: 0,
  })
  return tempId
}

const updateTempProgress = (tempId, percentage) => {
  const index = getTempImageIndex(tempId)
  if (index > -1 && imageList.value[index]) {
    imageList.value[index].progress = percentage
  }
}

const replaceTempImage = (tempId, imageUrl) => {
  const index = getTempImageIndex(tempId)
  if (index === -1) return false

  const currentImage = imageList.value[index]
  revokeBlobUrl(currentImage?.url)
  imageList.value[index] = {
    id: imageUrl,
    url: imageUrl,
    uploading: false,
    progress: 100,
  }
  return true
}

const removeTempImage = tempId => {
  const index = getTempImageIndex(tempId)
  if (index === -1) return
  revokeBlobUrl(imageList.value[index]?.url)
  imageList.value.splice(index, 1)
}

const buildUploadOptions = tempId => ({
  compress: props.compress,
  maxWidth: props.compressOptions.maxWidth,
  maxHeight: props.compressOptions.maxHeight,
  quality: props.compressOptions.quality,
  maxSize: props.maxSize * 1024 * 1024,
  type: 'general',
  generateSizes: false,
  onProgress: progressInfo => {
    updateTempProgress(tempId, progressInfo.percentage)
  },
})

const getUploadedImageUrl = response => {
  if (!isSuccess(response)) {
    throw new Error(getErrorMessage(response))
  }

  const data = getData(response)
  const imageUrl = data?.compressed_image || data?.original_image || data?.url
  if (!imageUrl) {
    throw new Error('无法获取图片 URL')
  }

  return imageUrl
}

const notifyUploadCancelled = () => {
  ElMessage.info({
    message: '已取消上传',
    duration: 2000,
  })
}

const notifyUploadError = (file, error) => {
  const errorMsg = error instanceof UploadError
    ? error.message
    : (error?.message || '图片上传失败')

  ElMessage.error({
    message: errorMsg,
    duration: 3000,
    showClose: true,
  })
  emit('upload-error', { file, error })
}

const registerUploadController = tempId => {
  const { signal, cancel } = uploadApi.createUploadController()
  uploadControllers.value.set(tempId, { cancel })
  return signal
}

const cleanupUploadController = tempId => {
  uploadControllers.value.delete(tempId)
}

const uploadSingleFile = async file => {
  const tempId = createTempImage(file)
  const signal = registerUploadController(tempId)

  try {
    const response = await uploadApi.uploadImage(file, buildUploadOptions(tempId), signal)
    const imageUrl = getUploadedImageUrl(response)
    replaceTempImage(tempId, imageUrl)
    return { success: true }
  } catch (error) {
    removeTempImage(tempId)

    if (error instanceof UploadError && error.type === UploadErrorType.CANCELLED) {
      notifyUploadCancelled()
      return { success: false, cancelled: true }
    }

    notifyUploadError(file, error)
    return { success: false, cancelled: false }
  } finally {
    cleanupUploadController(tempId)
  }
}

const handleSelectImage = () => {
  if (uploading.value || !canAddMore.value) return
  fileInputRef.value?.click()
}

const resetFileInput = () => {
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}

const pickFilesWithinLimit = files => {
  if (!files.length) return []

  if (remainingCount.value <= 0) {
    ElMessage.warning({
      message: `最多只能上传 ${props.maxCount} 张图片`,
      duration: 3000,
      showClose: true,
    })
    return []
  }

  if (files.length <= remainingCount.value) return files

  ElMessage.warning({
    message: `本次最多再添加 ${remainingCount.value} 张，已保留前 ${remainingCount.value} 张`,
    duration: 3000,
    showClose: true,
  })
  return files.slice(0, remainingCount.value)
}

const notifyUploadSummary = (successCount, failCount) => {
  if (successCount <= 0) return

  const uploadedUrls = collectUploadedUrls()
  emit('upload-success', uploadedUrls)

  if (failCount === 0) {
    ElMessage.success({
      message: `成功上传 ${successCount} 张图片`,
      duration: 2000,
      showClose: true,
    })
    return
  }

  ElMessage.warning({
    message: `成功上传 ${successCount} 张，失败 ${failCount} 张`,
    duration: 3000,
    showClose: true,
  })
}

const handleFileChange = async event => {
  const files = pickFilesWithinLimit(Array.from(event.target.files || []))
  if (!files.length) {
    resetFileInput()
    return
  }

  uploading.value = true
  let successCount = 0
  let failCount = 0

  try {
    for (const file of files) {
      const { success, cancelled } = await uploadSingleFile(file)
      if (success) {
        successCount += 1
      } else if (!cancelled) {
        failCount += 1
      }
    }

    emitUploadedUrls()
    notifyUploadSummary(successCount, failCount)
  } finally {
    uploading.value = false
    resetFileInput()
  }
}

const handleCancelUpload = index => {
  const image = imageList.value[index]
  if (image && image.uploading) {
    const controllerInfo = uploadControllers.value.get(image.id)
    controllerInfo?.cancel()
  }
}

const handlePreview = index => {
  previewIndex.value = index
  showPreview.value = true
}

const handleRemove = index => {
  const removedImage = imageList.value[index]
  revokeBlobUrl(removedImage?.url)
  imageList.value.splice(index, 1)
  emitUploadedUrls()

  ElMessage.info({
    message: '图片已删除',
    duration: 2000,
  })
}

watch(
  () => props.modelValue,
  value => {
    syncImageListFromModel(value)
  },
  { deep: true, immediate: true },
)

watch([imageList, uploading], () => {
  emitUploadProgress()
}, {
  deep: true,
  immediate: true,
})

onUnmounted(() => {
  uploadControllers.value.forEach(({ cancel }) => cancel())
  uploadControllers.value.clear()
  imageList.value.forEach(image => {
    revokeBlobUrl(image.url)
  })
})
</script>

<style scoped src="./ImageUpload.css"></style>
