<template>
  <button
    :class="[
      'collect-button flex items-center gap-2 p-2 rounded-lg transition-all duration-300',
      {
        'collect-button--active': isActive,
        'collect-button--loading': loading,
        'collect-button--animated': withAnimation && !loading,
        'collect-button--disabled': disabled,
      },
      customClass,
    ]"
    :disabled="disabled || loading"
    :aria-label="ariaLabel || defaultAriaLabel"
    :aria-pressed="isActive"
    :aria-busy="loading"
    role="button"
    :tabindex="disabled ? -1 : tabindex"
    @click="handleClick"
    @keydown.enter="handleClick"
    @keydown.space.prevent="handleClick"
  >
    <!-- 图标 -->
    <div class="collect-button__icon relative">
      <slot name="icon">
        <LocalIcon
          v-if="useLocalIcon"
          :name="isActive ? 'bookmark-filled' : 'bookmark'"
          :size="iconSize"
          :class="iconClass"
        />
        <Bookmark v-else-if="isActive" :size="iconSize" :class="iconClass" />
        <Bookmark v-else
:size="iconSize"
:fill="isActive ? 'currentColor' : 'none'"
:class="iconClass" />
      </slot>

      <!-- 收集动画效果 -->
      <div
        v-if="isActive && showCollectEffect"
        class="collect-button__effect absolute inset-0 -z-10 rounded-full opacity-0"
        :class="effectClass"
      ></div>
    </div>

    <!-- 文本标签 -->
    <span v-if="showLabel" class="collect-button__label text-sm font-medium transition-all duration-200">
      {{ labelText }}
    </span>

    <!-- 计数器 -->
    <span
      v-if="showCount"
      class="collect-button__counter min-w-[1.5rem] text-center text-sm font-medium transition-all duration-200"
      :class="counterClass"
    >
      {{ formattedCount }}
    </span>

    <!-- 加载指示器 -->
    <div v-if="loading" class="collect-button__loader ml-1">
      <div class="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></div>
    </div>
  </button>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { Bookmark } from 'lucide-vue-next'
import LocalIcon from '@/components/common/LocalIcon.vue'
import { useInteractionStore } from '@/stores/interaction'
import { useEnhancedInteraction } from '@/composables/useEnhancedInteraction'

const props = defineProps({
  // 内容类型和ID
  contentType: {
    type: String,
    required: true,
    validator: value => ['blog', 'dynamic', 'column'].includes(value),
  },
  contentId: {
    type: [Number, String],
    required: true,
  },

  // 状态控制
  isActive: {
    type: Boolean,
    default: null,
  },
  count: {
    type: Number,
    default: null,
  },

  // 显示控制
  showLabel: {
    type: Boolean,
    default: false,
  },
  showCount: {
    type: Boolean,
    default: true,
  },
  showCollectEffect: {
    type: Boolean,
    default: true,
  },
  withAnimation: {
    type: Boolean,
    default: true,
  },
  useLocalIcon: {
    type: Boolean,
    default: false,
  },

  // 文本
  label: {
    type: String,
    default: '',
  },
  activeLabel: {
    type: String,
    default: '已收藏',
  },
  inactiveLabel: {
    type: String,
    default: '收藏',
  },

  // 样式
  iconSize: {
    type: Number,
    default: 20,
  },
  iconClass: {
    type: String,
    default: '',
  },
  counterClass: {
    type: String,
    default: '',
  },
  effectClass: {
    type: String,
    default: 'bg-yellow-100 dark:bg-yellow-900',
  },
  customClass: {
    type: String,
    default: '',
  },

  // 变体
  variant: {
    type: String,
    default: 'default', // 'default', 'minimal', 'highlight'
    validator: value => ['default', 'minimal', 'highlight'].includes(value),
  },

  // 状态
  disabled: {
    type: Boolean,
    default: false,
  },
  loading: {
    type: Boolean,
    default: false,
  },

  // 可访问性
  ariaLabel: {
    type: String,
    default: '',
  },
  tabindex: {
    type: Number,
    default: 0,
  },
})

const emit = defineEmits(['click', 'update:isActive', 'update:count', 'success', 'error'])

const store = useInteractionStore()
const { collect, getCollectState } = useEnhancedInteraction()

// 本地状态
const localIsActive = ref(false)
const localCount = ref(0)
const isProcessing = ref(false)

// 计算属性
const key = computed(() => `${props.contentType}-${props.contentId}`)

// 从store获取状态
const storeState = computed(() => {
  return getCollectState(props.contentType, props.contentId)
})

// 最终状态
const finalIsActive = computed(() => {
  if (props.isActive !== null) return props.isActive
  if (storeState.value) return storeState.value.isCollected
  return localIsActive.value
})

const finalCount = computed(() => {
  if (props.count !== null) return props.count
  if (storeState.value) return storeState.value.count
  return localCount.value
})

const formattedCount = computed(() => {
  const count = finalCount.value
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`
  return count.toString()
})

const defaultAriaLabel = computed(() => {
  const action = finalIsActive.value ? '取消收藏' : '收藏'
  const countText = props.showCount && finalCount.value > 0 ? `，${finalCount.value}人已收藏` : ''
  return `${action}此内容${countText}`
})

const labelText = computed(() => {
  if (props.label) return props.label
  return finalIsActive.value ? props.activeLabel : props.inactiveLabel
})

// 监听props变化
watch(() => props.isActive, (newVal) => {
  if (newVal !== null) {
    localIsActive.value = newVal
  }
}, { immediate: true })

watch(() => props.count, (newVal) => {
  if (newVal !== null) {
    localCount.value = newVal
  }
}, { immediate: true })

// 处理点击
const handleClick = async () => {
  if (props.disabled || isProcessing.value) return

  emit('click')

  // 如果props提供了状态，更新props
  if (props.isActive !== null) {
    emit('update:isActive', !finalIsActive.value)
    if (props.count !== null) {
      emit('update:count', finalIsActive.value ? finalCount.value - 1 : finalCount.value + 1)
    }
    return
  }

  // 否则使用store
  isProcessing.value = true

  try {
    // 乐观更新
    const previousIsActive = finalIsActive.value
    const previousCount = finalCount.value

    localIsActive.value = !previousIsActive
    localCount.value = previousIsActive ? previousCount - 1 : previousCount + 1

    // 调用store
    const result = await collect(props.contentType, props.contentId)

    if (result.success) {
      emit('success', {
        contentType: props.contentType,
        contentId: props.contentId,
        isActive: localIsActive.value,
        count: localCount.value,
      })

      // 触发收集效果动画
      if (localIsActive.value && props.withAnimation && props.showCollectEffect) {
        const effectEl = document.querySelector('.collect-button__effect')
        if (effectEl) {
          effectEl.classList.remove('animate-collect-effect')
          void effectEl.offsetWidth // 触发重绘
          effectEl.classList.add('animate-collect-effect')
        }
      }
    } else {
      // 失败时回滚
      localIsActive.value = previousIsActive
      localCount.value = previousCount
      emit('error', result.error)
    }
  } catch (error) {
    console.error('收藏操作失败:', error)
    emit('error', error)
  } finally {
    isProcessing.value = false
  }
}

// 暴露方法
defineExpose({
  toggle: handleClick,
  getState: () => ({
    isActive: finalIsActive.value,
    count: finalCount.value,
  }),
})
</script>

<style scoped>
.collect-button {
  position: relative;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.collect-button:focus {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}

.collect-button:focus:not(:focus-visible) {
  outline: none;
}

.collect-button--disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.collect-button--loading {
  cursor: wait;
}

.collect-button--active {
  color: var(--collect-color, #f59e0b);
}

.collect-button--active .collect-button__icon {
  animation: bookmarkPop 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55);
}

.collect-button--animated:not(.collect-button--active):hover .collect-button__icon {
  transform: scale(1.1);
}

.collect-button:hover:not(.collect-button--disabled):not(.collect-button--loading) {
  background-color: var(--hover-bg, rgba(0, 0, 0, 0.05));
}

.collect-button:active:not(.collect-button--disabled):not(.collect-button--loading) {
  transform: scale(0.95);
}

/* Highlight 变体 */
.collect-button[class*="variant-highlight"]:not(.collect-button--active) {
  background-color: rgba(245, 158, 11, 0.1);
  color: #f59e0b;
}

.collect-button[class*="variant-highlight"]:not(.collect-button--active):hover {
  background-color: rgba(245, 158, 11, 0.2);
}

/* 动画 */
@keyframes bookmarkPop {
  0% {
    transform: scale(1) rotate(0deg);
  }
  25% {
    transform: scale(1.2) rotate(-10deg);
  }
  50% {
    transform: scale(1.1) rotate(10deg);
  }
  75% {
    transform: scale(1.15) rotate(-5deg);
  }
  100% {
    transform: scale(1) rotate(0deg);
  }
}

@keyframes collectEffect {
  0% {
    transform: scale(0);
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
  100% {
    transform: scale(2);
    opacity: 0;
  }
}

.animate-collect-effect {
  animation: collectEffect 0.6s ease-out forwards;
}

/* 减少运动偏好支持 */
@media (prefers-reduced-motion: reduce) {
  .collect-button,
  .collect-button__icon,
  .collect-button__label,
  .collect-button__counter {
    transition: none !important;
    animation: none !important;
  }

  .collect-button--animated .collect-button__icon {
    animation: none !important;
  }

  .animate-collect-effect {
    animation: none !important;
  }
}
</style>