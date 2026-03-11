<template>
  <div
    class="optimized-image"
    :class="{
      loading: isLoading,
      error: hasError,
      'mobile-optimization': isMobile,
    }"
    ref="imageContainer"
  >
    <!-- 加载状态骨架屏 -->
    <div
      v-if="isLoading && !hasError"
      class="image-skeleton"
      :class="`skeleton-${getSizeClass()} ${getSizeClass()}-placeholder`"
    >
      <div class="skeleton-content" role="img" :aria-label="`图片加载中 - ${alt}`">
        <div
          class="skeleton-animation"
          :class="{
            'high-performance': !isMobile && performancePref === 'high',
          }"
        ></div>
      </div>
    </div>

    <!-- 错误状态 -->
    <div
      v-if="hasError"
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

    <!-- 图片内容 - 始终渲染以便触发加载事件 -->
    <picture
      v-show="!hasError"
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
  import { useResponsive } from '@/composables/useResponsive'
  import { Picture, Refresh } from '@element-plus/icons-vue'
  import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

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
  const { isMobile, isTablet } = useResponsive()
  const isSmallScreen = ref(window.innerWidth < 480)

  // 模拟性能检测
  const performancePref = ref('normal')
  const connectionType = ref('4g')
  const supportsWebP = ref(true)
  const supportsAVIF = ref(false)

  // 计算属性
  // `fallbackSrc` 与 `fallbackSrcSet` 在当前实现中未被使用，移除以消除 lint 警告。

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
  const getResponsiveSrcSet = srcSet => {
    if (srcSet) return srcSet
    return ''
  }

  // 获取优化后的图片源
  const getOptimizedSrc = () => {
    // 清理 URL，去除周围的空格、反引号等多余字符
    return String(props.src)
      .trim()
      .replace(/^[`'"\s]+|[`'"\s]+$/g, '')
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
      imageRef.value.src = props.src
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
  const handleLoad = event => {
    isLoading.value = false
    hasError.value = false
    retryCount.value = 0
    emit('load', event)
  }

  // 处理图片错误
  const handleError = event => {
    isLoading.value = false
    hasError.value = true
    emit('error', event)

    // 自动重试
    if (props.retryEnabled && retryCount.value < maxRetries) {
      setTimeout(
        () => {
          if (hasError.value) {
            retryLoad()
          }
        },
        1000 * (retryCount.value + 1)
      ) // 递增延迟
    }
  }

  // 处理点击事件
  const handleClick = event => {
    if (props.clickable) {
      emit('click', event)
    }
  }

  // 监听 src 变化
  watch(
    () => props.src,
    (newValue, oldValue) => {
      isLoading.value = true
      hasError.value = false
      retryCount.value = 0
      // 延迟检查图片是否已缓存
      nextTick(() => {
        if (imageRef.value?.complete) {
          handleLoad()
        }
      })
    },
    { immediate: true }
  )

  // 组件挂载
  onMounted(() => {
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

<style scoped src="./OptimizedImage.css"></style>
