<template>
  <template v-for="item in menuItems" :key="item.path">
    <el-sub-menu v-if="item.children?.length" :index="item.path">
      <template #title>
        <el-icon><component :is="resolveIcon(item.icon)" /></el-icon>
        <span>{{ item.title }}</span>
      </template>
      <SidebarMenuItems :menu-items="item.children" />
    </el-sub-menu>

    <el-menu-item v-else :index="item.path">
      <el-icon><component :is="resolveIcon(item.icon)" /></el-icon>
      <template #title>{{ item.title }}</template>
    </el-menu-item>
  </template>
</template>

<script setup>
  import { Menu } from '@element-plus/icons-vue'
  import * as ElementPlusIconsVue from '@element-plus/icons-vue'

  defineOptions({
    name: 'SidebarMenuItems',
  })

  defineProps({
    menuItems: {
      type: Array,
      default: () => [],
    },
  })

  const resolveIcon = iconName => {
    if (!iconName) {
      return Menu
    }
    return ElementPlusIconsVue[iconName] || Menu
  }
</script>
