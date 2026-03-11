<template>
  <div
    ref="containerRef"
    class="virtual-scroll-container"
    :style="{ height: containerHeight + 'px', overflow: 'auto' }"
    @scroll="handleScroll"
  >
    <div
      class="virtual-scroll-content"
      :style="{ height: totalHeight + 'px', position: 'relative' }"
    >
      <div
        v-for="item in visibleItems"
        :key="getItemKey(item)"
        class="virtual-scroll-item"
        :style="{
          position: 'absolute',
          top: item._offset + 'px',
          width: '100%',
        }"
      >
        <slot :item="item" :index="item._index"></slot>
      </div>
    </div>
    <div v-if="safeItems.length === 0" class="virtual-scroll-empty">
      <slot name="empty"></slot>
    </div>
  </div>
</template>

<script setup>
  import { ref, computed } from 'vue'

  const props = defineProps({
    items: {
      type: Array,
      required: false,
      default: () => [],
    },
    itemHeight: {
      type: Number,
      default: 80,
    },
    containerHeight: {
      type: Number,
      default: 400,
    },
    buffer: {
      type: Number,
      default: 5,
    },
    keyField: {
      type: String,
      default: 'id',
    },
  })

  const emit = defineEmits(['scroll-end'])

  const containerRef = ref(null)
  const scrollTop = ref(0)

  const safeItems = computed(() => (Array.isArray(props.items) ? props.items : []))

  const totalHeight = computed(() => safeItems.value.length * props.itemHeight)

  const startIndex = computed(() => {
    const index = Math.floor(scrollTop.value / props.itemHeight) - props.buffer
    return Math.max(0, index)
  })

  const endIndex = computed(() => {
    const visibleCount = Math.ceil(props.containerHeight / props.itemHeight)
    const index = startIndex.value + visibleCount + props.buffer * 2
    return Math.min(safeItems.value.length, index)
  })

  const visibleItems = computed(() => {
    return safeItems.value.slice(startIndex.value, endIndex.value).map((item, i) => ({
      ...item,
      _index: startIndex.value + i,
      _offset: (startIndex.value + i) * props.itemHeight,
    }))
  })

  function getItemKey(item) {
    return item[props.keyField] || item._index
  }

  function handleScroll(event) {
    scrollTop.value = event.target.scrollTop

    if (event.target.scrollTop + event.target.clientHeight >= event.target.scrollHeight - 100) {
      emit('scroll-end')
    }
  }

  function scrollToIndex(index) {
    if (containerRef.value) {
      containerRef.value.scrollTop = index * props.itemHeight
    }
  }

  function scrollToTop() {
    if (containerRef.value) {
      containerRef.value.scrollTop = 0
    }
  }

  defineExpose({
    scrollToIndex,
    scrollToTop,
  })
</script>

<style scoped>
  .virtual-scroll-container {
    position: relative;
  }

  .virtual-scroll-content {
    position: relative;
  }

  .virtual-scroll-item {
    box-sizing: border-box;
  }

  .virtual-scroll-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    min-height: 200px;
  }
</style>
