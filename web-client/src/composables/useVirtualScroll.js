/**
 * 虚拟滚动 Composable
 *
 * 用于优化长列表的渲染性能
 */

import { ref, computed, onMounted, onUnmounted, watch } from 'vue'

/**
 * 使用虚拟滚动
 *
 * @param {Object} options - 配置选项
 * @param {Array} options.items - 数据列表
 * @param {number} options.itemHeight - 每项的高度（像素）
 * @param {number} options.buffer - 缓冲区大小（默认：5）
 * @param {Ref} options.containerRef - 容器元素的 ref
 * @returns {Object} - 返回虚拟滚动相关的数据和方法
 */
export function useVirtualScroll(options) {
  const { items = ref([]), itemHeight = 100, buffer = 5, containerRef } = options

  // 滚动位置
  const scrollTop = ref(0)

  // 容器高度
  const containerHeight = ref(0)

  // 可见项数量
  const visibleCount = computed(() => {
    return Math.ceil(containerHeight.value / itemHeight) + buffer * 2
  })

  // 开始索引
  const startIndex = computed(() => {
    const index = Math.floor(scrollTop.value / itemHeight) - buffer
    return Math.max(0, index)
  })

  // 结束索引
  const endIndex = computed(() => {
    const index = startIndex.value + visibleCount.value
    return Math.min(items.value.length, index)
  })

  // 可见项
  const visibleItems = computed(() => {
    return items.value.slice(startIndex.value, endIndex.value)
  })

  // 总高度
  const totalHeight = computed(() => {
    return items.value.length * itemHeight
  })

  // 偏移量
  const offsetY = computed(() => {
    return startIndex.value * itemHeight
  })

  /**
   * 处理滚动事件
   */
  const handleScroll = event => {
    scrollTop.value = event.target.scrollTop
  }

  /**
   * 更新容器高度
   */
  const updateContainerHeight = () => {
    if (containerRef && containerRef.value) {
      containerHeight.value = containerRef.value.clientHeight
    }
  }

  /**
   * 滚动到指定索引
   *
   * @param {number} index - 目标索引
   * @param {string} behavior - 滚动行为（'auto' | 'smooth'）
   */
  const scrollToIndex = (index, behavior = 'auto') => {
    if (containerRef && containerRef.value) {
      const targetScrollTop = index * itemHeight
      containerRef.value.scrollTo({
        top: targetScrollTop,
        behavior,
      })
    }
  }

  /**
   * 滚动到顶部
   *
   * @param {string} behavior - 滚动行为（'auto' | 'smooth'）
   */
  const scrollToTop = (behavior = 'auto') => {
    scrollToIndex(0, behavior)
  }

  /**
   * 滚动到底部
   *
   * @param {string} behavior - 滚动行为（'auto' | 'smooth'）
   */
  const scrollToBottom = (behavior = 'auto') => {
    scrollToIndex(items.value.length - 1, behavior)
  }

  // 监听窗口大小变化
  const resizeObserver = ref(null)

  onMounted(() => {
    updateContainerHeight()

    // 监听容器大小变化
    if (
      typeof window !== 'undefined'
      && containerRef
      && containerRef.value
      && 'ResizeObserver' in window
    ) {
      resizeObserver.value = new ResizeObserver(() => {
        updateContainerHeight()
      })
      resizeObserver.value.observe(containerRef.value)
    }
  })

  onUnmounted(() => {
    if (resizeObserver.value) {
      resizeObserver.value.disconnect()
    }
  })

  // 监听 items 变化，重置滚动位置
  watch(
    () => items.value.length,
    () => {
      if (scrollTop.value > totalHeight.value) {
        scrollTop.value = 0
      }
    },
  )

  return {
    visibleItems,
    totalHeight,
    offsetY,
    startIndex,
    endIndex,
    handleScroll,
    scrollToIndex,
    scrollToTop,
    scrollToBottom,
  }
}

/**
 * 简化版虚拟滚动（适用于固定高度的列表）
 *
 * @param {Array} items - 数据列表
 * @param {number} itemHeight - 每项高度
 * @param {number} visibleCount - 可见项数量
 * @returns {Object} - 返回虚拟滚动相关的数据
 */
export function useSimpleVirtualScroll(items, itemHeight = 100, visibleCount = 10) {
  const scrollTop = ref(0)
  const buffer = 5

  const startIndex = computed(() => {
    const index = Math.floor(scrollTop.value / itemHeight) - buffer
    return Math.max(0, index)
  })

  const endIndex = computed(() => {
    const index = startIndex.value + visibleCount + buffer * 2
    return Math.min(items.value.length, index)
  })

  const visibleItems = computed(() => {
    return items.value.slice(startIndex.value, endIndex.value)
  })

  const totalHeight = computed(() => {
    return items.value.length * itemHeight
  })

  const offsetY = computed(() => {
    return startIndex.value * itemHeight
  })

  const handleScroll = event => {
    scrollTop.value = event.target.scrollTop
  }

  return {
    visibleItems,
    totalHeight,
    offsetY,
    handleScroll,
  }
}
