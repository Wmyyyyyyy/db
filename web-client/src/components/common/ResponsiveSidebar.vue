<template>
  <div class="responsive-sidebar">
    <!-- 桌面端：正常侧边栏 -->
    <div class="sidebar-desktop hidden md:block">
      <slot name="desktop"></slot>
    </div>

    <!-- 平板端：侧边栏内容移到页面下方 -->
    <div class="sidebar-tablet block-tablet">
      <slot name="tablet" :content="$slots.default"></slot>
    </div>

    <!-- 移动端：使用标签页或折叠面板 -->
    <div class="sidebar-mobile md:hidden">
      <el-tabs v-model="activeTab" class="sidebar-tabs">
        <el-tab-pane v-for="(tab, index) in tabs" :key="index" :label="tab.title" :name="tab.name">
          <component
            :is="tab.component"
            v-bind="tab.props"
            @update="handleTabUpdate(index, $event)"
          />
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<script setup>
  import { ref } from 'vue'

  const props = defineProps({
    tabs: {
      type: Array,
      default: () => [],
    },
  })

  const activeTab = ref(props.tabs[0]?.name || '')

  const handleTabUpdate = (index, event) => {
    // 处理标签页内容更新
    if (props.tabs[index]?.onUpdate) {
      props.tabs[index].onUpdate(event)
    }
  }
</script>

<style scoped>
  .responsive-sidebar {
    width: 100%;
  }

  .sidebar-tabs {
    background: hsl(var(--card));
    border-radius: var(--radius);
    padding: 16px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
    border: 1px solid hsl(var(--border));
  }

  :deep(.el-tabs__header) {
    margin: 0 0 16px 0;
  }

  :deep(.el-tabs__nav-wrap)::after {
    background: hsl(var(--border));
  }

  :deep(.el-tab-pane) {
    padding: 0;
  }
</style>
