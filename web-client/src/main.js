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

function isInjectedScriptStackOverflow(message, source) {
  if (!String(message || '').includes('Maximum call stack size exceeded')) {
    return false
  }

  const scriptSource = String(source || '')
  if (!scriptSource) return false

  return (
    /jquery-3\.3\.1(\.min)?\.js/i.test(scriptSource)
    || scriptSource.startsWith('chrome-extension://')
    || scriptSource.startsWith('moz-extension://')
    || scriptSource.startsWith('safari-web-extension://')
  )
}

function registerExternalErrorGuard() {
  if (typeof window === 'undefined') {
    return () => {}
  }

  const onError = event => {
    if (!isInjectedScriptStackOverflow(event?.message, event?.filename)) {
      return
    }

    event.preventDefault?.()
    event.stopImmediatePropagation?.()
    console.warn('[Ignored external stack-overflow script error]', {
      message: event?.message,
      filename: event?.filename,
    })
  }

  const onUnhandledRejection = event => {
    const reason = event?.reason
    const message = String(reason?.message || reason || '')
    const stack = String(reason?.stack || '')
    if (!message.includes('Maximum call stack size exceeded')) return
    if (!/jquery-3\.3\.1(\.min)?\.js|chrome-extension:\/\/|moz-extension:\/\/|safari-web-extension:\/\//i.test(stack)) {
      return
    }

    event.preventDefault?.()
    console.warn('[Ignored external stack-overflow promise rejection]', { message, stack })
  }

  window.addEventListener('error', onError, true)
  window.addEventListener('unhandledrejection', onUnhandledRejection)

  return () => {
    window.removeEventListener('error', onError, true)
    window.removeEventListener('unhandledrejection', onUnhandledRejection)
  }
}

async function bootstrap() {
  const disposeErrorGuard = registerExternalErrorGuard()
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
      refreshToken: options => authStore.refreshToken(options),
      logout: options => authStore.logout(options),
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

  window.addEventListener(
    'beforeunload',
    () => {
      disposeErrorGuard()
    },
    { once: true },
  )
}

bootstrap().catch(error => {
  console.error('Application bootstrap failed:', error)
})

