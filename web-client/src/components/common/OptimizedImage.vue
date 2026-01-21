<template>
  <div class="optimized-image" :class="{ loading: isLoading, error: hasError }">
    <!-- 加载状态 -->
    <div v-if="isLoading" class="image-skeleton">
      <div class="skeleton-content">
        <div class="skeleton-animation"></div>
      </div>
    </div>
    
    <!-- 错误状态 -->
    <div v-else-if="hasError" class="image-error">
      <el-icon class="error-icon"><Picture /></el-icon>
      <span class="error-text">图片加载失败</span>
    </div>
    
    <!-- 图片内容 -->
    <picture v-else class="image-picture">
      <!-- WebP格式 -->
      <source 
        v-if="webpSrc" 
        :srcset="webpSrcSet" 
        :sizes="sizes"
        type="image/webp"
      >
      
      <!-- 降级格式 -->
      <img
        ref="imageRef"
        :src="fallbackSrc"
        :srcset="fallbackSrcSet"
        :sizes="sizes"
        :alt="alt"
        :loading="lazyLoad ? 'lazy' : 'eager'"
        :class="imageClass"
        @load="handleLoad"
        @error="handleError"
        @click="handleClick"
      >
    </picture>
    
    <!-- 图片信息覆盖层 -->
    <div v-if="showInfo && imageInfo" class="image-info">
      <div class="info-item">
        <span class="info-label">尺寸:</span>
        <span class="info-value">{{ imageInfo.width }}×{{ imageInfo.height }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">大小:</span>
        <span class="info-value">{{ formatFileSize(imageInfo.size) }}</span>
      </div>
      <div v-if="imageInfo.compression" class="info-item">
        <span class="info-label">压缩:</span>
        <span class="info-value">{{ imageInfo.compression }}%</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { Picture } from '@element-plus/icons-vue'

const props = defineProps({
  // 图片源
  src: {
    type: String,
    required: true
  },
  
  // WebP格式图片源
  webpSrc: {
    type: String,
    default: ''
  },
  
  // 多尺寸图片配置
  sizes: {
    type: String,
    default: '100vw'
  },
  
  // 响应式图片源集
  srcSet: {
    type: String,
    default: ''
  },
  
  // WebP响应式图片源集
  webpSrcSet: {
    type: String,
    default: ''
  },
  
  // 图片描述
  alt: {
    type: String,
    default: ''
  },
  
  // 懒加载
  lazyLoad: {
    type: Boolean,
    default: true
  },
  
  // 图片类名
  imageClass: {
    type: String,
    default: ''
  },
  
  // 是否显示图片信息
  showInfo: {
    type: Boolean,
    default: false
  },
  
  // 图片信息
  imageInfo: {
    type: Object,
    default: null
  },
  
  // 点击事件
  clickable: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['load', 'error', 'click'])

// 响应式数据
const imageRef = ref(null)
const isLoading = ref(true)
const hasError = ref(false)

// 计算属性
const fallbackSrc = computed(() => {
  // 如果有WebP源，优先使用原始源作为降级
  return props.src
})

const fallbackSrcSet = computed(() => {
  return props.srcSet
})

// 方法
const handleLoad = () => {
  isLoading.value = false
  hasError.value = false
  emit('load')
}

const handleError = () => {
  isLoading.value = false
  hasError.value = true
  emit('error')
}

const handleClick = (event) => {
  if (props.clickable) {
    emit('click', event)
  }
}

const formatFileSize = (bytes) => {
  if (!bytes) return '0 B'
  
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 监听src变化，重置状态
watch(() => props.src, () => {
  isLoading.value = true
  hasError.value = false
})

// 组件挂载时检查图片是否已加载
onMounted(() => {
  if (imageRef.value && imageRef.value.complete) {
    handleLoad()
  }
})
</script>

<style scoped>
.optimized-image {
  position: relative;
  display: inline-block;
  overflow: hidden;
}

.image-skeleton {
  width: 100%;
  height: 200px;
  background: #f5f5f5;
  border-radius: 8px;
  position: relative;
  overflow: hidden;
}

.skeleton-content {
  width: 100%;
  height: 100%;
  position: relative;
}

.skeleton-animation {
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.6),
    transparent
  );
  animation: skeleton-loading 1.5s infinite;
}

@keyframes skeleton-loading {
  0% {
    left: -100%;
  }
  100% {
    left: 100%;
  }
}

.image-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 200px;
  background: #f9f9f9;
  border: 1px dashed #ddd;
  border-radius: 8px;
  color: #999;
}

.error-icon {
  font-size: 48px;
  margin-bottom: 8px;
}

.error-text {
  font-size: 14px;
}

.image-picture {
  display: block;
  width: 100%;
}

.image-picture img {
  width: 100%;
  height: auto;
  display: block;
  border-radius: 8px;
  transition: all 0.3s ease;
}

.clickable .image-picture img {
  cursor: pointer;
}

.clickable .image-picture img:hover {
  transform: scale(1.02);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.image-info {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.7));
  color: white;
  padding: 16px 12px 12px;
  font-size: 12px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  margin-bottom: 4px;
}

.info-item:last-child {
  margin-bottom: 0;
}

.info-label {
  opacity: 0.8;
}

.info-value {
  font-weight: 500;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .image-skeleton,
  .image-error {
    height: 150px;
  }
  
  .error-icon {
    font-size: 36px;
  }
  
  .image-info {
    padding: 12px 8px 8px;
    font-size: 11px;
  }
}
</style>