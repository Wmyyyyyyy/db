/**
 * 认证插件
 * 在应用启动时初始化认证状态
 */

import { useAuthStore } from '@/stores/auth'

export async function initAuth() {
  const authStore = useAuthStore()
  
  // 如果有 token 但没有 user，尝试获取用户信息
  if (authStore.token && !authStore.user) {
    try {
      await authStore.fetchCurrentUser()
    } catch (error) {
      console.error('初始化用户信息失败:', error)
      // 如果获取失败，清除无效的认证信息
      authStore.logout()
    }
  }
}

export default {
  install(app) {
    // 在应用挂载前初始化认证状态
    initAuth()
  }
}
