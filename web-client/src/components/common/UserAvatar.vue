<template>
  <img
    :src="computedAvatarUrl"
    :alt="alt"
    :class="avatarClass"
    @error="handleError"
    @click="handleClick"
  />
</template>

<script setup>
  import { computed } from 'vue'
  import { getUserAvatarUrl, getDefaultAvatar } from '@/utils/image'

  const props = defineProps({
    // 用户对象或头像URL
    user: {
      type: Object,
      default: null,
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    // 头像尺寸：xs, sm, md, lg, xl
    size: {
      type: String,
      default: 'md',
      validator: value => ['xs', 'sm', 'md', 'lg', 'xl', '2xl'].includes(value),
    },
    // 是否可点击
    clickable: {
      type: Boolean,
      default: false,
    },
    // 自定义类名
    customClass: {
      type: String,
      default: '',
    },
    // 是否显示边框
    bordered: {
      type: Boolean,
      default: false,
    },
    // 边框颜色
    borderColor: {
      type: String,
      default: 'border',
    },
  })

  const emit = defineEmits(['click'])

  // 尺寸映射
  const sizeMap = {
    xs: 'w-6 h-6',
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
    '2xl': 'w-24 h-24',
  }

  // 计算头像URL（重命名避免与prop冲突）
  const computedAvatarUrl = computed(() => {
    if (props.avatarUrl) {
      return props.avatarUrl
    }
    if (props.user) {
      return getUserAvatarUrl(props.user)
    }
    // 使用 SVG 默认头像，而不是不存在的文件路径
    return getDefaultAvatar()
  })

  // 计算alt文本
  const alt = computed(() => {
    if (props.user?.nickname) {
      return props.user.nickname
    }
    if (props.user?.username) {
      return props.user.username
    }
    return '用户头像'
  })

  // 计算头像类名
  const avatarClass = computed(() => {
    const classes = [sizeMap[props.size], 'rounded-full', 'object-cover', 'flex-shrink-0']

    if (props.bordered) {
      classes.push(`ring-2 ring-${props.borderColor}`)
    }

    if (props.clickable) {
      classes.push('cursor-pointer hover:ring-primary/50 transition-all duration-300')
    }

    if (props.customClass) {
      classes.push(props.customClass)
    }

    return classes.join(' ')
  })

  // 处理图片加载失败（带重试）
  const handleError = e => {
    const retryCount = parseInt(e.target.dataset.retryCount || '0')
    const maxRetries = 2

    // 如果是第一次失败，尝试备用 URL
    if (retryCount === 0 && props.user?.avatar_url) {
      // 尝试使用 getImageUrl 的降级逻辑
      const fallbackUrl = getUserAvatarUrl(props.user)
      if (fallbackUrl !== e.target.src) {
        console.log('[UserAvatar] 尝试备用头像URL')
        e.target.dataset.retryCount = '1'
        e.target.src = fallbackUrl
        return
      }
    }

    // 重试机制
    if (retryCount < maxRetries) {
      console.log(`[UserAvatar] 重试 ${retryCount + 1}/${maxRetries}`)
      e.target.dataset.retryCount = String(retryCount + 1)
      setTimeout(
        () => {
          // 通过添加时间戳参数强制重新加载图片
          const originalSrc = e.target.src
          const separator = originalSrc.includes('?') ? '&' : '?'
          e.target.src = originalSrc + separator + '_retry=' + Date.now()
        },
        1000 * (retryCount + 1)
      )
      return
    }

    // 最终失败，使用默认头像
    const firstChar =
      props.user?.username?.charAt(0)?.toUpperCase() || props.user?.nickname?.charAt(0) || '用'
    e.target.src = getDefaultAvatar(firstChar)
    // 防止无限循环
    e.target.onerror = null
    delete e.target.dataset.retryCount
  }

  // 处理点击事件
  const handleClick = () => {
    if (props.clickable) {
      emit('click')
    }
  }
</script>
