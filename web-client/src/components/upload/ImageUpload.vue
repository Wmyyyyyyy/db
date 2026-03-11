<template>
  <div class="image-upload">
    <div class="upload-header">
      <div class="upload-heading">
        <div class="upload-title-row">
          <h3 class="upload-title">图片</h3>
          <span class="upload-counter">{{ imageList.length }}/{{ maxCount }}</span>
        </div>
        <p class="upload-subtitle">{{ uploadSubtitle }}</p>
      </div>

      <div class="upload-status-pill" :class="{ active: activeUploadCount > 0, full: !canAddMore }">
        <template v-if="activeUploadCount > 0"> 正在上传 {{ activeUploadCount }} 张 </template>
        <template v-else-if="canAddMore"> 还可添加 {{ remainingCount }} 张 </template>
        <template v-else> 已达到上限 </template>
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
        <span class="progress-description"> 已完成 {{ completedCount }} 张 </span>
      </div>
      <div class="progress-track">
        <div class="progress-track-bar" :style="{ width: `${overallProgress}%` }"></div>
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
            <div class="upload-icon-bg"></div>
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
  import { computed } from 'vue'
  import { Plus, ZoomIn, Delete, Picture, Files, Grid, Close } from '@element-plus/icons-vue'
  import ImagePreview from './ImagePreview.vue'
  import { useImageUploadState } from '@/composables/useImageUploadState'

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

  const {
    fileInputRef,
    imageList,
    showPreview,
    previewIndex,
    uploading,
    activeUploadCount,
    completedCount,
    remainingCount,
    canAddMore,
    overallProgress,
    progressOffset,
    handleSelectImage,
    handleFileChange,
    handleCancelUpload,
    handlePreview,
    handleRemove,
  } = useImageUploadState(props, emit)

  const uploadSubtitle = computed(() => {
    if (activeUploadCount.value > 0) {
      return '保持当前页面即可继续上传，完成后会自动加入发布区。'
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
</script>

<style scoped src="./ImageUpload.css"></style>
