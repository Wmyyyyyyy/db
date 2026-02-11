<template>
  <div 
    class="optimized-image"
    :class="{
      loading: isLoading,
      error: hasError,
      'mobile-optimization': isMobile
    }"
    ref="imageContainer"
  >
    <!-- 加载状态 -->
    <div 
      v-if="isLoading" 
      class="image-skeleton"
      :class="`skeleton-${getSizeClass()} ${getSizeClass()}-placeholder`"
    >
      <div class="skeleton-content" role="img" :aria-label="`图片加载中 - ${alt}`">
        <div 
          class="skeleton-animation" 
          :class="{
            'high-performance': !isMobile && performancePref === 'high'
          }"
        ></div>
      </div>
    </div>

    <!-- 错误状态 -->
    <div 
      v-else-if="hasError" 
      class="image-error"
      :class="getSizeClass()"
      role="img" 
      :aria-label="alt ? `${alt} 图片加载失败` : '图片加载失败'"
    >
      <div class="error-wrapper">
        <el-icon class="error-icon" aria-hidden="true">
          <Picture />
        </el-icon>
        <span class="error-text" aria-hidden="true">{{ errorMessage }}</span>
        <button 
          v-if="retryEnabled"
          class="retry-btn btn-touch"
          @click="retryLoad"
          @keydown.enter="retryLoad"
          @keydown.space.prevent="retryLoad"
          :aria-label="`重新加载图片${alt ? '：' + alt : ''}`"
        >
          <el-icon><Refresh /></el-icon>
          重新加载
        </button>
      </div>
    </div>

    <!-- 图片内容 -->
    <picture 
      v-else 
      class="image-picture"
      :class="`picture-${getSizeClass()} ${imageClass}`"
    >
      <!-- WebP格式 - 移动端优先 -->
      <source 
        v-if="webpSrc && supportsWebP"
        :srcset="getResponsiveSrcSet(webpSrcSet, true)"
        :sizes="getResponsiveSizes()"
        type="image/webp"
      />

      <!-- AVIF格式 - 最新浏览器支持 -->
      <source 
        v-if="avifSrc && supportsAVIF"
        :srcset="getResponsiveSrcSet(avifSrcSet, true)"
        :sizes="getResponsiveSizes()"
        type="image/avif"
      />

      <!-- 降级格式 -->
      <img
        ref="imageRef"
        :src="getOptimizedSrc()"
        :srcset="getResponsiveSrcSet(fallbackSrcSet, false)"
        :sizes="getResponsiveSizes()"
        :alt="alt || '社区博客配图'"
        :loading="getLoadingStrategy()"
        :decoding="'async'"
        :fetchpriority="fetchPriority"
        :class="`img-${getSizeClass()} ${imageClass}`"
        @load="handleLoad"
        @error="handleError"
        @click="handleClick"
        @keydown.enter="handleClick"
        @keydown.space.prevent="handleClick"
        role="img"
        tabindex="0"
      />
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
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { Picture, Refresh } from '@element-plus/icons-vue'
import { useResponsive } from '@/composables/useResponsive'

const props = defineProps({
  // 图片源
  src: {
    type: String,
    required: true,
  },

  // WebP格式图片源
  webpSrc: {
    type: String,
    default: '',
  },

  // AVIF格式图片源
  avifSrc: {
    type: String,
    default: '',
  },

  // 多尺寸图片配置
  sizes: {
    type: String,
    default: '',
  },

  // 响应式图片源集
  srcSet: {
    type: String,
    default: '',
  },

  // WebP响应式图片源集
  webpSrcSet: {
    type: String,
    default: '',
  },

  // AVIF响应式图片源集
  avifSrcSet: {
    type: String,
    default: '',
  },

  // 图片描述
  alt: {
    type: String,
    default: '',
  },

  // 懒加载
  lazyLoad: {
    type: Boolean,
    default: true,
  },

  // 图片类名
  imageClass: {
    type: String,
    default: '',
  },

  // 是否显示图片信息
  showInfo: {
    type: Boolean,
    default: false,
  },

  // 图片信息
  imageInfo: {
    type: Object,
    default: null,
  },

  // 点击事件
  clickable: {
    type: Boolean,
    default: false,
  },

  // 重试功能
  retryEnabled: {
    type: Boolean,
    default: true,
  },

  // 加载优先级
  fetchPriority: {
    type: String,
    default: 'auto',
    validator: value => ['auto', 'high', 'low'].includes(value),
  },

  // 图片质量
  quality: {
    type: Number,
    default: 85,
    validator: value => value >= 1 && value <= 100,
  },

  // 占位符颜色
  placeholderColor: {
    type: String,
    default: '#f1f5f9',
  },

  // 错误信息
  errorMessage: {
    type: String,
    default: '图片加载失败',
  },
})

const emit = defineEmits(['load', 'error', 'click', 'retry'])

// 响应式数据
const imageRef = ref(null)
const imageContainer = ref(null)
const isLoading = ref(true)
const hasError = ref(false)
const retryCount = ref(0)
const maxRetries = 3

// 使用统一的响应式检测
const { isMobile, isTablet, isDesktop } = useResponsive()
const isTouch = ref('ontouchstart' in window)
const isSmallScreen = ref(window.innerWidth < 480)

// 模拟性能检测
const performancePref = ref('normal')
const connectionType = ref('4g')
const supportsWebP = ref(true)
const supportsAVIF = ref(false)

// 计算属性
const fallbackSrc = computed(() => {
  return props.src
})

const fallbackSrcSet = computed(() => {
  return props.srcSet
})

// 获取尺寸类别
const getSizeClass = () => {
  if (isSmallScreen.value) return 'xs'
  if (isMobile.value) return 'sm'
  if (isTablet.value) return 'md'
  return 'lg'
}

// 获取响应式尺寸配置
const getResponsiveSizes = () => {
  if (props.sizes) return props.sizes
  
  // 根据设备类型返回合适的 sizes
  if (isMobile.value) {
    return '(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw'
  } else if (isTablet.value) {
    return '(max-width: 1024px) 50vw, 33vw'
  } else {
    return '33vw'
  }
}

// 获取响应式 srcset
const getResponsiveSrcSet = (srcSet, isModernFormat = false) => {
  if (srcSet) return srcSet
  
  // 自动生成响应式 srcset
  const baseSrc = isModernFormat ? 
    (props.webpSrc || props.avifSrc || props.src) : 
    props.src
  
  const widths = isMobile.value ? [320, 480, 640] : 
                 isTablet.value ? [640, 768, 1024] : 
                 [1024, 1280, 1536, 1920]
  
  return widths.map(width => 
    `${baseSrc}?w=${width}&q=${props.quality}&f=${isModernFormat ? 'webp' : 'jpg'} ${width}w`
  ).join(', ')
}

// 获取优化后的图片源
const getOptimizedSrc = () => {
  // 移动端使用较小尺寸
  if (isMobile.value) {
    return `${props.src}?w=640&q=${props.quality}&f=jpg`
  } else if (isTablet.value) {
    return `${props.src}?w=1024&q=${props.quality}&f=jpg`
  }
  return props.src
}

// 获取加载策略
const getLoadingStrategy = () => {
  // 高性能模式下关键图片使用 eager
  if (performancePref.value === 'high' && props.fetchPriority === 'high') {
    return 'eager'
  }
  
  // 弱网环境下延迟加载
  if (connectionType.value === 'slow-2g' || connectionType.value === '2g') {
    return 'lazy'
  }
  
  return props.lazyLoad ? 'lazy' : 'eager'
}

// 重试加载
const retryLoad = () => {
  if (retryCount.value >= maxRetries) {
    console.warn('图片重试次数已达上限')
    return
  }
  
  retryCount.value++
  isLoading.value = true
  hasError.value = false
  emit('retry', retryCount.value)
  
  // 重新设置图片源
  if (imageRef.value) {
    imageRef.value.src = getOptimizedSrc() + `&retry=${retryCount.value}`
  }
}

// 格式化文件大小
const formatFileSize = bytes => {
  if (!bytes) return '0 B'

  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 处理图片加载
const handleLoad = (event) => {
  isLoading.value = false
  hasError.value = false
  retryCount.value = 0
  emit('load', event)
}

// 处理图片错误
const handleError = (event) => {
  isLoading.value = false
  hasError.value = true
  emit('error', event)
  
  // 自动重试
  if (props.retryEnabled && retryCount.value < maxRetries) {
    setTimeout(() => {
      if (hasError.value) {
        retryLoad()
      }
    }, 1000 * (retryCount.value + 1)) // 递增延迟
  }
}

// 处理点击事件
const handleClick = (event) => {
  if (props.clickable) {
    emit('click', event)
  }
}

// 监听 src 变化
watch(
  () => props.src,
  (newSrc, oldSrc) => {
    if (newSrc !== oldSrc) {
      isLoading.value = true
      hasError.value = false
      retryCount.value = 0
    }
  },
  { immediate: true }
)

// 组件挂载
onMounted(() => {
  // 检查图片是否已缓存
  if (imageRef.value?.complete) {
    handleLoad()
  }
  
  // 预加载关键图片
  if (props.fetchPriority === 'high' && !isMobile.value) {
    const preloadLink = document.createElement('link')
    preloadLink.rel = 'preload'
    preloadLink.as = 'image'
    preloadLink.href = getOptimizedSrc()
    document.head.appendChild(preloadLink)
  }
})

// 组件卸载
onUnmounted(() => {
  // 清理可能的定时器
  if (window.retryTimer) {
    clearTimeout(window.retryTimer)
  }
})
</script>

<style scoped>
.optimized-image {
  position: relative;
  display: inline-block;
  overflow: hidden;
  border-radius: 8px;
  contain: layout style paint;
}

/* 骨架屏样式 */
.image-skeleton {
  width: 100%;
  background: v-bind(placeholderColor);
  border-radius: 8px;
  position: relative;
  overflow: hidden;
  transition: background-color 0.3s ease;
}

/* 不同尺寸的骨架屏高度 */
.skeleton-xs { height: 120px; }
.skeleton-sm { height: 150px; }
.skeleton-md { height: 200px; }
.skeleton-lg { height: 250px; }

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
    rgba(255, 255, 255, 0.4),
    transparent
  );
  animation: skeleton-loading 1.5s ease-in-out infinite;
}

.skeleton-animation.high-performance {
  animation-duration: 0.8s;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.6),
    transparent
  );
}

@keyframes skeleton-loading {
  0% { left: -100%; }
  100% { left: 100%; }
}

/* 错误状态样式 */
.image-error {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  background: #f8fafc;
  border: 1px dashed #cbd5e1;
  border-radius: 8px;
  color: #64748b;
  text-align: center;
  transition: all 0.3s ease;
}

.image-error.xs { height: 120px; }
.image-error.sm { height: 150px; }
.image-error.md { height: 200px; }
.image-error.lg { height: 250px; }

.error-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 20px;
}

.error-icon {
  font-size: 48px;
  color: #94a3b8;
  transition: color 0.3s ease;
}

.image-error:hover .error-icon {
  color: #64748b;
}

.error-text {
  font-size: 14px;
  font-weight: 500;
}

.retry-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: #3b82f6;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.retry-btn:hover,
.retry-btn:focus {
  background: #2563eb;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(59, 130, 246, 0.3);
}

.retry-btn:active {
  transform: translateY(0);
}

/* 图片容器样式 */
.image-picture {
  display: block;
  width: 100%;
  height: 100%;
}

.image-picture img {
  width: 100%;
  height: auto;
  display: block;
  border-radius: 8px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  object-fit: cover;
  object-position: center;
}

/* 不同尺寸的图片样式 */
.img-xs { border-radius: 6px; }
.img-sm { border-radius: 8px; }
.img-md { border-radius: 10px; }
.img-lg { border-radius: 12px; }

.clickable .image-picture img {
  cursor: pointer;
  transition: all 0.3s ease;
}

.clickable .image-picture img:hover,
.clickable .image-picture img:focus {
  transform: scale(1.02);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
}

.clickable .image-picture img:active {
  transform: scale(0.98);
}

/* 图片信息覆盖层 */
.image-info {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: linear-gradient(
    180deg,
    transparent 0%,
    rgba(0, 0, 0, 0.3) 30%,
    rgba(0, 0, 0, 0.7) 100%
  );
  color: white;
  padding: 20px 16px 16px;
  font-size: 12px;
  backdrop-filter: blur(4px);
  border-radius: 0 0 8px 8px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.info-item:last-child {
  margin-bottom: 0;
}

.info-label {
  opacity: 0.85;
  font-weight: 400;
}

.info-value {
  font-weight: 600;
  letter-spacing: 0.3px;
}

/* 移动端优化 */
.mobile-optimization {
  touch-action: manipulation;
}

.mobile-optimization .image-picture img {
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

/* 高性能模式 */
@media (prefers-reduced-motion: reduce) {
  .skeleton-animation,
  .image-picture img,
  .retry-btn {
    animation: none;
    transition: none;
  }
  
  .clickable .image-picture img:hover,
  .clickable .image-picture img:focus {
    transform: none;
    box-shadow: none;
  }
}

/* 响应式设计 */
@media (max-width: 639px) {
  /* 超小屏幕 */
  .skeleton-xs,
  .image-error.xs {
    height: 100px;
  }
  
  .error-icon {
    font-size: 32px;
  }
  
  .error-text {
    font-size: 12px;
  }
  
  .retry-btn {
    padding: 6px 12px;
    font-size: 12px;
  }
  
  .image-info {
    padding: 16px 12px 12px;
    font-size: 11px;
  }
}

@media (min-width: 640px) and (max-width: 767px) {
  /* 移动端 */
  .skeleton-sm,
  .image-error.sm {
    height: 150px;
  }
  
  .error-icon {
    font-size: 40px;
  }
}

@media (min-width: 769px) and (max-width: 1024px) {
  /* 平板端 */
  .skeleton-md,
  .image-error.md {
    height: 200px;
  }
}

@media (min-width: 1025px) {
  /* 桌面端 */
  .skeleton-lg,
  .image-error.lg {
    height: 250px;
  }
  
  .clickable .image-picture img:hover {
    transform: scale(1.03);
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.2);
  }
}

/* 深色模式适配 */
@media (prefers-color-scheme: dark) {
  .image-skeleton {
    background: #1e293b;
  }
  
  .image-error {
    background: #0f172a;
    border-color: #334155;
    color: #94a3b8;
  }
  
  .error-icon {
    color: #64748b;
  }
  
  .image-error:hover .error-icon {
    color: #94a3b8;
  }
  
  .skeleton-animation {
    background: linear-gradient(
      90deg,
      transparent,
      rgba(255, 255, 255, 0.1),
      transparent
    );
  }
}

/* 打印样式 */
@media print {
  .image-skeleton,
  .image-error {
    display: none;
  }
  
  .image-picture img {
    border: 1px solid #000;
    page-break-inside: avoid;
  }
}
</style>
