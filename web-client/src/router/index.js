import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/views/Home.vue'),
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/auth/Login.vue'),
    meta: { requiresGuest: true },
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/auth/Register.vue'),
    meta: { requiresGuest: true },
  },
  {
    path: '/forgot-password',
    name: 'ForgotPassword',
    component: () => import('@/views/auth/ForgotPassword.vue'),
    meta: { requiresGuest: true },
  },
  // 用户相关路由
  {
    path: '/user/:id',
    name: 'Profile',
    component: () => import('@/views/user/Profile.vue'),
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('@/views/user/Settings.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/sessions',
    name: 'Sessions',
    component: () => import('@/views/user/Sessions.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/my-blogs',
    name: 'MyBlogs',
    component: () => import('@/views/user/MyBlogs.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/my-collections',
    name: 'MyCollections',
    component: () => import('@/views/user/MyCollections.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/my-following',
    name: 'MyFollowing',
    component: () => import('@/views/user/MyFollowing.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/user/:id/following',
    name: 'UserFollowing',
    component: () => import('@/views/user/MyFollowing.vue'),
  },
  // 博客相关路由
  {
    path: '/blogs',
    name: 'BlogList',
    component: () => import('@/views/blog/BlogList.vue'),
  },
  {
    path: '/blog/create',
    name: 'BlogCreate',
    component: () => import('@/views/blog/BlogCreate.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/blog/:id',
    name: 'BlogDetail',
    component: () => import('@/views/blog/BlogDetail.vue'),
  },
  {
    path: '/blog/:id/edit',
    name: 'BlogEdit',
    component: () => import('@/views/blog/BlogEdit.vue'),
    meta: { requiresAuth: true },
  },
  // 专栏相关路由
  {
    path: '/columns',
    name: 'ColumnList',
    component: () => import('@/views/column/ColumnList.vue'),
  },
  {
    path: '/columns/create',
    name: 'ColumnCreate',
    component: () => import('@/views/column/ColumnCreate.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/columns/:id',
    name: 'ColumnDetail',
    component: () => import('@/views/column/ColumnDetail.vue'),
  },
  {
    path: '/columns/:id/edit',
    name: 'ColumnEdit',
    component: () => import('@/views/column/ColumnEdit.vue'),
    meta: { requiresAuth: true },
  },
  // 搜索路由
  {
    path: '/search',
    name: 'SearchResult',
    component: () => import('@/views/search/SearchResult.vue'),
  },
  // 动态相关路由
  {
    path: '/dynamics',
    name: 'DynamicFeed',
    component: () => import('@/views/dynamics/DynamicFeed.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/dynamics/:id',
    name: 'DynamicDetail',
    component: () => import('@/views/dynamics/DynamicDetail.vue'),
  },
  // 通知相关路由
  {
    path: '/notifications',
    name: 'NotificationCenter',
    component: () => import('@/views/notification/NotificationCenter.vue'),
    meta: { requiresAuth: true },
  },
  // 静态信息路由
  {
    path: '/help',
    name: 'Help',
    component: () => import('@/views/info/Help.vue'),
  },
  {
    path: '/terms',
    name: 'Terms',
    component: () => import('@/views/info/Legal.vue'),
    meta: { scrollTo: 'terms' },
  },
  {
    path: '/privacy',
    name: 'Privacy',
    component: () => import('@/views/info/Legal.vue'),
    meta: { scrollTo: 'privacy' },
  },
  {
    path: '/copyright',
    name: 'Copyright',
    component: () => import('@/views/info/Legal.vue'),
    meta: { scrollTo: 'copyright' },
  },
  // More routes will be added in later tasks
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// Navigation guard for authentication
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  const requiresGuest = to.matched.some(record => record.meta.requiresGuest)

  // 对于移动端设备，增加额外的状态同步检查
  const isMobile = window.innerWidth < 768
  if (isMobile && authStore.token && !authStore.user) {
    try {
      await authStore.fetchCurrentUser()
    } catch (error) {
      console.error('移动端用户数据同步失败:', error)
    }
  }

  // 检查 token 是否过期
  if (authStore.token && !authStore.checkTokenExpiry()) {
    // Token 已过期，自动登出
    authStore.logout()

    // 如果目标页面需要认证，重定向到登录页
    if (requiresAuth) {
      next({ name: 'Login', query: { redirect: to.fullPath } })
      return
    }
  }

  if (requiresAuth && !authStore.isAuthenticated) {
    // 需要认证但未登录，重定向到登录页
    next({ name: 'Login', query: { redirect: to.fullPath } })
  } else if (requiresGuest && authStore.isAuthenticated) {
    // 已登录用户访问游客页面，重定向到首页
    next({ name: 'Home' })
  } else {
    next()
  }
})

// 路由切换后焦点移至主内容区，便于键盘与读屏用户
router.afterEach(() => {
  setTimeout(() => {
    const main = document.getElementById('main-content')
    if (main) main.focus({ preventScroll: true })
  }, 0)
})

export default router
