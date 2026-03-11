<template>
  <el-container class="admin-layout">
    <el-aside
      v-if="!isMobile"
      :width="isCollapse ? '64px' : '220px'"
      class="sidebar desktop-sidebar"
    >
      <div class="logo">
        <h2 v-if="!isCollapse">后台管理</h2>
        <h2 v-else>后台</h2>
      </div>

      <el-menu
        :default-active="activeMenu"
        :collapse="isCollapse"
        :unique-opened="true"
        router
        class="sidebar-menu"
        background-color="var(--color-sidebar-bg)"
        text-color="var(--color-sidebar-text)"
        active-text-color="var(--color-primary)"
      >
        <SidebarMenuItems :menu-items="menuItems" />
      </el-menu>
    </el-aside>

    <el-drawer
      v-model="mobileMenuOpen"
      direction="ltr"
      size="260px"
      :with-header="false"
      class="mobile-menu-drawer"
    >
      <div class="logo mobile-logo">
        <h2>后台管理</h2>
      </div>

      <el-menu
        :default-active="activeMenu"
        :unique-opened="true"
        router
        class="sidebar-menu mobile-sidebar-menu"
        background-color="var(--color-sidebar-bg)"
        text-color="var(--color-sidebar-text)"
        active-text-color="var(--color-primary)"
        @select="handleMobileMenuSelect"
      >
        <SidebarMenuItems :menu-items="menuItems" />
      </el-menu>
    </el-drawer>

    <el-container class="content-container">
      <el-header class="header">
        <div class="header-left">
          <el-icon v-if="isMobile" class="collapse-icon" @click="mobileMenuOpen = true">
            <Menu />
          </el-icon>
          <el-icon v-else class="collapse-icon" @click="toggleCollapse">
            <Fold v-if="!isCollapse" />
            <Expand v-else />
          </el-icon>

          <el-breadcrumb v-if="!isMobile" separator="/" class="breadcrumb">
            <el-breadcrumb-item v-for="item in breadcrumbs" :key="item.path" :to="item.path">
              {{ item.title }}
            </el-breadcrumb-item>
          </el-breadcrumb>

          <span v-else class="mobile-title">
            {{ breadcrumbs[breadcrumbs.length - 1]?.title || '后台管理' }}
          </span>
        </div>

        <div class="header-right">
          <NotificationBell ref="notificationBell" />

          <el-dropdown @command="handleCommand">
            <span class="user-info">
              <el-avatar :size="32" :icon="UserFilled" />
              <span class="username">{{ adminUser?.username || '管理员' }}</span>
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">
                  <el-icon><User /></el-icon>
                  个人信息
                </el-dropdown-item>
                <el-dropdown-item command="sessions">
                  <el-icon><Monitor /></el-icon>
                  登录设备管理
                </el-dropdown-item>
                <el-dropdown-item command="logout" divided>
                  <el-icon><SwitchButton /></el-icon>
                  退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="main-content">
        <router-view v-slot="{ Component }">
          <transition name="fade-transform" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
  import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
  import { useRouter, useRoute } from 'vue-router'
  import { useAdminStore } from '@/stores/admin'
  import { useAppStore } from '@/stores/app'
  import adminAuthAPI from '@/api/admin/auth'
  import { ElMessageBox, ElMessage } from 'element-plus'
  import {
    Fold,
    Expand,
    User,
    UserFilled,
    ArrowDown,
    SwitchButton,
    Monitor,
    Menu,
  } from '@element-plus/icons-vue'
  import NotificationBell from '@/components/notification/NotificationBell.vue'
  import SidebarMenuItems from '@/components/layout/SidebarMenuItems.vue'

  const router = useRouter()
  const route = useRoute()
  const adminStore = useAdminStore()
  const appStore = useAppStore()

  const mobileMenuOpen = ref(false)
  const notificationBell = ref(null)
  const isMobile = ref(typeof window !== 'undefined' ? window.innerWidth < 1024 : false)

  const toAbsolutePath = (parentPath, routePath) => {
    if (!routePath) {
      return parentPath || '/'
    }
    if (routePath.startsWith('/')) {
      return routePath
    }
    const normalizedParent = parentPath === '/' ? '' : parentPath.replace(/\/$/, '')
    return `${normalizedParent}/${routePath}`.replace(/\/+/g, '/')
  }

  const resolveRedirectPath = (routeRecord, fallbackPath) => {
    const redirect = routeRecord.redirect
    if (!redirect) {
      return fallbackPath
    }
    if (typeof redirect === 'string') {
      return redirect.startsWith('/') ? redirect : toAbsolutePath(fallbackPath, redirect)
    }
    if (typeof redirect === 'object' && redirect.path) {
      return redirect.path.startsWith('/')
        ? redirect.path
        : toAbsolutePath(fallbackPath, redirect.path)
    }
    return fallbackPath
  }

  const buildMenuItems = (records, parentPath = '/') => {
    return records.flatMap(record => {
      if (record.meta?.hidden) {
        return []
      }

      const fullPath = toAbsolutePath(parentPath, record.path)
      const children = buildMenuItems(record.children || [], fullPath)
      const title = record.meta?.title

      if (!title && children.length === 0) {
        return []
      }

      if (!title && children.length > 0) {
        return children
      }

      if (children.length > 0) {
        const defaultChildPath = children[0]?.path || fullPath
        return [
          {
            path: fullPath,
            title,
            icon: record.meta?.icon || children[0]?.icon,
            children,
            activePath: resolveRedirectPath(record, defaultChildPath),
          },
        ]
      }

      return [
        {
          path: fullPath,
          title,
          icon: record.meta?.icon,
          children: [],
        },
      ]
    })
  }

  const menuItems = computed(() => {
    const layoutRoute = router.options.routes.find(item => item.path === '/')
    return buildMenuItems(layoutRoute?.children || [], '/')
  })

  const leafMenuPathSet = computed(() => {
    const pathSet = new Set()
    const walk = items => {
      items.forEach(item => {
        if (item.children?.length) {
          walk(item.children)
        } else {
          pathSet.add(item.path)
        }
      })
    }
    walk(menuItems.value)
    return pathSet
  })

  const branchActivePathMap = computed(() => {
    const map = new Map()
    const walk = items => {
      items.forEach(item => {
        if (item.children?.length) {
          map.set(item.path, item.activePath || item.children[0]?.path)
          walk(item.children)
        }
      })
    }
    walk(menuItems.value)
    return map
  })

  const syncViewport = () => {
    if (typeof window === 'undefined') {
      return
    }
    isMobile.value = window.innerWidth < 1024
    if (!isMobile.value) {
      mobileMenuOpen.value = false
    }
  }

  const isCollapse = computed(() => appStore.sidebarCollapse)
  const adminUser = computed(() => adminStore.adminUser)

  const activeMenu = computed(() => {
    const customActiveMenu = typeof route.meta?.activeMenu === 'string' ? route.meta.activeMenu : ''
    if (customActiveMenu) {
      return customActiveMenu
    }

    if (leafMenuPathSet.value.has(route.path)) {
      return route.path
    }

    for (let i = route.matched.length - 1; i >= 0; i -= 1) {
      const matchedPath = route.matched[i]?.path
      if (!matchedPath) {
        continue
      }
      if (leafMenuPathSet.value.has(matchedPath)) {
        return matchedPath
      }
      const branchFallback = branchActivePathMap.value.get(matchedPath)
      if (branchFallback) {
        return branchFallback
      }
    }

    return route.path
  })

  if (adminStore.authMode === 'cookie' && !adminStore.isAuthenticated) {
    adminStore.fetchAdminUser().catch(() => {
      // 错误处理由 store/router 负责，此处静默。
    })
  }

  const breadcrumbs = computed(() => {
    const matched = route.matched.filter(item => item.meta && item.meta.title)
    const breadcrumbList = matched.map(item => ({
      path: item.path,
      title: item.meta.title,
    }))

    if (route.path !== '/dashboard' && breadcrumbList.length > 0) {
      breadcrumbList.unshift({
        path: '/dashboard',
        title: '首页',
      })
    }

    return breadcrumbList
  })

  watch(
    () => route.fullPath,
    () => {
      mobileMenuOpen.value = false
    }
  )

  onMounted(() => {
    syncViewport()
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', syncViewport)
    }
  })

  onUnmounted(() => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', syncViewport)
    }
  })

  const toggleCollapse = () => {
    appStore.toggleSidebar()
  }

  const handleMobileMenuSelect = () => {
    mobileMenuOpen.value = false
  }

  const handleCommand = command => {
    switch (command) {
      case 'profile':
        router.push('/profile')
        break
      case 'sessions':
        router.push('/users/sessions')
        break
      case 'logout':
        handleLogout()
        break
      default:
        break
    }
  }

  const handleLogout = async () => {
    try {
      await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      try {
        await adminAuthAPI.logout()
      } catch (error) {
        console.error('退出登录失败:', error)
      }

      adminStore.logout()
      router.push('/login')
      ElMessage.success('已退出登录')
    } catch (error) {
      // User cancelled
    }
  }
</script>

<style scoped>
  .admin-layout {
    height: 100dvh;
    background-color: var(--color-bg-app);
  }

  .sidebar {
    background-color: var(--color-sidebar-bg);
    color: var(--color-sidebar-text-active);
    transition: width 0.3s;
    overflow-x: hidden;
  }

  .logo {
    height: 60px;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: var(--color-sidebar-logo-bg);
    transition: all 0.3s;
  }

  .logo h2 {
    margin: 0;
    color: var(--color-sidebar-text-active);
    font-size: 18px;
    white-space: nowrap;
  }

  .content-container {
    min-width: 0;
  }

  .header {
    background-color: var(--color-bg-surface);
    box-shadow: var(--shadow-header);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 20px;
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 16px;
    min-width: 0;
  }

  .collapse-icon {
    font-size: 20px;
    cursor: pointer;
    transition: color 0.3s;
  }

  .collapse-icon:hover {
    color: var(--color-primary);
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 16px;
    flex-shrink: 0;
  }

  .user-info {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    padding: 8px 12px;
    border-radius: 6px;
    transition: background-color 0.3s;
  }

  .user-info:hover {
    background-color: var(--color-bg-muted);
  }

  .username {
    font-size: 14px;
    color: var(--color-text-primary);
  }

  .breadcrumb {
    min-width: 0;
    max-width: min(56vw, 720px);
    white-space: nowrap;
    overflow: hidden;
  }

  .mobile-title {
    font-size: 15px;
    font-weight: 600;
    color: var(--color-text-primary);
  }

  :deep(.breadcrumb .el-breadcrumb__inner) {
    display: inline-block;
    max-width: 180px;
    overflow: hidden;
    text-overflow: ellipsis;
    vertical-align: bottom;
  }

  .main-content {
    background-color: var(--color-bg-app);
    padding: 0;
    overflow-y: auto;
  }

  :deep(.mobile-menu-drawer .el-drawer__body) {
    padding: 0;
    background-color: var(--color-sidebar-bg);
  }

  .mobile-logo {
    background-color: var(--color-sidebar-logo-bg);
  }

  .mobile-sidebar-menu {
    border-right: none;
  }

  :deep(.sidebar-menu) {
    border-right: none;
  }

  .fade-transform-leave-active,
  .fade-transform-enter-active {
    transition: all 0.3s;
  }

  .fade-transform-enter-from {
    opacity: 0;
    transform: translateX(-30px);
  }

  .fade-transform-leave-to {
    opacity: 0;
    transform: translateX(30px);
  }

  @media (max-width: 1279px) {
    .username {
      display: none;
    }
  }

  @media (max-width: 1023px) {
    .header {
      padding: 0 12px;
    }

    .header-left {
      gap: 10px;
    }

    .header-right {
      gap: 8px;
    }

    .user-info {
      padding: 6px 8px;
    }
  }
</style>
