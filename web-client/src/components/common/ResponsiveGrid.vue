<template>
  <div :class="gridClass" :style="gridStyle">
    <slot></slot>
  </div>
</template>

<script setup>
  import { computed } from 'vue'
  import { useResponsive } from '@/composables/useResponsive'

  const props = defineProps({
    // 移动端列数
    mobileCols: {
      type: Number,
      default: 1,
    },
    // 平板端列数
    tabletCols: {
      type: Number,
      default: 2,
    },
    // 桌面端列数
    desktopCols: {
      type: Number,
      default: 3,
    },
    // 间距
    gap: {
      type: String,
      default: '4',
    },
    // 响应式间距
    responsiveGap: {
      type: Boolean,
      default: false,
    },
  })

  const { isMobile, isTablet, isDesktop } = useResponsive()

  const gridClass = computed(() => {
    // 基础网格类
    let classes = 'responsive-grid'

    // 根据设备类型设置列数
    if (isMobile.value) {
      classes += ` grid-cols-${props.mobileCols}`
    } else if (isTablet.value) {
      classes += ` md:grid-cols-${props.tabletCols}`
    } else if (isDesktop.value) {
      classes += ` lg:grid-cols-${props.desktopCols}`
    }

    // 间距类
    if (props.responsiveGap) {
      const gapNum = parseInt(props.gap)
      classes += ` gap-${props.gap} md:gap-${gapNum + 2} lg:gap-${gapNum + 4}`
    } else {
      classes += ` gap-${props.gap}`
    }

    return classes
  })

  const gridStyle = computed(() => {
    return {
      '--grid-mobile-cols': props.mobileCols,
      '--grid-tablet-cols': props.tabletCols,
      '--grid-desktop-cols': props.desktopCols,
    }
  })
</script>

<style scoped>
  .responsive-grid {
    display: grid;
    width: 100%;
  }
</style>
