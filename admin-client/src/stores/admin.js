import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import adminAuthAPI from '@/api/admin/auth'

/**
 * 管理后台核心状态库
 * 负责管理用户认证、权限及会话同步
 */
/* eslint-disable max-lines-per-function */
export const useAdminStore = defineStore('admin', () => {
  // 认证模式：'token' (手动管理 Header) 或 'cookie' (HttpOnly 安全模式)
  const authMode = import.meta.env.VITE_AUTH_MODE || 'token'

  // 核心状态
  const token = ref(authMode === 'token' ? localStorage.getItem('admin_token') || '' : '')
  const tokenExpiry = ref(
    authMode === 'token' ? localStorage.getItem('admin_token_expiry') || null : null
  )
  const adminUser = ref(null)

  /**
   * 计算属性：判断当前是否已认证
   * cookie 模式下依赖用户信息是否存在，token 模式下依赖 token 是否存在
   */
  const isAuthenticated = computed(() => {
    if (authMode === 'cookie') {
      return !!adminUser.value
    }

    // token 模式下同时检查 token 是否存在及是否过期
    if (!token.value) {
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

  /**
   * 设置令牌及过期时间 (仅在 token 模式下持久化并存储)
   * @param {string} newToken - 新的 JWT 令牌
   * @param {number} expiresIn - 过期时间（秒）
   */
  function setToken(newToken, expiresIn = 86400) {
    if (authMode !== 'token') {
      return
    }

    token.value = newToken
    if (newToken) {
      localStorage.setItem('admin_token', newToken)

      // 设置过期时间 (当前时间 + 有效期)
      const expiry = Date.now() + expiresIn * 1000
      tokenExpiry.value = expiry.toString()
      localStorage.setItem('admin_token_expiry', expiry.toString())

      // eslint-disable-next-line no-console
      console.log(`[AdminStore] Token 已设置，过期时间: ${new Date(expiry).toLocaleString()}`)
    } else {
      localStorage.removeItem('admin_token')
      localStorage.removeItem('admin_token_expiry')
      tokenExpiry.value = null
    }
  }

  /**
   * 检查 Token 是否过期，并处理即将过期的情况
   * @returns {boolean} true 表示有效，false 表示已过期
   */
  function checkTokenExpiry() {
    if (authMode !== 'token' || !token.value) {
      return true
    }

    if (tokenExpiry.value) {
      const now = Date.now()
      const expiry = parseInt(tokenExpiry.value)

      if (now >= expiry) {
        console.warn('[AdminStore] Token 已过期')
        logout()
        return false
      }

      // 如果剩余时间少于 1 小时，尝试自动刷新
      const remaining = expiry - now
      if (remaining < 3600 * 1000) {
        // eslint-disable-next-line no-console
        console.log(
          `[AdminStore] Token 即将过期 (${Math.floor(remaining / 60000)} 分钟)，尝试静默刷新`
        )
        refreshToken().catch(err => console.error('[AdminStore] 自动刷新失败:', err))
      }
    }

    return true
  }

  /**
   * 刷新 Token
   */
  async function refreshToken() {
    if (authMode !== 'token' || !token.value) {
      return
    }

    try {
      const response = await adminAuthAPI.refreshToken()
      // 注意：拦截器已处理 res.code !== 200，此处 response 直接为 payload
      if (response && response.token) {
        setToken(response.token, response.expires_in || 86400)
        return true
      }
      return false
    } catch (error) {
      console.error('[AdminStore] 刷新 Token 异常:', error)
      return false
    }
  }

  /**
   * 获取并更新当前管理员信息
   */
  async function fetchAdminUser() {
    try {
      const response = await adminAuthAPI.getProfile()
      if (response) {
        setAdminUser(response)
        return response
      }
    } catch (error) {
      console.error('[AdminStore] 获取用户信息失败:', error)
      if (authMode === 'cookie') {
        logout()
      }
      throw error
    }
  }

  /**
   * 设置管理员用户信息
   * @param {Object} userData - 用户对象
   */
  function setAdminUser(userData) {
    adminUser.value = userData
  }

  // 别名，用于保持代码一致性
  const setUser = setAdminUser

  /**
   * 退出登录
   * 清空状态并移除可能的本地存储
   */
  function logout() {
    token.value = ''
    tokenExpiry.value = null
    adminUser.value = null
    if (authMode === 'token') {
      localStorage.removeItem('admin_token')
      localStorage.removeItem('admin_token_expiry')
    }
  }

  return {
    token,
    tokenExpiry,
    adminUser,
    user: adminUser,
    isAuthenticated,
    authMode,
    setToken,
    setAdminUser,
    setUser,
    fetchAdminUser,
    logout,
    checkTokenExpiry,
    refreshToken,
  }
})
/* eslint-enable max-lines-per-function */
