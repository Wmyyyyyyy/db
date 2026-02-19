import { createRouter, createWebHistory } from 'vue-router'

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
  {
    path: '/search',
    name: 'SearchResult',
    component: () => import('@/views/search/SearchResult.vue'),
  },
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
  {
    path: '/notifications',
    name: 'NotificationCenter',
    component: () => import('@/views/notification/NotificationCenter.vue'),
    meta: { requiresAuth: true },
  },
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
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

function getAuthStore() {
  try {
    const pinia = window.__PINIA__
    if (pinia && pinia.state && pinia.state.value && pinia.state.value.auth) {
      return {
        token: pinia.state.value.auth.token,
        user: pinia.state.value.auth.user,
        isAuthenticated: pinia.state.value.auth.token && pinia.state.value.auth.user,
        checkTokenExpiry: () => {
          const tokenExpiry = pinia.state.value.auth.tokenExpiry
          const token = pinia.state.value.auth.token
          if (!token) return false
          if (tokenExpiry) {
            const now = Date.now()
            const expiry = parseInt(tokenExpiry)
            if (now >= expiry) return false
          }
          return true
        },
        logout: () => {
          pinia.state.value.auth.token = ''
          pinia.state.value.auth.user = null
          pinia.state.value.auth.tokenExpiry = null
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          localStorage.removeItem('token_expiry')
        },
        fetchCurrentUser: async () => {
          const { userApi } = await import('@/api/user')
          const response = await userApi.getCurrentUser()
          pinia.state.value.auth.user = response.data
          localStorage.setItem('user', JSON.stringify(response.data))
          return response.data
        },
      }
    }
  } catch (error) {
    console.warn('获取 authStore 失败:', error)
  }
  return null
}

router.beforeEach(async (to, from, next) => {
  const authStore = getAuthStore()
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  const requiresGuest = to.matched.some(record => record.meta.requiresGuest)

  const isMobile = window.innerWidth < 768
  if (isMobile && authStore && authStore.token && !authStore.user) {
    try {
      await authStore.fetchCurrentUser()
    } catch (error) {
      console.error('移动端用户数据同步失败:', error)
    }
  }

  if (authStore && authStore.token && !authStore.checkTokenExpiry()) {
    authStore.logout()

    if (requiresAuth) {
      next({ name: 'Login', query: { redirect: to.fullPath } })
      return
    }
  }

  if (requiresAuth && (!authStore || !authStore.isAuthenticated)) {
    next({ name: 'Login', query: { redirect: to.fullPath } })
  } else if (requiresGuest && authStore && authStore.isAuthenticated) {
    next({ name: 'Home' })
  } else {
    next()
  }
})

router.afterEach(() => {
  setTimeout(() => {
    const main = document.getElementById('main-content')
    if (main) main.focus({ preventScroll: true })
  }, 0)
})

export default router
