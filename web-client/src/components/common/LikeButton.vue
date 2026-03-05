<template>
  <button
    :class="[
      'like-button flex items-center gap-2 p-2 rounded-lg transition-all duration-300',
      {
        'like-button--active': isActive,
        'like-button--loading': loading,
        'like-button--animated': withAnimation && !loading,
        'like-button--disabled': disabled,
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
    <!-- 图标容器，用于粒子动画 -->
    <div class="like-button__icon-container relative">
      <!-- 主图标 -->
      <div class="like-button__icon relative z-10">
        <slot name="icon">
          <LocalIcon
            v-if="useLocalIcon"
            :name="isActive ? 'heart-filled' : 'heart'"
            :size="iconSize"
            :class="iconClass"
          />
          <Heart v-else-if="isActive" :size="iconSize" :class="iconClass" />
          <Heart v-else
:size="iconSize"
:fill="isActive ? 'currentColor' : 'none'"
:class="iconClass" />
        </slot>
      </div>

      <!-- 粒子动画容器 -->
      <div v-if="isActive && showParticles" class="like-button__particles absolute inset-0 z-0"></div>
    </div>

    <!-- 文本标签 -->
    <span v-if="showLabel" class="like-button__label text-sm font-medium transition-all duration-200">
      {{ label }}
    </span>

    <!-- 计数器 -->
    <span
      v-if="showCount"
      class="like-button__counter min-w-[1.5rem] text-center text-sm font-medium transition-all duration-200"
      :class="counterClass"
    >
      {{ formattedCount }}
    </span>

    <!-- 加载指示器 -->
    <div v-if="loading" class="like-button__loader ml-1">
      <div class="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></div>
    </div>
  </button>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { Heart } from 'lucide-vue-next'
import LocalIcon from '@/components/common/LocalIcon.vue'
import { useInteractionStore } from '@/stores/interaction'
import { useEnhancedInteraction } from '@/composables/useEnhancedInteraction'

const props = defineProps({
  // 内容类型和ID
  contentType: {
    type: String,
    required: true,
    validator: value => ['blog', 'comment', 'dynamic', 'column'].includes(value),
  },
  contentId: {
    type: [Number, String],
    required: true,
  },

  // 状态控制
  isActive: {
    type: Boolean,
    default: null, // null表示自动从store获取
  },
  count: {
    type: Number,
    default: null, // null表示自动从store获取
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
  showParticles: {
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
    default: '已赞',
  },
  inactiveLabel: {
    type: String,
    default: '点赞',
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
  customClass: {
    type: String,
    default: '',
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
const { like, getLikeState } = useEnhancedInteraction()

// 本地状态
const localIsActive = ref(false)
const localCount = ref(0)
const isProcessing = ref(false)

// 计算属性
const key = computed(() => `${props.contentType}-${props.contentId}`)

// 从store获取状态
const storeState = computed(() => {
  return getLikeState(props.contentType, props.contentId)
})

// 最终状态（props优先，然后store）
const finalIsActive = computed(() => {
  if (props.isActive !== null) return props.isActive
  if (storeState.value) return storeState.value.isLiked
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
  const action = finalIsActive.value ? '取消赞' : '赞'
  const countText = props.showCount && finalCount.value > 0 ? `，${finalCount.value}人已赞` : ''
  return `${action}此内容${countText}`
})

const labelText = computed(() => {
  if (props.label) return props.label
  return finalIsActive.value ? props.activeLabel : props.inactiveLabel
})

// 监听props变化更新本地状态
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
    const result = await like(props.contentType, props.contentId)

    if (result.success) {
      emit('success', {
        contentType: props.contentType,
        contentId: props.contentId,
        isActive: localIsActive.value,
        count: localCount.value,
      })
    } else {
      // 失败时回滚
      localIsActive.value = previousIsActive
      localCount.value = previousCount
      emit('error', result.error)
    }
  } catch (error) {
    console.error('点赞操作失败:', error)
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
.like-button {
  position: relative;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.like-button:focus {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}

.like-button:focus:not(:focus-visible) {
  outline: none;
}

.like-button--disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.like-button--loading {
  cursor: wait;
}

.like-button--active {
  color: var(--like-color, #ff4757);
}

.like-button--active .like-button__icon {
  animation: heartBeat 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55);
}

.like-button--animated:not(.like-button--active):hover .like-button__icon {
  transform: scale(1.1);
}

.like-button__icon-container {
  display: flex;
  align-items: center;
  justify-content: center;
}

.like-button__particles {
  pointer-events: none;
}

.like-button:hover:not(.like-button--disabled):not(.like-button--loading) {
  background-color: var(--hover-bg, rgba(0, 0, 0, 0.05));
}

.like-button:active:not(.like-button--disabled):not(.like-button--loading) {
  transform: scale(0.95);
}

/* 动画 */
@keyframes heartBeat {
  0% {
    transform: scale(1);
  }
  25% {
    transform: scale(1.3);
  }
  50% {
    transform: scale(1.1);
  }
  75% {
    transform: scale(1.2);
  }
  100% {
    transform: scale(1);
  }
}

/* 粒子效果 */
.like-button__particles::before,
.like-button__particles::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 4px;
  height: 4px;
  background-color: var(--like-color, #ff4757);
  border-radius: 50%;
  opacity: 0;
}

.like-button--active .like-button__particles::before {
  animation: particle-1 0.6s ease-out forwards;
}

.like-button--active .like-button__particles::after {
  animation: particle-2 0.6s ease-out forwards;
}

@keyframes particle-1 {
  0% {
    transform: translate(-50%, -50%) scale(0);
    opacity: 1;
  }
  50% {
    opacity: 0.8;
  }
  100% {
    transform: translate(calc(-50% - 20px), calc(-50% - 15px)) scale(1);
    opacity: 0;
  }
}

@keyframes particle-2 {
  0% {
    transform: translate(-50%, -50%) scale(0);
    opacity: 1;
  }
  50% {
    opacity: 0.8;
  }
  100% {
    transform: translate(calc(-50% + 15px), calc(-50% + 20px)) scale(1);
    opacity: 0;
  }
}

/* 减少运动偏好支持 */
@media (prefers-reduced-motion: reduce) {
  .like-button,
  .like-button__icon,
  .like-button__label,
  .like-button__counter {
    transition: none !important;
    animation: none !important;
  }

  .like-button--animated .like-button__icon {
    animation: none !important;
  }
}
</style>