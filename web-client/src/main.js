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
import { preloadVditorResources } from './composables/useBlogEditor'
import { clickOutside } from './directives/clickOutside'
import { initAuth } from './plugins/auth'
import { userSyncManager } from './utils/user-sync'
import { enableSecurityMeasures } from './utils/security'
import { initEnvConfig } from './utils/envConfig'
import router from './router'
import App from './App.vue'
import { setAuthProvider } from './utils/request'
import { useAuthStore } from './stores/auth'

const AUTH_ROUTE_PATHS = new Set(['/login', '/register', '/forgot-password'])

// 全局错误处理 - 捕获未处理的 JavaScript 错误
window.addEventListener('error', function (e) {
  if (e.error && e.error.message && e.error.message.includes('unexpected error occurred 5')) {
    console.error('Caught specific error: "An unexpected error occurred 5 undefined"')
    // 这个错误通常与某些第三方库或未处理的 Promise 有关
    e.preventDefault()
    return true
  }
})

// 全局 Promise 拒绝处理
window.addEventListener('unhandledrejection', function (e) {
  if (e.reason && e.reason.message && e.reason.message.includes('unexpected error occurred 5')) {
    console.error('Caught specific promise rejection: "An unexpected error occurred 5 undefined"')
    e.preventDefault()
    return true
  }
})

function isInjectedScriptStackOverflow(message, source) {
  if (!String(message || '').includes('Maximum call stack size exceeded')) {
    return false
  }

  const scriptSource = String(source || '')
  if (!scriptSource) return false

  return (
    /jquery-3\.3\.1(\.min)?\.js/i.test(scriptSource) ||
    scriptSource.startsWith('chrome-extension://') ||
    scriptSource.startsWith('moz-extension://') ||
    scriptSource.startsWith('safari-web-extension://')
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

    // 处理外部脚本的栈溢出错误
    if (
      message.includes('Maximum call stack size exceeded') &&
      /jquery-3\.3\.1(\.min)?\.js|chrome-extension:\/\/|moz-extension:\/\/|safari-web-extension:\/\//i.test(
        stack
      )
    ) {
      event.preventDefault?.()
      console.warn('[Ignored external stack-overflow promise rejection]', { message, stack })
      return
    }

    // 记录所有未处理的 Promise 拒绝
    console.error('[Unhandled Promise Rejection]', {
      message: message,
      stack: stack,
      reason: reason,
    })
  }

  window.addEventListener('error', onError, true)
  window.addEventListener('unhandledrejection', onUnhandledRejection)

  return () => {
    window.removeEventListener('error', onError, true)
    window.removeEventListener('unhandledrejection', onUnhandledRejection)
  }
}

async function bootstrap() {
  // 初始化环境配置检查（生产环境重要）
  try {
    initEnvConfig()
  } catch (error) {
    console.error('[EnvConfig] 初始化失败:', error)
  }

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
      }
    )
  }

  app.use(head)
  app.directive('lazy', lazyLoadDirective)
  app.directive('lazy-bg', lazyBgDirective)
  app.directive('click-outside', clickOutside)

  app.mount('#app')

  // 预加载Vditor编辑器资源，加速后续编辑器初始化
  preloadVditorResources()

  enableSecurityMeasures()
  userSyncManager.init()
  userSyncManager.startAutoSync()
  window.__USER_SYNC_MANAGER__ = userSyncManager

  window.addEventListener(
    'beforeunload',
    () => {
      disposeErrorGuard()
    },
    { once: true }
  )
}

bootstrap().catch(error => {
  console.error('Application bootstrap failed:', error)
})
