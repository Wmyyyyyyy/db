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

const progressOffset = (progress) => {
  const circumference = 2 * Math.PI * 20
  return circumference - (progress / 100) * circumference
}

const handleSelectImage = () => {
  if (uploading.value) return
  fileInputRef.value?.click()
}

const handleFileChange = async (event) => {
  const files = Array.from(event.target.files)
  if (!files.length) return

  const remainingCount = props.maxCount - imageList.value.length
  if (files.length > remainingCount) {
    ElMessage.warning({
      message: `最多只能上传${props.maxCount}张图片`,
      duration: 3000,
      showClose: true,
    })
    return
  }

  uploading.value = true
  let successCount = 0
  let failCount = 0

  try {
    for (const file of files) {
      const tempId = Date.now() + Math.random()
      const tempImage = {
        id: tempId,
        url: URL.createObjectURL(file),
        file: file,
        uploading: true,
        progress: 0,
      }
      imageList.value.push(tempImage)

      const { controller, signal, cancel } = uploadApi.createUploadController()
      uploadControllers.value.set(tempId, { controller, cancel })

      const findImageIndex = () => imageList.value.findIndex(img => img.id === tempId)

      try {
        const response = await uploadApi.uploadImage(file, {
          compress: props.compress,
          maxWidth: props.compressOptions.maxWidth,
          maxHeight: props.compressOptions.maxHeight,
          quality: props.compressOptions.quality,
          maxSize: props.maxSize * 1024 * 1024,
          type: 'general',
          generateSizes: false,
          onProgress: (progressInfo) => {
            const idx = findImageIndex()
            if (idx > -1 && imageList.value[idx]) {
              imageList.value[idx].progress = progressInfo.percentage
            }
          },
        }, signal)

        if (isSuccess(response)) {
          const data = getData(response)
          const imageUrl = data.compressed_image || data.original_image || data.url
          
          if (imageUrl) {
            const idx = findImageIndex()
            if (idx > -1) {
              const currentImage = imageList.value[idx]
              if (currentImage?.url?.startsWith('blob:')) {
                URL.revokeObjectURL(currentImage.url)
              }
              imageList.value[idx].url = imageUrl
              imageList.value[idx].uploading = false
              imageList.value[idx].progress = 100
            }
            successCount++
          } else {
            throw new Error('无法获取图片URL')
          }
        } else {
          throw new Error(getErrorMessage(response))
        }
      } catch (error) {
        const idx = findImageIndex()
        if (idx > -1) {
          const currentImage = imageList.value[idx]
          if (currentImage?.url?.startsWith('blob:')) {
            URL.revokeObjectURL(currentImage.url)
          }
          imageList.value.splice(idx, 1)
        }
        
        if (error instanceof UploadError && error.type === UploadErrorType.CANCELLED) {
          ElMessage.info({
            message: '已取消上传',
            duration: 2000,
          })
        } else {
          failCount++
          const errorMsg = error instanceof UploadError ? error.message : (error.message || '图片上传失败')
          ElMessage.error({
            message: errorMsg,
            duration: 3000,
            showClose: true,
          })
          emit('upload-error', { file, error })
        }
      } finally {
        uploadControllers.value.delete(tempId)
      }
    }

    const uploadedUrls = imageList.value
      .filter(img => !img.uploading && img.url)
      .map(img => img.url)
    
    emit('update:modelValue', uploadedUrls)
    
    if (successCount > 0) {
      emit('upload-success', uploadedUrls)
      if (failCount === 0) {
        ElMessage.success({
          message: `成功上传 ${successCount} 张图片`,
          duration: 2000,
          showClose: true,
        })
      } else {
        ElMessage.warning({
          message: `成功上传 ${successCount} 张，失败 ${failCount} 张`,
          duration: 3000,
          showClose: true,
        })
      }
    }
  } finally {
    uploading.value = false
    if (fileInputRef.value) {
      fileInputRef.value.value = ''
    }
  }
}

const handleCancelUpload = (index) => {
  const image = imageList.value[index]
  if (image && image.uploading) {
    const controllerInfo = uploadControllers.value.get(image.id)
    if (controllerInfo) {
      controllerInfo.cancel()
    }
  }
}

const handlePreview = (index) => {
  previewIndex.value = index
  showPreview.value = true
}

const handleRemove = (index) => {
  const removedImage = imageList.value[index]
  
  if (removedImage.url && removedImage.url.startsWith('blob:')) {
    URL.revokeObjectURL(removedImage.url)
  }
  
  imageList.value.splice(index, 1)
  
  const uploadedUrls = imageList.value
    .filter(img => !img.uploading && img.url)
    .map(img => img.url)
  
  emit('update:modelValue', uploadedUrls)
  
  ElMessage.info({
    message: '图片已删除',
    duration: 2000,
  })
}

onUnmounted(() => {
  uploadControllers.value.forEach(({ cancel }) => cancel())
  uploadControllers.value.clear()
  
  imageList.value.forEach(img => {
    if (img.url?.startsWith('blob:')) {
      URL.revokeObjectURL(img.url)
    }
  })
})
</script>

<style scoped>
/* ===== 容器 ===== */
.image-upload {
  width: 100%;
}

/* ===== 上传区域 ===== */
.upload-area {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
  gap: 1rem;
  margin-bottom: 1rem;
}

/* ===== 图片项动画 ===== */
.image-list-enter-active,
.image-list-leave-active {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.image-list-enter-from {
  opacity: 0;
  transform: scale(0.8) translateY(20px);
}

.image-list-leave-to {
  opacity: 0;
  transform: scale(0.8) translateY(-20px);
}

.image-list-move {
  transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

/* ===== 图片项 ===== */
.image-item {
  position: relative;
  width: 100%;
  padding-bottom: 100%;
  border-radius: 12px;
  overflow: hidden;
  background: linear-gradient(135deg, #f5f3ef 0%, #e8f1ed 100%);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.image-item:hover {
  box-shadow: 0 8px 24px rgba(90, 125, 110, 0.15);
  transform: translateY(-4px);
}

.image-item.uploading {
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.8;
  }
}

/* ===== 图片包装器 ===== */
.image-wrapper {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

.image-wrapper img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.image-item:hover .image-wrapper img {
  transform: scale(1.05);
}

/* ===== 上传进度 ===== */
.upload-progress {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
}

.progress-ring {
  position: relative;
  width: 60px;
  height: 60px;
}

.progress-svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.progress-circle-bg {
  fill: none;
  stroke: rgba(255, 255, 255, 0.2);
  stroke-width: 3;
}

.progress-circle {
  fill: none;
  stroke: #5a7d6e;
  stroke-width: 3;
  stroke-linecap: round;
  stroke-dasharray: 125.6;
  transition: stroke-dashoffset 0.3s ease;
}

.progress-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: white;
  font-size: 0.875rem;
  font-weight: 600;
}

/* ===== 取消按钮 ===== */
.cancel-button {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.3s ease;
  color: white;
}

.cancel-button:hover {
  background: rgba(217, 122, 106, 0.9);
  border-color: #d97a6a;
}

.cancel-button .el-icon {
  font-size: 1rem;
}

/* ===== 操作按钮 ===== */
.image-actions {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.image-item:hover .image-actions {
  opacity: 1;
}

.action-button {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.95);
  border: none;
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.action-button:hover {
  transform: scale(1.15);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.action-button:active {
  transform: scale(0.95);
}

.preview-button {
  color: #5a7d6e;
}

.preview-button:hover {
  background: #5a7d6e;
  color: white;
}

.delete-button {
  color: #d97a6a;
}

.delete-button:hover {
  background: #d97a6a;
  color: white;
}

.action-button .el-icon {
  font-size: 1.25rem;
}

/* ===== 图片序号 ===== */
.image-index {
  position: absolute;
  top: 8px;
  left: 8px;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(90, 125, 110, 0.9);
  color: white;
  font-size: 0.75rem;
  font-weight: 600;
  border-radius: 50%;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

/* ===== 上传按钮 ===== */
.upload-button {
  position: relative;
  width: 100%;
  padding-bottom: 100%;
  border: 2px dashed rgba(90, 125, 110, 0.3);
  border-radius: 12px;
  background: linear-gradient(135deg, #fdfcf9 0%, #f9f6f0 100%);
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
}

.upload-button:hover:not(.disabled) {
  border-color: #5a7d6e;
  background: linear-gradient(135deg, #ffffff 0%, #f5f3ef 100%);
  box-shadow: 0 4px 16px rgba(90, 125, 110, 0.1);
  transform: translateY(-2px);
}

.upload-button:active:not(.disabled) {
  transform: translateY(0);
}

.upload-button.disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.upload-button-content {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

/* ===== 上传图标 ===== */
.upload-icon-wrapper {
  position: relative;
  margin-bottom: 0.75rem;
}

.upload-icon {
  font-size: 2rem;
  color: #5a7d6e;
  transition: all 0.3s ease;
  position: relative;
  z-index: 2;
}

.upload-button:hover:not(.disabled) .upload-icon {
  transform: scale(1.1) rotate(90deg);
}

.upload-icon.pulse {
  animation: iconPulse 1.5s ease-in-out infinite;
}

@keyframes iconPulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
}

.upload-icon-bg {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 48px;
  height: 48px;
  background: radial-gradient(circle, rgba(90, 125, 110, 0.1) 0%, transparent 70%);
  border-radius: 50%;
  transition: all 0.3s ease;
}

.upload-button:hover:not(.disabled) .upload-icon-bg {
  width: 60px;
  height: 60px;
  background: radial-gradient(circle, rgba(90, 125, 110, 0.15) 0%, transparent 70%);
}

/* ===== 文字提示 ===== */
.upload-text-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
}

.upload-text {
  font-size: 0.875rem;
  font-weight: 500;
  color: #4a4a3a;
  transition: color 0.3s ease;
}

.upload-button:hover:not(.disabled) .upload-text {
  color: #5a7d6e;
}

.upload-hint {
  font-size: 0.75rem;
  color: #9a9a8a;
  font-weight: 500;
}

/* ===== 装饰元素 ===== */
.upload-decoration {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  opacity: 0.3;
}

.decoration-line {
  position: absolute;
  background: linear-gradient(90deg, transparent, rgba(90, 125, 110, 0.2), transparent);
  height: 1px;
  width: 100%;
  transition: all 0.3s ease;
}

.line-1 {
  top: 20%;
  left: 0;
}

.line-2 {
  bottom: 20%;
  left: 0;
}

.upload-button:hover:not(.disabled) .decoration-line {
  background: linear-gradient(90deg, transparent, rgba(90, 125, 110, 0.4), transparent);
}

.decoration-dot {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 4px;
  height: 4px;
  background: rgba(90, 125, 110, 0.3);
  border-radius: 50%;
  transition: all 0.3s ease;
}

.upload-button:hover:not(.disabled) .decoration-dot {
  width: 6px;
  height: 6px;
  background: rgba(90, 125, 110, 0.5);
}

/* ===== 上传提示 ===== */
.upload-tips {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  padding: 1rem;
  background: linear-gradient(135deg, #f9f6f0 0%, #f5f3ef 100%);
  border-radius: 12px;
  border: 1px solid rgba(90, 125, 110, 0.1);
}

.tip-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex: 1;
  min-width: 150px;
}

.tip-icon {
  font-size: 1.125rem;
  color: #5a7d6e;
  flex-shrink: 0;
}

.tip-text {
  font-size: 0.8125rem;
  color: #6a6a5a;
  line-height: 1.4;
}

/* ===== 响应式设计 ===== */
@media (max-width: 768px) {
  .upload-area {
    grid-template-columns: repeat(3, 1fr);
    gap: 0.75rem;
  }

  .image-item {
    border-radius: 8px;
  }

  .action-button {
    width: 36px;
    height: 36px;
  }

  .action-button .el-icon {
    font-size: 1.125rem;
  }

  .upload-icon {
    font-size: 1.75rem;
  }

  .upload-text {
    font-size: 0.8125rem;
  }

  .upload-hint {
    font-size: 0.7rem;
  }

  .upload-tips {
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.875rem;
  }

  .tip-item {
    min-width: auto;
  }

  .tip-icon {
    font-size: 1rem;
  }

  .tip-text {
    font-size: 0.75rem;
  }
}

@media (max-width: 480px) {
  .upload-area {
    gap: 0.5rem;
  }

  .image-item {
    border-radius: 6px;
  }

  .upload-button {
    border-radius: 6px;
  }
}

/* ===== 无障碍支持 ===== */
.upload-button:focus-visible {
  outline: 2px solid #5a7d6e;
  outline-offset: 2px;
}

.action-button:focus-visible {
  outline: 2px solid #5a7d6e;
  outline-offset: 2px;
}

.cancel-button:focus-visible {
  outline: 2px solid white;
  outline-offset: 2px;
}

/* ===== 动画优化 ===== */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
</style>
