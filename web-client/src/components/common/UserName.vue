<template>
  <span
    :class="nameClass"
    :title="fullName"
    @click="handleClick"
  >
    {{ displayName }}
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { truncateText } from '@/utils/text'

const props = defineProps({
  // 用户对象
  user: {
    type: Object,
    default: null
  },
  // 直接传入的用户名
  username: {
    type: String,
    default: ''
  },
  // 直接传入的昵称
  nickname: {
    type: String,
    default: ''
  },
  // 显示类型：nickname（优先昵称）, username（用户名）, both（昵称+用户名）
  displayType: {
    type: String,
    default: 'nickname',
    validator: (value) => ['username', 'nickname', 'both'].includes(value)
  },
  // 最大长度（超过则截断）
  maxLength: {
    type: Number,
    default: 0 // 0表示不截断
  },
  // 是否可点击
  clickable: {
    type: Boolean,
    default: false
  },
  // 自定义类名
  customClass: {
    type: String,
    default: ''
  },
  // 字体大小
  size: {
    type: String,
    default: 'base',
    validator: (value) => ['xs', 'sm', 'base', 'lg', 'xl'].includes(value)
  },
  // 字体粗细
  weight: {
    type: String,
    default: 'medium',
    validator: (value) => ['light', 'normal', 'medium', 'semibold', 'bold'].includes(value)
  }
})

const emit = defineEmits(['click'])

// 获取用户名
const username = computed(() => {
  return props.username || props.user?.username || '匿名用户'
})

// 获取昵称
const nickname = computed(() => {
  return props.nickname || props.user?.nickname || ''
})

// 完整名称（用于title提示）
const fullName = computed(() => {
  if (props.displayType === 'username') {
    // 明确要求显示用户名
    return username.value
  }
  
  if (props.displayType === 'both') {
    // 显示昵称+用户名
    if (nickname.value) {
      return `${nickname.value} (@${username.value})`
    }
    return username.value
  }
  
  // 默认 displayType === 'nickname'
  // 优先显示昵称，如果没有昵称则显示用户名
  return nickname.value || username.value
})

// 显示名称
const displayName = computed(() => {
  let name = fullName.value
  
  // 如果设置了最大长度，进行截断
  if (props.maxLength > 0) {
    name = truncateText(name, props.maxLength)
  }
  
  return name
})

// 计算类名
const nameClass = computed(() => {
  const classes = []
  
  // 字体大小
  const sizeMap = {
    xs: 'text-xs',
    sm: 'text-sm',
    base: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl'
  }
  classes.push(sizeMap[props.size])
  
  // 字体粗细
  const weightMap = {
    light: 'font-light',
    normal: 'font-normal',
    medium: 'font-medium',
    semibold: 'font-semibold',
    bold: 'font-bold'
  }
  classes.push(weightMap[props.weight])
  
  // 可点击样式
  if (props.clickable) {
    classes.push('cursor-pointer hover:text-primary transition-colors duration-300')
  }
  
  // 截断样式
  if (props.maxLength === 0) {
    classes.push('truncate')
  }
  
  // 自定义类名
  if (props.customClass) {
    classes.push(props.customClass)
  }
  
  return classes.join(' ')
})

// 处理点击事件
const handleClick = () => {
  if (props.clickable) {
    emit('click', props.user)
  }
}
</script>
