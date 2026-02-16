<template>
  <button
    :class="[
      'interaction-button flex items-center gap-1 transition-all duration-300',
      isActive ? activeClass : inactiveClass,
      { animating: isAnimating },
      customClass,
    ]"
    :disabled="disabled || loading"
    :aria-label="ariaLabel || defaultAriaLabel"
    :aria-pressed="ariaPressed"
    :aria-busy="loading"
    :role="role"
    :tabindex="disabled ? -1 : tabindex"
    @click="handleClick"
    @keydown.enter="handleClick"
    @keydown.space.prevent="handleClick"
  >
    <el-icon :size="iconSize" aria-hidden="true">
      <component :is="currentIcon" />
    </el-icon>
    <span v-if="showCount || showText" class="transition-all duration-200">
      {{ displayText }}
    </span>
  </button>
</template>

<script setup>
import { computed } from 'vue'
import {
  Promotion,
  Collection,
  CollectionTag,
  Delete,
  Warning,
  Share,
  ChatDotRound,
  View,
} from '@element-plus/icons-vue'

const props = defineProps({
  // 按钮类型
  type: {
    type: String,
    required: true,
    validator: value =>
      ['like', 'collect', 'comment', 'share', 'view', 'delete', 'report'].includes(value),
  },
  // 是否激活状态
  isActive: {
    type: Boolean,
    default: false,
  },
  // 数量
  count: {
    type: Number,
    default: 0,
  },
  // 是否显示数量
  showCount: {
    type: Boolean,
    default: true,
  },
  // 自定义文本
  text: {
    type: String,
    default: '',
  },
  // 是否显示文本
  showText: {
    type: Boolean,
    default: false,
  },
  // 图标大小
  iconSize: {
    type: Number,
    default: 18,
  },
  // 是否禁用
  disabled: {
    type: Boolean,
    default: false,
  },
  // 是否加载中
  loading: {
    type: Boolean,
    default: false,
  },
  // 是否正在动画
  isAnimating: {
    type: Boolean,
    default: false,
  },
  // 自定义类名
  customClass: {
    type: String,
    default: '',
  },
  // 可访问性：aria-label
  ariaLabel: {
    type: String,
    default: '',
  },
  // 可访问性：aria-pressed
  ariaPressed: {
    type: Boolean,
    default: undefined,
  },
  // 可访问性：role
  role: {
    type: String,
    default: 'button',
  },
  // 可访问性：tabindex
  tabindex: {
    type: Number,
    default: 0,
  },
})

const emit = defineEmits(['click'])

// 图标映射
const iconMap = {
  like: Promotion,
  collect: Collection,
  comment: ChatDotRound,
  share: Share,
  view: View,
  delete: Delete,
  report: Warning,
}

// 激活状态图标映射
const activeIconMap = {
  collect: CollectionTag,
}

// 当前图标
const currentIcon = computed(() => {
  if (props.isActive && activeIconMap[props.type]) {
    return activeIconMap[props.type]
  }
  return iconMap[props.type]
})

// 默认文本映射
const textMap = {
  like: '点赞',
  collect: '收藏',
  comment: '评论',
  share: '分享',
  view: '浏览',
  delete: '删除',
  report: '举报',
}

// 显示文本
const displayText = computed(() => {
  if (props.text) {
    return props.text
  }
  if (props.showText) {
    return textMap[props.type]
  }
  if (props.showCount) {
    return props.count || 0
  }
  return ''
})

// 默认 aria-label
const defaultAriaLabel = computed(() => {
  const actionText = textMap[props.type] || '操作'
  const stateText = props.isActive ? '已' : ''
  const countText = props.showCount && props.count ? `，${props.count}人` : ''
  return `${stateText}${actionText}${countText}`
})

// 激活状态样式
const activeClass = computed(() => {
  const classMap = {
    like: 'text-primary font-bold',
    collect: 'text-primary font-bold',
    comment: 'text-primary',
    share: 'text-primary',
    view: 'text-muted-foreground',
    delete: 'text-destructive',
    report: 'text-destructive',
  }
  return classMap[props.type] || 'text-primary'
})

// 非激活状态样式
const inactiveClass = computed(() => {
  const classMap = {
    like: 'text-muted-foreground hover:text-primary',
    collect: 'text-muted-foreground hover:text-primary',
    comment: 'text-muted-foreground hover:text-primary',
    share: 'text-muted-foreground hover:text-primary',
    view: 'text-muted-foreground',
    delete: 'text-muted-foreground hover:text-destructive',
    report: 'text-muted-foreground hover:text-destructive',
  }
  return classMap[props.type] || 'text-muted-foreground hover:text-primary'
})

// 处理点击
const handleClick = () => {
  if (!props.disabled && !props.loading) {
    emit('click')
  }
}
</script>

<style scoped>
  .interaction-button {
    position: relative;
    cursor: pointer;
  }

  .interaction-button:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  .interaction-button.animating {
    animation: interactionScale 0.3s ease-in-out;
  }

  @keyframes interactionScale {
    0% {
      transform: scale(1);
    }
    50% {
      transform: scale(1.2);
    }
    100% {
      transform: scale(1);
    }
  }

  .interaction-button:hover:not(:disabled) {
    transform: translateY(-1px);
  }

  .interaction-button:active:not(:disabled) {
    transform: translateY(0) scale(0.95);
  }
</style>
