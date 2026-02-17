/**
 * 认证插件
 * 在应用启动时初始化认证状态
 */

import { useAuthStore } from '@/stores/auth'

export async function initAuth() {
  const authStore = useAuthStore()

  if (authStore.token && !authStore.user) {
    try {
      await authStore.fetchCurrentUser()
    } catch (error) {
      console.error('初始化用户信息失败:', error)
      authStore.logout()
    }
  }
}

export default {
  install(_app) {
    // 在应用挂载前初始化认证状态
    initAuth()
  },
}
