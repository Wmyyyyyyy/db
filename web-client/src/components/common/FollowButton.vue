<template>
  <button
    :class="[
      'follow-button flex items-center gap-2 px-4 py-2 rounded-full transition-all duration-300 border',
      {
        'follow-button--active': isActive,
        'follow-button--loading': loading,
        'follow-button--disabled': disabled,
        'follow-button--mutual': isMutual,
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
    <div class="follow-button__icon">
      <slot name="icon">
        <LocalIcon
          v-if="useLocalIcon"
          :name="getIconName"
          :size="iconSize"
          :class="iconClass"
        />
        <component
          v-else
          :is="getLucideIcon"
          :size="iconSize"
          :class="iconClass"
        />
      </slot>
    </div>

    <!-- 文本 -->
    <span v-if="showLabel" class="follow-button__label text-sm font-medium whitespace-nowrap">
      {{ labelText }}
    </span>

    <!-- 互相关注徽章 -->
    <span
      v-if="isMutual && showMutualBadge"
      class="follow-button__mutual-badge ml-1 px-2 py-0.5 text-xs rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
    >
      互关
    </span>

    <!-- 加载指示器 -->
    <div v-if="loading" class="follow-button__loader ml-1">
      <div class="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></div>
    </div>
  </button>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { UserPlus, UserCheck, Users } from 'lucide-vue-next'
import LocalIcon from '@/components/common/LocalIcon.vue'
import { useInteractionStore } from '@/stores/interaction'
import { useEnhancedInteraction } from '@/composables/useEnhancedInteraction'

const props = defineProps({
  // 用户ID
  userId: {
    type: [Number, String],
    required: true,
  },

  // 状态控制
  isActive: {
    type: Boolean,
    default: null,
  },
  isMutual: {
    type: Boolean,
    default: false,
  },

  // 显示控制
  showLabel: {
    type: Boolean,
    default: true,
  },
  showMutualBadge: {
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
    default: '已关注',
  },
  inactiveLabel: {
    type: String,
    default: '关注',
  },
  mutualLabel: {
    type: String,
    default: '互相关注',
  },

  // 样式
  iconSize: {
    type: Number,
    default: 18,
  },
  iconClass: {
    type: String,
    default: '',
  },
  customClass: {
    type: String,
    default: '',
  },

  // 变体
  variant: {
    type: String,
    default: 'default', // 'default', 'minimal', 'outline', 'solid'
    validator: value => ['default', 'minimal', 'outline', 'solid'].includes(value),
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

const emit = defineEmits(['click', 'update:isActive', 'update:isMutual', 'success', 'error'])

const store = useInteractionStore()
const { follow, getFollowState } = useEnhancedInteraction()

// 本地状态
const localIsActive = ref(false)
const localIsMutual = ref(false)
const isProcessing = ref(false)

// 从store获取状态
const storeState = computed(() => {
  return getFollowState(props.userId)
})

// 最终状态
const finalIsActive = computed(() => {
  if (props.isActive !== null) return props.isActive
  if (storeState.value) return storeState.value.isFollowing
  return localIsActive.value
})

const finalIsMutual = computed(() => {
  if (props.isMutual !== undefined) return props.isMutual
  return localIsMutual.value
})

// 图标和文本
const getIconName = computed(() => {
  if (finalIsMutual.value) return 'users'
  return finalIsActive.value ? 'user-check' : 'user-plus'
})

const getLucideIcon = computed(() => {
  if (finalIsMutual.value) return Users
  return finalIsActive.value ? UserCheck : UserPlus
})

const labelText = computed(() => {
  if (props.label) return props.label
  if (finalIsMutual.value) return props.mutualLabel
  return finalIsActive.value ? props.activeLabel : props.inactiveLabel
})

const defaultAriaLabel = computed(() => {
  const action = finalIsActive.value ? '取消关注' : '关注'
  const mutualText = finalIsMutual.value ? '，互相关注' : ''
  return `${action}此用户${mutualText}`
})

// 监听props变化
watch(() => props.isActive, (newVal) => {
  if (newVal !== null) {
    localIsActive.value = newVal
  }
}, { immediate: true })

watch(() => props.isMutual, (newVal) => {
  if (newVal !== undefined) {
    localIsMutual.value = newVal
  }
}, { immediate: true })

// 处理点击
const handleClick = async () => {
  if (props.disabled || isProcessing.value) return

  emit('click')

  // 如果props提供了状态，更新props
  if (props.isActive !== null) {
    emit('update:isActive', !finalIsActive.value)
    if (props.isMutual !== undefined) {
      emit('update:isMutual', false) // 取消关注时重置互相关注状态
    }
    return
  }

  // 否则使用store
  isProcessing.value = true

  try {
    // 乐观更新
    const previousIsActive = finalIsActive.value
    const previousIsMutual = finalIsMutual.value

    localIsActive.value = !previousIsActive
    if (!localIsActive.value) {
      localIsMutual.value = false // 取消关注时重置互相关注
    }

    // 调用store
    const result = await follow(props.userId)

    if (result.success) {
      emit('success', {
        userId: props.userId,
        isActive: localIsActive.value,
        isMutual: localIsMutual.value,
      })
    } else {
      // 失败时回滚
      localIsActive.value = previousIsActive
      localIsMutual.value = previousIsMutual
      emit('error', result.error)
    }
  } catch (error) {
    console.error('关注操作失败:', error)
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
    isMutual: finalIsMutual.value,
  }),
  setMutual: (mutual) => {
    localIsMutual.value = mutual
    if (props.isMutual !== undefined) {
      emit('update:isMutual', mutual)
    }
  },
})
</script>

<style scoped>
.follow-button {
  position: relative;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  border-color: var(--border-color, #e5e7eb);
  background-color: var(--bg-color, transparent);
  color: var(--text-color, #374151);
}

.follow-button:focus {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}

.follow-button:focus:not(:focus-visible) {
  outline: none;
}

.follow-button--disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.follow-button--loading {
  cursor: wait;
}

/* 默认变体 */
.follow-button:not(.follow-button--active) {
  --bg-color: transparent;
  --text-color: #374151;
  --border-color: #e5e7eb;
}

.follow-button:not(.follow-button--active):hover {
  --bg-color: rgba(0, 0, 0, 0.05);
  --border-color: #d1d5db;
}

.follow-button--active {
  --bg-color: var(--follow-color, #10b981);
  --text-color: white;
  --border-color: var(--follow-color, #10b981);
}

.follow-button--active:hover {
  --bg-color: var(--follow-hover-color, #059669);
  --border-color: var(--follow-hover-color, #059669);
}

.follow-button--mutual {
  --follow-color: #059669;
  --follow-hover-color: #047857;
}

/* Minimal 变体 */
.follow-button[class*="variant-minimal"] {
  border: none;
  padding: 0.5rem;
}

.follow-button[class*="variant-minimal"]:not(.follow-button--active) {
  --bg-color: transparent;
  --text-color: #6b7280;
}

.follow-button[class*="variant-minimal"]:not(.follow-button--active):hover {
  --bg-color: rgba(0, 0, 0, 0.05);
}

/* Outline 变体 */
.follow-button[class*="variant-outline"]:not(.follow-button--active) {
  --bg-color: transparent;
  --text-color: var(--follow-color, #10b981);
  --border-color: var(--follow-color, #10b981);
}

.follow-button[class*="variant-outline"]:not(.follow-button--active):hover {
  --bg-color: rgba(16, 185, 129, 0.1);
}

/* Solid 变体 */
.follow-button[class*="variant-solid"]:not(.follow-button--active) {
  --bg-color: var(--follow-color, #10b981);
  --text-color: white;
  --border-color: var(--follow-color, #10b981);
}

.follow-button[class*="variant-solid"]:not(.follow-button--active):hover {
  --bg-color: var(--follow-hover-color, #059669);
  --border-color: var(--follow-hover-color, #059669);
}

.follow-button:active:not(.follow-button--disabled):not(.follow-button--loading) {
  transform: scale(0.95);
}

.follow-button__mutual-badge {
  font-size: 0.625rem;
  line-height: 1;
}

/* 减少运动偏好支持 */
@media (prefers-reduced-motion: reduce) {
  .follow-button {
    transition: none !important;
  }
}
</style>