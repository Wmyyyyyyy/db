<template>
  <div class="image-upload">
    <!-- 上传区域 -->
    <div class="upload-area">
      <!-- 已上传的图片 -->
      <TransitionGroup name="image-list">
        <div
          v-for="(image, index) in imageList"
          :key="image.url"
          class="image-item"
          :class="{ uploading: image.uploading }"
        >
          <!-- 图片容器 -->
          <div class="image-wrapper">
            <img :src="image.url" :alt="`图片${index + 1}`" />
            
            <!-- 上传进度 -->
            <div v-if="image.uploading" class="upload-progress">
              <div class="progress-ring">
                <svg class="progress-svg" viewBox="0 0 50 50">
                  <circle
                    class="progress-circle-bg"
                    cx="25"
                    cy="25"
                    r="20"
                  />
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
              <!-- 取消按钮 -->
              <button
                class="cancel-button"
                @click="handleCancelUpload(index)"
                aria-label="取消上传"
              >
                <el-icon><Close /></el-icon>
              </button>
            </div>

            <!-- 操作按钮 -->
            <div v-else class="image-actions">
              <button
                class="action-button preview-button"
                @click="handlePreview(index)"
                aria-label="预览图片"
              >
                <el-icon><ZoomIn /></el-icon>
              </button>
              <button
                class="action-button delete-button"
                @click="handleRemove(index)"
                aria-label="删除图片"
              >
                <el-icon><Delete /></el-icon>
              </button>
            </div>

            <!-- 图片序号 -->
            <div class="image-index">{{ index + 1 }}</div>
          </div>
        </div>
      </TransitionGroup>

      <!-- 上传按钮 -->
      <div
        v-if="imageList.length < maxCount"
        class="upload-button"
        :class="{ disabled: uploading }"
        @click="handleSelectImage"
        role="button"
        tabindex="0"
        @keyup.enter="handleSelectImage"
        @keyup.space="handleSelectImage"
      >
        <div class="upload-button-content">
          <!-- 图标动画 -->
          <div class="upload-icon-wrapper">
            <el-icon class="upload-icon" :class="{ pulse: uploading }">
              <Plus />
            </el-icon>
            <div class="upload-icon-bg"></div>
          </div>

          <!-- 文字提示 -->
          <div class="upload-text-wrapper">
            <span class="upload-text">{{ uploading ? '上传中...' : '添加图片' }}</span>
            <span class="upload-hint">{{ imageList.length }}/{{ maxCount }}</span>
          </div>

          <!-- 装饰元素 -->
          <div class="upload-decoration">
            <div class="decoration-line line-1"></div>
            <div class="decoration-line line-2"></div>
            <div class="decoration-dot"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- 上传提示 -->
    <div v-if="imageList.length === 0" class="upload-tips">
      <div class="tip-item">
        <el-icon class="tip-icon"><Picture /></el-icon>
        <span class="tip-text">支持 JPG、PNG、GIF、WebP 格式</span>
      </div>
      <div class="tip-item">
        <el-icon class="tip-icon"><Files /></el-icon>
        <span class="tip-text">单张图片不超过 {{ maxSize }}MB</span>
      </div>
      <div class="tip-item">
        <el-icon class="tip-icon"><Grid /></el-icon>
        <span class="tip-text">最多上传 {{ maxCount }} 张图片</span>
      </div>
    </div>

    <!-- 隐藏的文件输入 -->
    <input
      ref="fileInputRef"
      type="file"
      accept="image/*"
      multiple
      style="display: none"
      @change="handleFileChange"
    />

    <!-- 图片预览 -->
    <ImagePreview
      v-if="showPreview"
      :images="imageList.map(img => img.url)"
      :initial-index="previewIndex"
      @close="showPreview = false"
    />
  </div>
</template>

<script setup>
import { ref, onUnmounted } from 'vue'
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

const emit = defineEmits(['update:modelValue', 'upload-success', 'upload-error'])

const fileInputRef = ref(null)
const imageList = ref([...props.modelValue])
const showPreview = ref(false)
const previewIndex = ref(0)
const uploading = ref(false)
const uploadControllers = ref(new Map())

const progressOffset = progress => {
  const circumference = 2 * Math.PI * 20
  return circumference - (progress / 100) * circumference
}

const revokeBlobUrl = url => {
  if (url?.startsWith('blob:')) {
    URL.revokeObjectURL(url)
  }
}

const collectUploadedUrls = () =>
  imageList.value
    .filter(img => !img.uploading && img.url)
    .map(img => img.url)

const emitUploadedUrls = () => {
  emit('update:modelValue', collectUploadedUrls())
}

const getTempImageIndex = tempId => imageList.value.findIndex(img => img.id === tempId)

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
  const idx = getTempImageIndex(tempId)
  if (idx > -1 && imageList.value[idx]) {
    imageList.value[idx].progress = percentage
  }
}

const replaceTempImage = (tempId, imageUrl) => {
  const idx = getTempImageIndex(tempId)
  if (idx === -1) return false

  const currentImage = imageList.value[idx]
  revokeBlobUrl(currentImage?.url)
  imageList.value[idx].url = imageUrl
  imageList.value[idx].uploading = false
  imageList.value[idx].progress = 100
  return true
}

const removeTempImage = tempId => {
  const idx = getTempImageIndex(tempId)
  if (idx === -1) return
  revokeBlobUrl(imageList.value[idx]?.url)
  imageList.value.splice(idx, 1)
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
  const { controller, signal, cancel } = uploadApi.createUploadController()
  uploadControllers.value.set(tempId, { controller, cancel })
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
  if (uploading.value) return
  fileInputRef.value?.click()
}

const resetFileInput = () => {
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}

const ensureFileCountValid = files => {
  const remainingCount = props.maxCount - imageList.value.length
  if (files.length <= remainingCount) return true

  ElMessage.warning({
    message: `最多只能上传 ${props.maxCount} 张图片`,
    duration: 3000,
    showClose: true,
  })
  return false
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
  const files = Array.from(event.target.files)
  if (!files.length) return

  if (!ensureFileCountValid(files)) {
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
    if (controllerInfo) {
      controllerInfo.cancel()
    }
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

onUnmounted(() => {
  uploadControllers.value.forEach(({ cancel }) => cancel())
  uploadControllers.value.clear()
  imageList.value.forEach(img => {
    revokeBlobUrl(img.url)
  })
})
</script>

<style scoped src="./ImageUpload.css"></style>

