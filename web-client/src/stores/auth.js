import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { userApi } from '@/api/user'
import { authApi } from '@/api/auth'

const TOKEN_KEY = 'token'
const USER_KEY = 'user'
const TOKEN_EXPIRY_KEY = 'token_expiry'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem(TOKEN_KEY) || '')
  const tokenExpiry = ref(localStorage.getItem(TOKEN_EXPIRY_KEY) || null)

  let userData = null
  try {
    const userDataStr = localStorage.getItem(USER_KEY)
    userData = userDataStr ? JSON.parse(userDataStr) : null
  } catch (error) {
    console.error('解析用户数据失败:', error)
    localStorage.removeItem(USER_KEY)
  }
  const user = ref(userData)

  const isAuthenticated = computed(() => {
    if (!token.value || !user.value) {
      return false
    }

    if (tokenExpiry.value) {
      const now = Date.now()
      const expiry = parseInt(tokenExpiry.value)
      if (now >= expiry) {
        return false
      }
    }

    return true
  })

  function setToken(newToken, expiresIn = 24 * 60 * 60 * 1000) {
    token.value = newToken

    if (newToken) {
      localStorage.setItem(TOKEN_KEY, newToken)

      const expiry = Date.now() + expiresIn
      tokenExpiry.value = expiry.toString()
      localStorage.setItem(TOKEN_EXPIRY_KEY, expiry.toString())

      console.log('Token 已设置，过期时间:', new Date(expiry).toLocaleString())
    } else {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(TOKEN_EXPIRY_KEY)
      tokenExpiry.value = null
    }
  }

  function setUser(userData) {
    user.value = userData

    if (userData) {
      try {
        localStorage.setItem(USER_KEY, JSON.stringify(userData))
      } catch (error) {
        console.error('保存用户信息失败:', error)
        localStorage.removeItem(USER_KEY)
      }
    } else {
      localStorage.removeItem(USER_KEY)
    }
  }

  function checkTokenExpiry() {
    if (!token.value) {
      return false
    }

    if (tokenExpiry.value) {
      const now = Date.now()
      const expiry = parseInt(tokenExpiry.value)

      if (now >= expiry) {
        console.warn('Token 已过期')
        return false
      }

      const remainingTime = expiry - now
      if (remainingTime < 60 * 60 * 1000) {
        console.warn('Token 即将过期，剩余时间:', Math.floor(remainingTime / 60000), '分钟')
        refreshToken().catch(err => {
          console.error('自动刷新token失败:', err)
        })
      }
    }

    return true
  }

  async function refreshToken() {
    if (!token.value) {
      return false
    }

    try {
      console.log('正在刷新token...')
      const response = await authApi.refreshToken()

      if (response.code === 200 && response.data) {
        const newToken = response.data.token
        const expiresIn = response.data.expires_in
          ? response.data.expires_in * 1000
          : 24 * 60 * 60 * 1000

        setToken(newToken, expiresIn)
        console.log('Token刷新成功')
        return true
      }

      return false
    } catch (error) {
      console.error('刷新token失败:', error)
      logout()
      return false
    }
  }

  async function fetchCurrentUser() {
    if (!token.value || !checkTokenExpiry()) {
      return null
    }

    try {
      const response = await userApi.getCurrentUser()
      setUser(response.data)
      return response.data
    } catch (error) {
      console.error('获取当前用户信息失败:', error)
      logout()
      return null
    }
  }

  async function initAuth() {
    if (!checkTokenExpiry()) {
      return
    }

    if (token.value && !user.value) {
      await fetchCurrentUser()
    }
  }

  function logout() {
    token.value = ''
    user.value = null
    tokenExpiry.value = null

    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    localStorage.removeItem(TOKEN_EXPIRY_KEY)

    try {
      if (window.__USER_SYNC_MANAGER__) {
        window.__USER_SYNC_MANAGER__.stopAutoSync()
      }
    } catch (error) {
      console.warn('停止用户同步失败:', error)
    }

    console.log('用户已登出')
  }

  return {
    token,
    user,
    tokenExpiry,
    isAuthenticated,
    setToken,
    setUser,
    checkTokenExpiry,
    refreshToken,
    fetchCurrentUser,
    initAuth,
    logout,
  }
})
