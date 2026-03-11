<template>
  <div :class="containerClass">
    <slot></slot>
  </div>
</template>

<script setup>
  import { computed } from 'vue'
  import { useResponsive } from '@/composables/useResponsive'

  const props = defineProps({
    // 容器最大宽度
    maxWidth: {
      type: String,
      default: '7xl', // 对应 896px
    },
    // 内边距
    padding: {
      type: String,
      default: '4',
    },
    // 响应式内边距
    responsivePadding: {
      type: Boolean,
      default: true,
    },
  })

  useResponsive()

  const containerClass = computed(() => {
    let classes = 'responsive-container '

    // 基础样式
    classes += `max-w-${props.maxWidth} w-full `

    // 根据设备类型设置内边距
    if (props.responsivePadding) {
      classes += `px-${props.padding} md:px-${parseInt(props.padding) + 2} lg:px-${parseInt(props.padding) + 4}`
    } else {
      classes += `px-${props.padding}`
    }

    return classes
  })
</script>

<style scoped>
  .responsive-container {
    margin-left: auto;
    margin-right: auto;
    width: 100%;
  }
</style>
