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
  // 问答相关路由
  {
    path: '/questions',
    name: 'QuestionList',
    component: () => import('@/views/qa/QuestionList.vue'),
  },
  {
    path: '/qa/create',
    name: 'QuestionCreate',
    component: () => import('@/views/qa/QuestionCreate.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/qa/:id',
    name: 'QuestionDetail',
    component: () => import('@/views/qa/QuestionDetail.vue'),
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
  // More routes will be added in later tasks
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// Navigation guard for authentication
router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  const requiresGuest = to.matched.some(record => record.meta.requiresGuest)
  
  if (requiresAuth && !authStore.isAuthenticated) {
    // Redirect to login if authentication is required
    next({ name: 'Login', query: { redirect: to.fullPath } })
  } else if (requiresGuest && authStore.isAuthenticated) {
    // Redirect to home if already authenticated and trying to access guest-only pages
    next({ name: 'Home' })
  } else {
    next()
  }
})

export default router
