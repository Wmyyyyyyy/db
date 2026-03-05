<template>
  <svg
    :width="computedSize"
    :height="computedSize"
    :viewBox="viewBox"
    :fill="fill ? 'currentColor' : 'none'"
    :stroke="!fill ? 'currentColor' : 'none'"
    :stroke-width="strokeWidth"
    stroke-linecap="round"
    stroke-linejoin="round"
    :class="computedClass"
    :aria-hidden="ariaHidden"
    :aria-label="ariaLabel"
    :role="ariaLabel ? 'img' : undefined"
    focusable="false"
  >
    <!-- 默认插槽用于自定义路径 -->
    <slot>
      <!-- 内置图标 -->
      <template v-if="name === 'heart'">
        <path
          d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
        />
      </template>
      <template v-else-if="name === 'heart-filled'">
        <path
          d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
          fill="currentColor"
        />
      </template>
      <template v-else-if="name === 'bookmark'">
        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
      </template>
      <template v-else-if="name === 'bookmark-filled'">
        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" fill="currentColor" />
      </template>
      <template v-else-if="name === 'user-plus'">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <line x1="19"
y1="8"
x2="19"
y2="14" />
        <line x1="22"
y1="11"
x2="16"
y2="11" />
      </template>
      <template v-else-if="name === 'user-check'">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <polyline points="16 11 18 13 22 9" />
      </template>
      <template v-else-if="name === 'users'">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </template>
      <template v-else-if="name === 'star'">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </template>
      <template v-else-if="name === 'star-filled'">
        <polygon
          points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
          fill="currentColor"
        />
      </template>
      <template v-else-if="name === 'message-circle'">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      </template>
      <template v-else-if="name === 'share-2'">
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <line x1="8.59"
y1="13.51"
x2="15.42"
y2="17.49" />
        <line x1="15.41"
y1="6.51"
x2="8.59"
y2="10.49" />
      </template>
      <template v-else-if="name === 'eye'">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </template>
      <template v-else-if="name === 'trash-2'">
        <path d="M3 6h18" />
        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
        <line x1="10"
y1="11"
x2="10"
y2="17" />
        <line x1="14"
y1="11"
x2="14"
y2="17" />
      </template>
      <template v-else-if="name === 'flag'">
        <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
        <line x1="4"
y1="22"
x2="4"
y2="15" />
      </template>
      <!-- 添加更多图标... -->
    </slot>
  </svg>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  // 图标名称
  name: {
    type: String,
    default: '',
  },

  // 尺寸
  size: {
    type: [Number, String],
    default: 24,
  },

  // 视图框
  viewBox: {
    type: String,
    default: '0 0 24 24',
  },

  // 是否填充
  fill: {
    type: Boolean,
    default: false,
  },

  // 描边宽度
  strokeWidth: {
    type: [Number, String],
    default: 2,
  },

  // 自定义类名
  className: {
    type: String,
    default: '',
  },

  // 可访问性
  ariaHidden: {
    type: Boolean,
    default: true,
  },
  ariaLabel: {
    type: String,
    default: '',
  },

  // 动画
  animated: {
    type: Boolean,
    default: false,
  },
  animationType: {
    type: String,
    default: 'pulse', // 'pulse', 'spin', 'bounce', 'ping'
    validator: value => ['pulse', 'spin', 'bounce', 'ping', ''].includes(value),
  },
})

// 计算属性
const computedSize = computed(() => {
  if (typeof props.size === 'number') return props.size
  return props.size || 24
})

const computedClass = computed(() => {
  const classes = [props.className]

  if (props.animated) {
    switch (props.animationType) {
    case 'pulse':
      classes.push('animate-pulse')
      break
    case 'spin':
      classes.push('animate-spin')
      break
    case 'bounce':
      classes.push('animate-bounce')
      break
    case 'ping':
      classes.push('animate-ping')
      break
    }
  }

  // 减少运动偏好支持
  classes.push('motion-reduce:animate-none')

  return classes.filter(Boolean).join(' ')
})

// 图标映射配置
const iconConfig = computed(() => {
  const configs = {
    // 点赞系统
    heart: {
      color: '#ff4757',
      title: '心形',
    },
    'heart-filled': {
      color: '#ff4757',
      title: '实心心形',
    },

    // 收藏系统
    bookmark: {
      color: '#f59e0b',
      title: '书签',
    },
    'bookmark-filled': {
      color: '#f59e0b',
      title: '实心书签',
    },

    // 关注系统
    'user-plus': {
      color: '#10b981',
      title: '添加用户',
    },
    'user-check': {
      color: '#10b981',
      title: '用户已确认',
    },
    users: {
      color: '#8b5cf6',
      title: '用户组',
    },

    // 通用
    star: {
      color: '#fbbf24',
      title: '星星',
    },
    'star-filled': {
      color: '#fbbf24',
      title: '实心星星',
    },
    'message-circle': {
      color: '#3b82f6',
      title: '消息',
    },
    'share-2': {
      color: '#8b5cf6',
      title: '分享',
    },
    eye: {
      color: '#6b7280',
      title: '眼睛',
    },
    'trash-2': {
      color: '#ef4444',
      title: '删除',
    },
    flag: {
      color: '#ef4444',
      title: '旗帜',
    },
  }

  return configs[props.name] || {}
})
</script>

<style scoped>
/* 基础样式 */
svg {
  display: inline-block;
  vertical-align: middle;
  flex-shrink: 0;
}

/* 动画 */
@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

@keyframes bounce {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-4px);
  }
}

@keyframes ping {
  75%, 100% {
    transform: scale(2);
    opacity: 0;
  }
}

.animate-spin {
  animation: spin 1s linear infinite;
}

.animate-pulse {
  animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

.animate-bounce {
  animation: bounce 0.5s ease-in-out infinite;
}

.animate-ping {
  animation: ping 1s cubic-bezier(0, 0, 0.2, 1) infinite;
}

/* 减少运动偏好支持 */
@media (prefers-reduced-motion: reduce) {
  .animate-spin,
  .animate-pulse,
  .animate-bounce,
  .animate-ping {
    animation: none !important;
  }
}
</style>