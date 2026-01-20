import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useAdminStore = defineStore('admin', () => {
  const token = ref(localStorage.getItem('admin_token') || '')
  const adminUser = ref(null)

  const isAuthenticated = computed(() => !!token.value)

  function setToken(newToken) {
    token.value = newToken
    if (newToken) {
      localStorage.setItem('admin_token', newToken)
    } else {
      localStorage.removeItem('admin_token')
    }
  }

  function setAdminUser(userData) {
    adminUser.value = userData
  }

  function setUser(userData) {
    adminUser.value = userData
  }

  function logout() {
    token.value = ''
    adminUser.value = null
    localStorage.removeItem('admin_token')
  }

  return {
    token,
    adminUser,
    user: adminUser, // 别名，用于兼容同步管理器
    isAuthenticated,
    setToken,
    setAdminUser,
    setUser,
    logout,
  }
})
