<template>
  <div class="image-preview-container">
    <!-- 图片预览网格 -->
    <div v-if="modelValue.length > 0" class="image-preview-grid" :class="gridClass">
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
              <div class="text-xs text-muted-foreground mt-2">{{ item.percentage || 0 }}%</div>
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
        <div class="add-text">添加图片</div>
        <div class="add-count">{{ modelValue.length }}/{{ max }}</div>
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
      <div class="empty-text">点击或拖拽上传图片</div>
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
        xs: 2, // 移动端 2 列
        sm: 3, // 平板 3 列
        md: 4, // 桌面 4 列
        lg: 4, // 大屏 4 列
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
    return props.modelValue.filter(item => item.url && item.status !== 'fail').map(item => item.url)
  })

  // 格式化文件大小
  const formatFileSize = bytes => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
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
  const handlePreview = index => {
    // 过滤掉失败和上传中的图片
    const validImages = props.modelValue.filter(
      item => item.url && item.status !== 'fail' && item.status !== 'uploading'
    )

    if (validImages.length === 0) return

    // 找到当前图片在有效图片列表中的索引
    const validIndex = validImages.findIndex(img => img.uid === props.modelValue[index].uid)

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

<style scoped src="./ImagePreview.css"></style>
