<template>
  <button
    :class="[
      'interaction-button flex items-center gap-1 transition-all duration-300',
      isActive ? activeClass : inactiveClass,
      {
        animating: isAnimating,
        'interaction-button--with-particles': showParticles && isActive,
      },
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
    <!-- 图标容器，用于粒子动画 -->
    <div class="interaction-button__icon-container relative flex items-center justify-center">
      <!-- 主图标 -->
      <div class="interaction-button__icon relative z-10 flex items-center justify-center">
        <el-icon v-if="!useLucideIcon" :size="iconSize" aria-hidden="true">
          <component :is="currentIcon" />
        </el-icon>
        <component
          v-else
          :is="currentIcon"
          :size="iconSize"
          :class="['lucide-icon', { 'fill-current': isActive && type === 'like' }]"
          aria-hidden="true"
        />
      </div>

      <!-- 粒子动画容器 (仅在点赞且激活时显示) -->
      <div
        v-if="isActive && showParticles && type === 'like'"
        class="interaction-button__particles absolute inset-0 z-0 pointer-events-none"
      >
        <span v-for="n in 6" :key="n" class="particle" :style="{ '--i': n }"></span>
      </div>
    </div>

    <span v-if="showCount || showText" class="transition-all duration-200 ml-1">
      {{ displayText }}
    </span>
  </button>
</template>

<script setup>
  import { computed } from 'vue'
  import {
    Collection,
    CollectionTag,
    Delete,
    Warning,
    Share,
    ChatDotRound,
    View,
    Bell,
    BellFilled,
  } from '@element-plus/icons-vue'
  import { Heart } from 'lucide-vue-next'

  const props = defineProps({
    // 按钮类型
    type: {
      type: String,
      required: true,
      validator: value =>
        [
          'like',
          'collect',
          'comment',
          'share',
          'view',
          'delete',
          'report',
          'subscribe',
          'follow',
        ].includes(value),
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
    // 是否显示粒子动画（仅限点赞）
    showParticles: {
      type: Boolean,
      default: true,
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
    like: Heart, // 使用 Lucide Heart 图标
    collect: Collection,
    comment: ChatDotRound,
    share: Share,
    view: View,
    delete: Delete,
    report: Warning,
    subscribe: Bell,
    follow: Bell, // 暂时使用 Bell 图标
  }

  // 激活状态图标映射
  const activeIconMap = {
    collect: CollectionTag,
    subscribe: BellFilled,
    follow: BellFilled, // 暂时使用 BellFilled 图标
  }

  // 判断是否使用 Lucide 图标
  const useLucideIcon = computed(() => {
    return props.type === 'like'
  })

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
    subscribe: '订阅',
    follow: '关注', // 添加关注文本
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
      like: 'text-red-500 font-bold', // 修改为红色
      collect: 'text-yellow-500 font-bold', // 修改为黄色
      comment: 'text-primary',
      share: 'text-primary',
      view: 'text-muted-foreground',
      delete: 'text-destructive',
      report: 'text-destructive',
      subscribe: 'text-primary font-bold',
      follow: 'text-primary font-bold', // 关注激活状态
    }
    return classMap[props.type] || 'text-primary'
  })

  // 非激活状态样式
  const inactiveClass = computed(() => {
    const classMap = {
      like: 'text-muted-foreground hover:text-red-400',
      collect: 'text-muted-foreground hover:text-yellow-400',
      comment: 'text-muted-foreground hover:text-primary',
      share: 'text-muted-foreground hover:text-primary',
      view: 'text-muted-foreground',
      delete: 'text-muted-foreground hover:text-destructive',
      report: 'text-muted-foreground hover:text-destructive',
      subscribe: 'text-muted-foreground hover:text-primary',
      follow: 'text-muted-foreground hover:text-primary', // 关注非激活状态
    }
    return classMap[props.type] || 'text-muted-foreground hover:text-primary'
  })

  const handleClick = event => {
    if (props.disabled || props.loading) return
    emit('click', event)
  }
</script>

<style scoped>
  /* 粒子动画关键帧 */
  @keyframes particle-fade {
    0% {
      transform: translate(-50%, -50%) scale(0);
      opacity: 0;
    }
    50% {
      opacity: 1;
    }
    100% {
      transform: translate(-50%, -50%) scale(1.5);
      opacity: 0;
    }
  }

  .interaction-button__particles {
    width: 100%;
    height: 100%;
  }

  .particle {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background-color: currentColor;
    opacity: 0;
    transform: translate(-50%, -50%);
  }

  .interaction-button--with-particles .particle {
    animation: particle-explosion 0.6s ease-out forwards;
  }

  /* 定义不同粒子的动画路径 */
  @keyframes particle-explosion {
    0% {
      transform: translate(-50%, -50%) scale(1);
      opacity: 1;
    }
    100% {
      transform: translate(
          calc(-50% + 20px * cos(var(--i) * 60deg)),
          calc(-50% + 20px * sin(var(--i) * 60deg))
        )
        scale(0);
      opacity: 0;
    }
  }

  .animating .interaction-button__icon {
    animation: scale-bounce 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  }

  @keyframes scale-bounce {
    0% {
      transform: scale(1);
    }
    50% {
      transform: scale(1.3);
    }
    100% {
      transform: scale(1);
    }
  }
</style>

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
