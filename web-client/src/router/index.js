import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const DEFAULT_ROUTE_HEAD = Object.freeze({
  title: '静心启慧 - 心有静，慧有启',
  description: '静心启慧是一个专注于中国传统文化的社区博客平台，提供博客、专栏等功能。',
  keywords: '传统文化,博客,专栏,社区',
})

function upsertMetaTag(name, content) {
  if (typeof document === 'undefined') return
  let meta = document.head.querySelector(`meta[name="${name}"]`)
  if (!meta) {
    meta = document.createElement('meta')
    meta.setAttribute('name', name)
    document.head.appendChild(meta)
  }
  meta.setAttribute('content', content || '')
}

function resolveRouteHead(to) {
  const routeHead = [...to.matched]
    .reverse()
    .map(record => record.meta?.head)
    .find(Boolean)

  return {
    ...DEFAULT_ROUTE_HEAD,
    ...(routeHead || {}),
  }
}

function applyRouteHead(to) {
  if (typeof document === 'undefined') return
  const head = resolveRouteHead(to)
  document.title = head.title || DEFAULT_ROUTE_HEAD.title
  upsertMetaTag('description', head.description || DEFAULT_ROUTE_HEAD.description)
  upsertMetaTag('keywords', head.keywords || DEFAULT_ROUTE_HEAD.keywords)
}

const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import(/* webpackChunkName: "home" */ '@/views/Home.vue'),
    meta: {
      head: {
        title: '首页 - 静心启慧',
        description: '静心启慧 - 心有静，慧有启。',
        keywords: '传统文化,博客,专栏,社区,静心启慧',
      },
    },
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import(/* webpackChunkName: "auth" */ '@/views/auth/Login.vue'),
    meta: { requiresGuest: true },
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import(/* webpackChunkName: "auth" */ '@/views/auth/Register.vue'),
    meta: { requiresGuest: true },
  },
  {
    path: '/forgot-password',
    name: 'ForgotPassword',
    component: () => import(/* webpackChunkName: "auth" */ '@/views/auth/ForgotPassword.vue'),
    meta: { requiresGuest: true },
  },
  {
    path: '/user/:id',
    name: 'Profile',
    component: () => import(/* webpackChunkName: "user" */ '@/views/user/Profile.vue'),
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import(/* webpackChunkName: "user" */ '@/views/user/Settings.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/sessions',
    name: 'Sessions',
    component: () => import(/* webpackChunkName: "user" */ '@/views/user/Sessions.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/account/deletion',
    name: 'AccountDeletion',
    component: () => import(/* webpackChunkName: "user" */ '@/views/user/AccountDeletion.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/my-blogs',
    name: 'MyBlogs',
    component: () => import(/* webpackChunkName: "user" */ '@/views/user/MyBlogs.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/my-collections',
    name: 'MyCollections',
    component: () => import(/* webpackChunkName: "user" */ '@/views/user/MyCollections.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/my-following',
    name: 'MyFollowing',
    component: () => import(/* webpackChunkName: "user" */ '@/views/user/MyFollowing.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/user/:id/following',
    name: 'UserFollowing',
    component: () => import(/* webpackChunkName: "user" */ '@/views/user/MyFollowing.vue'),
  },
  {
    path: '/blogs',
    name: 'BlogList',
    component: () => import(/* webpackChunkName: "blog" */ '@/views/blog/BlogList.vue'),
  },
  {
    path: '/blog/create',
    name: 'BlogCreate',
    component: () => import(/* webpackChunkName: "blog" */ '@/views/blog/BlogCreate.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/blog/:id/edit',
    name: 'BlogEdit',
    component: () => import(/* webpackChunkName: "blog" */ '@/views/blog/BlogEdit.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/blog/:id/:slug?',
    name: 'BlogDetail',
    component: () => import(/* webpackChunkName: "blog" */ '@/views/blog/BlogDetail.vue'),
  },
  {
    path: '/columns',
    name: 'ColumnList',
    component: () => import(/* webpackChunkName: "column" */ '@/views/column/ColumnList.vue'),
  },
  {
    path: '/columns/create',
    name: 'ColumnCreate',
    component: () => import(/* webpackChunkName: "column" */ '@/views/column/ColumnCreate.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/columns/:id/edit',
    name: 'ColumnEdit',
    component: () => import(/* webpackChunkName: "column" */ '@/views/column/ColumnEdit.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/columns/:id/:slug?',
    name: 'ColumnDetail',
    component: () => import(/* webpackChunkName: "column" */ '@/views/column/ColumnDetail.vue'),
  },
  {
    path: '/search',
    name: 'SearchResult',
    component: () => import(/* webpackChunkName: "search" */ '@/views/search/SearchResult.vue'),
  },
  {
    path: '/dynamics',
    name: 'DynamicFeed',
    component: () => import(/* webpackChunkName: "dynamics" */ '@/views/dynamics/DynamicFeed.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/dynamics/create',
    name: 'DynamicCreate',
    component: () => import(/* webpackChunkName: "dynamics" */ '@/views/dynamics/DynamicCreate.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/dynamics/:id/:slug?',
    name: 'DynamicDetail',
    component: () => import(/* webpackChunkName: "dynamics" */ '@/views/dynamics/DynamicDetail.vue'),
  },
  {
    path: '/notifications',
    name: 'NotificationCenter',
    component: () => import(/* webpackChunkName: "notifications" */ '@/views/notification/NotificationCenter.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/help',
    name: 'Help',
    component: () => import(/* webpackChunkName: "info" */ '@/views/info/Help.vue'),
  },
  {
    path: '/terms',
    name: 'Terms',
    component: () => import(/* webpackChunkName: "info" */ '@/views/info/Legal.vue'),
    meta: { scrollTo: 'terms' },
  },
  {
    path: '/privacy',
    name: 'Privacy',
    component: () => import(/* webpackChunkName: "info" */ '@/views/info/Legal.vue'),
    meta: { scrollTo: 'privacy' },
  },
  {
    path: '/copyright',
    name: 'Copyright',
    component: () => import(/* webpackChunkName: "info" */ '@/views/info/Legal.vue'),
    meta: { scrollTo: 'copyright' },
  },

  // ========== 管理员路由 ==========
  {
    path: '/admin/columns',
    name: 'SystemColumnManage',
    component: () => import(/* webpackChunkName: "admin" */ '@/views/admin/SystemColumnManage.vue'),
    meta: { requiresAuth: true, requiresAdmin: true },
  },
  {
    path: '/admin/columns/system/create',
    name: 'SystemColumnCreate',
    component: () => import(/* webpackChunkName: "admin" */ '@/views/admin/SystemColumnForm.vue'),
    meta: { requiresAuth: true, requiresAdmin: true },
  },
  {
    path: '/admin/columns/system/:id/edit',
    name: 'SystemColumnEdit',
    component: () => import(/* webpackChunkName: "admin" */ '@/views/admin/SystemColumnForm.vue'),
    meta: { requiresAuth: true, requiresAdmin: true },
  },
  {
    path: '/admin/columns/:id/stats',
    name: 'ColumnStatsDashboard',
    component: () => import(/* webpackChunkName: "admin" */ '@/views/admin/ColumnStatsDashboard.vue'),
    meta: { requiresAuth: true, requiresAdmin: true },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

let authStoreInstance = null

function getAuthStore() {
  if (typeof window === 'undefined') return null

  if (authStoreInstance) return authStoreInstance

  try {
    const pinia = window.__PINIA__
    if (!pinia) return null

    const piniaInstance = pinia._s instanceof Map ? pinia._s.get('auth') : null
    if (piniaInstance) {
      authStoreInstance = piniaInstance
      return authStoreInstance
    }

    authStoreInstance = useAuthStore()
    return authStoreInstance
  } catch (error) {
    console.warn('获取 authStore 失败:', error)
  }
  return null
}

router.beforeEach(async (to, from, next) => {
  const authStore = getAuthStore()
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  const requiresGuest = to.matched.some(record => record.meta.requiresGuest)
  const requiresAdmin = to.matched.some(record => record.meta.requiresAdmin)

  if (authStore && authStore.token && !authStore.checkTokenExpiry()) {
    authStore.logout()
  }

  // 认证页只需要判断登录态，不在这里触发用户信息请求，避免 401 -> push('/login') 递归。
  if (authStore && authStore.token && !authStore.user && !requiresGuest) {
    try {
      await authStore.fetchCurrentUser()
    } catch (error) {
      console.error('移动端用户数据同步失败:', error)
    }
  }

  if (requiresAuth && (!authStore || !authStore.isAuthenticated)) {
    next({ name: 'Login', query: { redirect: to.fullPath } })
  } else if (requiresGuest && authStore && authStore.isAuthenticated) {
    next({ name: 'Home' })
  } else if (requiresAdmin) {
    // 检查管理员权限
    if (!authStore || !authStore.isAuthenticated) {
      next({ name: 'Login', query: { redirect: to.fullPath } })
    } else if (!authStore.user?.is_staff && !authStore.user?.is_admin) {
      // 用户不是管理员，重定向到首页或显示无权限页面
      next({ name: 'Home' })
      // 可以在这里添加一个提示消息
      if (typeof window !== 'undefined') {
        setTimeout(() => {
          const ElMessage = window.__VUE_EL_MESSAGE__
          if (ElMessage) {
            ElMessage.error('您没有管理员权限')
          }
        }, 100)
      }
    } else {
      next()
    }
  } else {
    next()
  }
})

router.afterEach(to => {
  applyRouteHead(to)

  setTimeout(() => {
    const main = document.getElementById('main-content')
    if (main) main.focus({ preventScroll: true })
  }, 0)
})

export default router
