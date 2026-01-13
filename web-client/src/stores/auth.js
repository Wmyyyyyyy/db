import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { userApi } from '@/api/user'

export const useAuthStore = defineStore('auth', () => {
  // 从 localStorage 恢复 token 和 user
  const token = ref(localStorage.getItem('token') || '')
  const userDataStr = localStorage.getItem('user')
  const user = ref(userDataStr ? JSON.parse(userDataStr) : null)

  const isAuthenticated = computed(() => !!token.value && !!user.value)

  function setToken(newToken) {
    token.value = newToken
    if (newToken) {
      localStorage.setItem('token', newToken)
    } else {
      localStorage.removeItem('token')
    }
  }

  function setUser(userData) {
    user.value = userData
    if (userData) {
      localStorage.setItem('user', JSON.stringify(userData))
    } else {
      localStorage.removeItem('user')
    }
  }

  async function fetchCurrentUser() {
    if (!token.value) {
      return null
    }

    try {
      const response = await userApi.getCurrentUser()
      setUser(response.data)
      return response.data
    } catch (error) {
      console.error('获取当前用户信息失败:', error)
      // 如果获取失败，清除无效的 token
      logout()
      return null
    }
  }

  async function initAuth() {
    // 如果有 token 但没有 user，尝试获取用户信息
    if (token.value && !user.value) {
      await fetchCurrentUser()
    }
  }

  function logout() {
    token.value = ''
    user.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  return {
    token,
    user,
    isAuthenticated,
    setToken,
    setUser,
    fetchCurrentUser,
    initAuth,
    logout,
  }
})
