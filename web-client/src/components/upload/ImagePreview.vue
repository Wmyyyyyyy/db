<template>
  <div class="image-preview-container">
    <!-- 图片预览网格 -->
    <div
      v-if="modelValue.length > 0"
      class="image-preview-grid"
      :class="gridClass"
    >
      <!-- 图片项 -->
      <TransitionGroup name="image-list">
        <div
          v-for="(item, index) in modelValue"
          :key="item.uid"
          class="image-preview-item group"
          :class="{ 'is-uploading': item.status === 'uploading' }"
          @click="handlePreview(index)"
        >
          <!-- 图片容器 -->
          <div class="image-wrapper">
            <!-- 加载状态 -->
            <div v-if="!item.url && item.status === 'uploading'" class="image-loading">
              <el-icon class="animate-spin text-primary" :size="32">
                <Loading />
              </el-icon>
              <div class="text-xs text-muted-foreground mt-2">
                {{ item.percentage || 0 }}%
              </div>
            </div>

            <!-- 图片 -->
            <img
              v-else
              :src="item.url"
              :alt="`预览图片 ${index + 1}，共 ${modelValue.length} 张`"
              class="preview-image"
              loading="lazy"
              role="img"
            />

            <!-- 遮罩层 -->
            <div class="image-overlay">
              <!-- 操作按钮组 -->
              <div class="action-buttons">
                <!-- 预览按钮 -->
                <el-button
                  type="info"
                  size="small"
                  circle
                  :aria-label="`预览第 ${index + 1} 张图片`"
                  @click.stop="handlePreview(index)"
                  class="action-btn"
                >
                  <el-icon><ZoomIn /></el-icon>
                </el-button>

                <!-- 删除按钮 -->
                <el-button
                  type="danger"
                  size="small"
                  circle
                  :aria-label="`删除第 ${index + 1} 张图片`"
                  @click.stop="handleRemove(item, index)"
                  class="action-btn"
                >
                  <el-icon><Delete /></el-icon>
                </el-button>
              </div>

              <!-- 图片信息 -->
              <div class="image-info">
                <!-- 序号 -->
                <div class="image-index">
                  {{ index + 1 }}
                </div>

                <!-- 文件大小 -->
                <div v-if="showSize && item.size" class="image-size">
                  {{ formatFileSize(item.size) }}
                </div>
              </div>

              <!-- 上传进度 -->
              <div v-if="item.status === 'uploading'" class="upload-progress">
                <el-progress
                  :percentage="item.percentage || 0"
                  :stroke-width="4"
                  :show-text="false"
                  status="success"
                />
              </div>

              <!-- 上传失败 -->
              <div v-if="item.status === 'fail'" class="upload-fail">
                <el-icon class="text-destructive" :size="24">
                  <CircleClose />
                </el-icon>
                <div class="text-xs text-destructive mt-1">上传失败</div>
                <el-button
                  size="small"
                  type="danger"
                  text
                  @click.stop="handleRetry(item, index)"
                  class="mt-2"
                >
                  重试
                </el-button>
              </div>
            </div>

            <!-- 拖拽手柄 -->
            <div v-if="sortable" class="drag-handle">
              <el-icon><Rank /></el-icon>
            </div>
          </div>
        </div>
      </TransitionGroup>

      <!-- 添加按钮 -->
      <div
        v-if="modelValue.length < max"
        class="image-add-button"
        @click="handleAdd"
        role="button"
        :aria-label="`添加图片，已选择 ${modelValue.length} 张，最多 ${max} 张`"
        tabindex="0"
        @keydown.enter="handleAdd"
        @keydown.space.prevent="handleAdd"
      >
        <el-icon :size="32" class="add-icon">
          <Plus />
        </el-icon>
        <div class="add-text">
          添加图片
        </div>
        <div class="add-count">
          {{ modelValue.length }}/{{ max }}
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div
      v-else
      class="image-empty-state"
      @click="handleAdd"
      role="button"
      aria-label="点击上传图片"
      tabindex="0"
      @keydown.enter="handleAdd"
      @keydown.space.prevent="handleAdd"
    >
      <el-icon :size="48" class="empty-icon">
        <Picture />
      </el-icon>
      <div class="empty-text">
        点击或拖拽上传图片
      </div>
      <div class="empty-hint">
        支持 JPG、PNG、GIF、WebP，最多 {{ max }} 张，单张最大 {{ maxSizeMB }}MB
      </div>
    </div>

    <!-- 图片查看器 -->
    <el-image-viewer
      v-if="showViewer"
      :url-list="imageUrls"
      :initial-index="currentIndex"
      :hide-on-click-modal="true"
      :teleported="true"
      @close="showViewer = false"
    />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import {
  Plus,
  Picture,
  ZoomIn,
  Delete,
  Loading,
  CircleClose,
  Rank,
} from '@element-plus/icons-vue'
import { ElImageViewer } from 'element-plus'

const props = defineProps({
  // v-model 绑定的图片列表
  modelValue: {
    type: Array,
    default: () => [],
  },
  // 最大上传数量
  max: {
    type: Number,
    default: 9,
  },
  // 最大文件大小（MB）
  maxSizeMB: {
    type: Number,
    default: 20,
  },
  // 是否显示文件大小
  showSize: {
    type: Boolean,
    default: true,
  },
  // 是否可排序
  sortable: {
    type: Boolean,
    default: false,
  },
  // 网格列数（响应式）
  columns: {
    type: Object,
    default: () => ({
      xs: 2,  // 移动端 2 列
      sm: 3,  // 平板 3 列
      md: 4,  // 桌面 4 列
      lg: 4,   // 大屏 4 列
    }),
  },
})

const emit = defineEmits(['update:modelValue', 'add', 'remove', 'preview', 'retry'])

// 图片查看器
const showViewer = ref(false)
const currentIndex = ref(0)

// 计算网格类名
const gridClass = computed(() => {
  const { xs, sm, md, lg } = props.columns
  return `grid-cols-${xs} sm:grid-cols-${sm} md:grid-cols-${md} lg:grid-cols-${lg}`
})

// 图片 URL 列表（用于查看器）
const imageUrls = computed(() => {
  return props.modelValue
    .filter(item => item.url && item.status !== 'fail')
    .map(item => item.url)
})

// 格式化文件大小
const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
}

// 添加图片
const handleAdd = () => {
  emit('add')
}

// 删除图片
const handleRemove = (item, index) => {
  emit('remove', item, index)
}

// 预览图片
const handlePreview = (index) => {
  // 过滤掉失败和上传中的图片
  const validImages = props.modelValue.filter(
    item => item.url && item.status !== 'fail' && item.status !== 'uploading',
  )
  
  if (validImages.length === 0) return
  
  // 找到当前图片在有效图片列表中的索引
  const validIndex = validImages.findIndex(
    img => img.uid === props.modelValue[index].uid,
  )
  
  if (validIndex !== -1) {
    currentIndex.value = validIndex
    showViewer.value = true
    emit('preview', index)
  }
}

// 重试上传
const handleRetry = (item, index) => {
  emit('retry', item, index)
}
</script>

<style scoped>
/* 容器 */
.image-preview-container {
  width: 100%;
}

/* 网格布局 */
.image-preview-grid {
  display: grid;
  gap: 12px;
}

/* 图片项 */
.image-preview-item {
  position: relative;
  aspect-ratio: 1;
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s ease;
  background: hsl(var(--muted) / 0.3);
}

.image-preview-item:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px hsl(var(--primary) / 0.15);
}

.image-preview-item.is-uploading {
  cursor: not-allowed;
}

/* 图片包装器 */
.image-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  border: 2px solid hsl(var(--border));
  border-radius: 12px;
  overflow: hidden;
  background: hsl(var(--card));
}

/* 预览图片 */
.preview-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.image-preview-item:hover .preview-image {
  transform: scale(1.1);
}

/* 加载状态 */
.image-loading {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: hsl(var(--muted) / 0.5);
  backdrop-filter: blur(4px);
}

/* 遮罩层 */
.image-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to top,
    hsl(var(--foreground) / 0.8) 0%,
    hsl(var(--foreground) / 0.4) 50%,
    transparent 100%
  );
  opacity: 0;
  transition: opacity 0.3s ease;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 12px;
}

.image-preview-item:hover .image-overlay {
  opacity: 1;
}

.image-preview-item.is-uploading .image-overlay {
  opacity: 1;
  background: hsl(var(--foreground) / 0.1);
}

/* 操作按钮组 */
.action-buttons {
  display: flex;
  gap: 8px;
  justify-content: center;
  align-items: center;
  flex: 1;
  opacity: 0;
  transform: translateY(-10px);
  transition: all 0.3s ease;
}

.image-preview-item:hover .action-buttons {
  opacity: 1;
  transform: translateY(0);
}

.action-btn {
  box-shadow: 0 4px 12px hsl(var(--foreground) / 0.3);
  backdrop-filter: blur(8px);
  transform: scale(0.9);
  transition: all 0.2s ease;
}

.action-btn:hover {
  transform: scale(1.1);
}

/* 图片信息 */
.image-info {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
}

.image-index {
  background: hsl(var(--foreground) / 0.8);
  color: hsl(var(--background));
  font-size: 12px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 12px;
  backdrop-filter: blur(8px);
}

.image-size {
  background: hsl(var(--foreground) / 0.8);
  color: hsl(var(--background));
  font-size: 11px;
  padding: 4px 8px;
  border-radius: 8px;
  backdrop-filter: blur(8px);
}

/* 上传进度 */
.upload-progress {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 0 12px 12px;
}

/* 上传失败 */
.upload-fail {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: hsl(var(--background) / 0.95);
  backdrop-filter: blur(8px);
}

/* 拖拽手柄 */
.drag-handle {
  position: absolute;
  top: 8px;
  right: 8px;
  background: hsl(var(--foreground) / 0.8);
  color: hsl(var(--background));
  padding: 6px;
  border-radius: 8px;
  cursor: move;
  opacity: 0;
  transition: opacity 0.3s ease;
  backdrop-filter: blur(8px);
}

.image-preview-item:hover .drag-handle {
  opacity: 1;
}

/* 添加按钮 */
.image-add-button {
  aspect-ratio: 1;
  border: 2px dashed hsl(var(--border));
  border-radius: 12px;
  background: hsl(var(--muted) / 0.3);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  gap: 8px;
}

.image-add-button:hover {
  border-color: hsl(var(--primary));
  background: hsl(var(--primary) / 0.05);
  transform: translateY(-2px);
}

.image-add-button:focus {
  outline: 2px solid hsl(var(--primary));
  outline-offset: 2px;
}

.add-icon {
  color: hsl(var(--muted-foreground));
  transition: all 0.3s ease;
}

.image-add-button:hover .add-icon {
  color: hsl(var(--primary));
  transform: scale(1.1);
}

.add-text {
  font-size: 14px;
  font-weight: 500;
  color: hsl(var(--muted-foreground));
  transition: color 0.3s ease;
}

.image-add-button:hover .add-text {
  color: hsl(var(--primary));
}

.add-count {
  font-size: 12px;
  color: hsl(var(--muted-foreground));
  background: hsl(var(--muted));
  padding: 2px 8px;
  border-radius: 12px;
}

/* 空状态 */
.image-empty-state {
  border: 2px dashed hsl(var(--border));
  border-radius: 16px;
  background: hsl(var(--muted) / 0.3);
  padding: 48px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  gap: 12px;
  min-height: 240px;
}

.image-empty-state:hover {
  border-color: hsl(var(--primary));
  background: hsl(var(--primary) / 0.05);
  transform: translateY(-2px);
}

.image-empty-state:focus {
  outline: 2px solid hsl(var(--primary));
  outline-offset: 2px;
}

.empty-icon {
  color: hsl(var(--muted-foreground));
  transition: all 0.3s ease;
}

.image-empty-state:hover .empty-icon {
  color: hsl(var(--primary));
  transform: scale(1.1);
}

.empty-text {
  font-size: 16px;
  font-weight: 500;
  color: hsl(var(--foreground));
}

.empty-hint {
  font-size: 13px;
  color: hsl(var(--muted-foreground));
  text-align: center;
  max-width: 300px;
  line-height: 1.5;
}

/* 过渡动画 */
.image-list-move,
.image-list-enter-active,
.image-list-leave-active {
  transition: all 0.3s ease;
}

.image-list-enter-from {
  opacity: 0;
  transform: scale(0.8) translateY(20px);
}

.image-list-leave-to {
  opacity: 0;
  transform: scale(0.8) translateY(-20px);
}

.image-list-leave-active {
  position: absolute;
}

/* 加载动画 */
@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.animate-spin {
  animation: spin 1s linear infinite;
}

/* 响应式优化 */
@media (max-width: 640px) {
  .image-preview-grid {
    gap: 8px;
  }

  .image-wrapper {
    border-width: 1px;
  }

  .action-btn {
    width: 36px;
    height: 36px;
  }

  .image-empty-state {
    padding: 32px 16px;
    min-height: 200px;
  }

  .empty-icon {
    font-size: 40px;
  }

  .empty-text {
    font-size: 14px;
  }

  .empty-hint {
    font-size: 12px;
  }
}

/* 触摸设备优化 */
@media (hover: none) {
  .image-overlay {
    opacity: 0.8;
  }

  .action-buttons {
    opacity: 1;
    transform: translateY(0);
  }

  .drag-handle {
    opacity: 1;
  }
}

/* 高对比度模式 */
@media (prefers-contrast: high) {
  .image-wrapper {
    border-width: 3px;
  }

  .image-add-button,
  .image-empty-state {
    border-width: 3px;
  }
}

/* 减少动画模式 */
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
