import { createApp, watch } from 'vue'
import { createPinia } from 'pinia'
import { createHead } from '@vueuse/head'
import { ElMessage } from 'element-plus'

import './assets/styles/tailwind.css'
import './styles/theme.css'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import 'element-plus/es/components/notification/style/css'
import './styles/element-overrides.css'
import './styles/responsive.css'

import { lazyLoadDirective, lazyBgDirective } from './composables/useLazyLoad'
import { clickOutside } from './directives/clickOutside'
import { initAuth } from './plugins/auth'
import { userSyncManager } from './utils/user-sync'
import { enableSecurityMeasures } from './utils/security'
import router from './router'
import App from './App.vue'
import { setAuthProvider } from './utils/request'
import { useAuthStore } from './stores/auth'

const AUTH_ROUTE_PATHS = new Set(['/login', '/register', '/forgot-password'])

async function bootstrap() {
  const app = createApp(App)
  const pinia = createPinia()
  const head = createHead()

  app.use(pinia)
  window.__PINIA__ = pinia

  let authStore = null
  try {
    authStore = useAuthStore()
    setAuthProvider({
      getToken: () => authStore.token,
      isTokenValid: () => authStore.checkTokenExpiry(),
      isTokenNearExpiry: () => {
        try {
          const tokenExpiry = authStore.tokenExpiry
          if (!tokenExpiry) return false
          const now = Date.now()
          const expiry = parseInt(tokenExpiry)
          const remaining = expiry - now
          return remaining > 0 && remaining < 60 * 60 * 1000
        } catch {
          return false
        }
      },
      refreshToken: () => authStore.refreshToken(),
      logout: () => authStore.logout(),
    })
  } catch (error) {
    console.warn('Failed to configure auth provider:', error)
  }

  try {
    await initAuth()
  } catch (error) {
    console.warn('Auth initialization failed:', error)
  }

  app.use(router)
  window.__VUE_ROUTER__ = router

  if (authStore) {
    watch(
      () => authStore.needsRelogin,
      value => {
        if (!value) return

        const currentPath = router.currentRoute.value.path
        if (AUTH_ROUTE_PATHS.has(currentPath)) return

        ElMessage.error('登录状态失效，请重新登录')
        const redirect = router.currentRoute.value.fullPath
        try {
          router.replace({
            name: 'Login',
            query: redirect ? { redirect } : undefined,
          })
        } catch {
          window.location.href = '/login'
        }
      },
    )
  }

  app.use(head)
  app.directive('lazy', lazyLoadDirective)
  app.directive('lazy-bg', lazyBgDirective)
  app.directive('click-outside', clickOutside)

  app.mount('#app')

  enableSecurityMeasures()
  userSyncManager.init()
  userSyncManager.startAutoSync()
  window.__USER_SYNC_MANAGER__ = userSyncManager
}

bootstrap().catch(error => {
  console.error('Application bootstrap failed:', error)
})
