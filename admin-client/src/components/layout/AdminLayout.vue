<template>
  <el-container class="admin-layout">
    <!-- Sidebar -->
    <el-aside :width="isCollapse ? '64px' : '200px'" class="sidebar">
      <div class="logo">
        <h2 v-if="!isCollapse">后台管理</h2>
        <h2 v-else>后台</h2>
      </div>
      
      <el-menu
        :default-active="activeMenu"
        :collapse="isCollapse"
        :unique-opened="true"
        router
        background-color="#304156"
        text-color="#bfcbd9"
        active-text-color="#409EFF"
      >
        <!-- Dashboard -->
        <el-menu-item index="/dashboard">
          <el-icon><House /></el-icon>
          <template #title>仪表盘</template>
        </el-menu-item>
        
        <!-- User Management -->
        <el-sub-menu index="/users">
          <template #title>
            <el-icon><User /></el-icon>
            <span>用户管理</span>
          </template>
          <el-menu-item index="/users/list">用户列表</el-menu-item>
        </el-sub-menu>
        
        <!-- Content Management -->
        <el-sub-menu index="/content">
          <template #title>
            <el-icon><Document /></el-icon>
            <span>内容管理</span>
          </template>
          <el-menu-item index="/content/blogs">博客管理</el-menu-item>
          <el-menu-item index="/content/comments">评论管理</el-menu-item>
        </el-sub-menu>
        
        <!-- Column Management -->
        <el-menu-item index="/columns">
          <el-icon><Collection /></el-icon>
          <template #title>专栏管理</template>
        </el-menu-item>
        
        <!-- Tag Management -->
        <el-menu-item index="/tags">
          <el-icon><PriceTag /></el-icon>
          <template #title>标签管理</template>
        </el-menu-item>
        
        <!-- System Config -->
        <el-menu-item index="/config">
          <el-icon><Setting /></el-icon>
          <template #title>系统配置</template>
        </el-menu-item>
        
        <!-- Logs Management -->
        <el-sub-menu index="/logs">
          <template #title>
            <el-icon><Tickets /></el-icon>
            <span>日志管理</span>
          </template>
          <el-menu-item index="/logs/operation">操作日志</el-menu-item>
          <el-menu-item index="/logs/login">登录日志</el-menu-item>
        </el-sub-menu>
        
        <!-- Announcements -->
        <el-menu-item index="/announcements">
          <el-icon><Bell /></el-icon>
          <template #title>公告管理</template>
        </el-menu-item>
        
        <!-- Reports -->
        <el-menu-item index="/reports">
          <el-icon><Warning /></el-icon>
          <template #title>举报处理</template>
        </el-menu-item>
        
        <!-- Notification Center -->
        <el-menu-item index="/notifications">
          <el-icon><ChatDotRound /></el-icon>
          <template #title>通知中心</template>
        </el-menu-item>

        <!-- System Monitoring -->
        <el-menu-item index="/monitoring">
          <el-icon><Monitor /></el-icon>
          <template #title>系统监控</template>
        </el-menu-item>
      </el-menu>
    </el-aside>
    
    <!-- Main Content Area -->
    <el-container>
      <!-- Header -->
      <el-header class="header">
        <div class="header-left">
          <el-icon class="collapse-icon" @click="toggleCollapse">
            <Fold v-if="!isCollapse" />
            <Expand v-else />
          </el-icon>
          
          <!-- Breadcrumb -->
          <el-breadcrumb separator="/">
            <el-breadcrumb-item
              v-for="item in breadcrumbs"
              :key="item.path"
              :to="item.path"
            >
              {{ item.title }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        
        <div class="header-right">
          <!-- Admin User Info -->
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
      
      <!-- Main Content -->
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
import { computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAdminStore } from '@/stores/admin'
import { useAppStore } from '@/stores/app'
import adminAuthAPI from '@/api/admin/auth'
import websocket from '@/utils/websocket'
import { ElMessageBox, ElMessage } from 'element-plus'
import {
  House,
  User,
  Document,
  Collection,
  PriceTag,
  Setting,
  Tickets,
  Bell,
  Warning,
  Fold,
  Expand,
  UserFilled,
  ArrowDown,
  SwitchButton,
  Monitor,
  ChatDotRound,
} from '@element-plus/icons-vue'

const router = useRouter()
const route = useRoute()
const adminStore = useAdminStore()
const appStore = useAppStore()

// 侧边栏折叠状态
const isCollapse = computed(() => appStore.sidebarCollapse)

// 管理员信息
const adminUser = computed(() => adminStore.adminUser)

// Active menu item
const activeMenu = computed(() => {
  const { path } = route
  return path
})

// 初始化时获取用户信息 (针对 Cookie 模式或刷新页面)
if (adminStore.authMode === 'cookie' && !adminStore.isAuthenticated) {
  adminStore.fetchAdminUser().catch(() => {
    // 错误处理由 store/router 处理，此处静默
  })
}

// Breadcrumbs
const breadcrumbs = computed(() => {
  const matched = route.matched.filter(item => item.meta && item.meta.title)
  const breadcrumbList = matched.map(item => ({
    path: item.path,
    title: item.meta.title,
  }))
  
  // Add home breadcrumb if not on dashboard
  if (route.path !== '/dashboard' && breadcrumbList.length > 0) {
    breadcrumbList.unshift({
      path: '/dashboard',
      title: '首页',
    })
  }
  
  return breadcrumbList
})

// 初始化 WebSocket 连接
const initWebSocket = () => {
  const token = adminStore.token
  // 在 cookie 模式下，即便 token 为空也可以连接（后端从 cookie 中获取身份）
  if (token || adminStore.authMode === 'cookie') {
    websocket.connect(token, 'notifications')
    
    // 监听全局通知
    websocket.on('system.notification', (data) => {
      ElMessage({
        message: data.message,
        type: data.type || 'info',
        duration: 5000
      })
    })
  }
}

// 切换侧边栏折叠状态
const toggleCollapse = () => {
  appStore.toggleSidebar()
}

// Handle dropdown commands
const handleCommand = (command) => {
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
  }
}

// Handle logout
const handleLogout = () => {
  ElMessageBox.confirm('确定要退出登录吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        // 【安全加固 P4】在 cookie 模式下，必须调用后端退出接口以清除 HttpOnly Cookie
        await adminAuthAPI.logout()
      } catch (error) {
        console.error('退出登录失败:', error)
      } finally {
        // 无论后端清除是否成功，前端状态都要清空并跳转
        adminStore.logout()
        websocket.disconnect() // 退出时断开 WebSocket
        router.push('/login')
        ElMessage.success('已退出登录')
      }
    })
    .catch(() => {
      // User cancelled
    })
}

onMounted(() => {
  initWebSocket()
})

onUnmounted(() => {
  websocket.disconnect()
})
</script>

<style scoped>
.admin-layout {
  height: 100vh;
}

/* Sidebar */
.sidebar {
  background-color: #304156;
  color: #fff;
  transition: width 0.3s;
  overflow-x: hidden;
}

.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #2b3a4a;
  transition: all 0.3s;
}

.logo h2 {
  margin: 0;
  color: #fff;
  font-size: 18px;
  white-space: nowrap;
}

/* Header */
.header {
  background-color: #fff;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 20px;
}

.collapse-icon {
  font-size: 20px;
  cursor: pointer;
  transition: color 0.3s;
}

.collapse-icon:hover {
  color: #409eff;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 8px 12px;
  border-radius: 4px;
  transition: background-color 0.3s;
}

.user-info:hover {
  background-color: #f5f7fa;
}

.username {
  font-size: 14px;
  color: #303133;
}

/* Main Content */
.main-content {
  background-color: #f0f2f5;
  padding: 20px;
  overflow-y: auto;
}

/* Page transition */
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
</style>
