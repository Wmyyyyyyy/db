import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { userApi } from '@/api/user'
import { authApi } from '@/api/auth'
import { userSyncManager } from '@/utils/user-sync'

// LocalStorage 键名常量
const TOKEN_KEY = 'token'
const USER_KEY = 'user'
const TOKEN_EXPIRY_KEY = 'token_expiry'

export const useAuthStore = defineStore('auth', () => {
  // 从 localStorage 恢复数据
  const token = ref(localStorage.getItem(TOKEN_KEY) || '')
  const tokenExpiry = ref(localStorage.getItem(TOKEN_EXPIRY_KEY) || null)

  // 安全地解析用户数据
  let userData = null
  try {
    const userDataStr = localStorage.getItem(USER_KEY)
    userData = userDataStr ? JSON.parse(userDataStr) : null
  } catch (error) {
    console.error('解析用户数据失败:', error)
    localStorage.removeItem(USER_KEY)
  }
  const user = ref(userData)

  // 计算属性：检查是否已认证（包括 token 过期检查）
  const isAuthenticated = computed(() => {
    if (!token.value || !user.value) {
      return false
    }

    // 检查 token 是否过期
    if (tokenExpiry.value) {
      const now = Date.now()
      const expiry = parseInt(tokenExpiry.value)
      if (now >= expiry) {
        console.warn('Token 已过期')
        return false
      }
    }

    return true
  })

  /**
   * 设置 token 和过期时间
   * @param {string} newToken - 新的 token
   * @param {number} expiresIn - 过期时间（毫秒），默认 24 小时
   */
  function setToken(newToken, expiresIn = 24 * 60 * 60 * 1000) {
    token.value = newToken

    if (newToken) {
      localStorage.setItem(TOKEN_KEY, newToken)

      // 设置过期时间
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

  /**
   * 设置用户信息
   * @param {object} userData - 用户数据
   */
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

  /**
   * 检查 token 是否过期
   * @returns {boolean} - true 表示未过期，false 表示已过期
   */
  function checkTokenExpiry() {
    if (!token.value) {
      return false
    }

    if (tokenExpiry.value) {
      const now = Date.now()
      const expiry = parseInt(tokenExpiry.value)

      if (now >= expiry) {
        console.warn('Token 已过期，自动登出')
        logout()
        return false
      }

      // 如果 token 即将过期（剩余时间少于 1 小时），尝试自动刷新
      const remainingTime = expiry - now
      if (remainingTime < 60 * 60 * 1000) {
        console.warn('Token 即将过期，剩余时间:', Math.floor(remainingTime / 60000), '分钟')
        // 异步刷新token，不阻塞当前请求
        refreshToken().catch(err => {
          console.error('自动刷新token失败:', err)
        })
      }
    }

    return true
  }

  /**
   * 刷新 token
   * @returns {Promise<boolean>} - 刷新是否成功
   */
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
      // 如果刷新失败，登出用户
      logout()
      return false
    }
  }

  /**
   * 获取当前用户信息
   * @returns {Promise<object|null>} - 用户数据或 null
   */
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
      // 如果获取失败，清除无效的 token
      logout()
      return null
    }
  }

  /**
   * 初始化认证状态
   */
  async function initAuth() {
    // 检查 token 是否过期
    if (!checkTokenExpiry()) {
      return
    }

    // 如果有 token 但没有 user，尝试获取用户信息
    if (token.value && !user.value) {
      await fetchCurrentUser()
    }
  }

  /**
   * 登出
   */
  function logout() {
    token.value = ''
    user.value = null
    tokenExpiry.value = null

    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    localStorage.removeItem(TOKEN_EXPIRY_KEY)

    // 停止用户同步
    userSyncManager.stopAutoSync()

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
