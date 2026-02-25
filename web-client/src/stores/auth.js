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
  const needsRelogin = ref(false)

  let refreshPromise = null

  let userData = null
  try {
    const userDataStr = localStorage.getItem(USER_KEY)
    userData = userDataStr ? JSON.parse(userDataStr) : null
  } catch (error) {
    console.error('Failed to parse user data:', error)
    localStorage.removeItem(USER_KEY)
  }

  const user = ref(userData)

  const isAuthenticated = computed(() => {
    if (!token.value || !user.value) {
      return false
    }

    if (tokenExpiry.value) {
      const now = Date.now()
      const expiry = parseInt(tokenExpiry.value, 10)
      if (now >= expiry) {
        return false
      }
    }

    return true
  })

  function clearLocalAuthState() {
    token.value = ''
    user.value = null
    tokenExpiry.value = null

    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    localStorage.removeItem(TOKEN_EXPIRY_KEY)
  }

  function setToken(newToken, expiresIn = 24 * 60 * 60 * 1000) {
    token.value = newToken

    if (newToken) {
      localStorage.setItem(TOKEN_KEY, newToken)

      const expiry = Date.now() + expiresIn
      tokenExpiry.value = expiry.toString()
      localStorage.setItem(TOKEN_EXPIRY_KEY, expiry.toString())
      needsRelogin.value = false
      return
    }

    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(TOKEN_EXPIRY_KEY)
    tokenExpiry.value = null
  }

  function setUser(nextUserData) {
    user.value = nextUserData

    if (nextUserData) {
      try {
        localStorage.setItem(USER_KEY, JSON.stringify(nextUserData))
      } catch (error) {
        console.error('Failed to persist user data:', error)
        localStorage.removeItem(USER_KEY)
      }
      return
    }

    localStorage.removeItem(USER_KEY)
  }

  function checkTokenExpiry() {
    if (!token.value) {
      return false
    }

    if (tokenExpiry.value) {
      const now = Date.now()
      const expiry = parseInt(tokenExpiry.value, 10)

      if (now >= expiry) {
        return false
      }
    }

    return true
  }

  async function refreshToken(options = {}) {
    const { maxRetries = 2, retryDelay = 1000 } = options

    if (!token.value) {
      needsRelogin.value = true
      return false
    }

    if (refreshPromise) {
      return refreshPromise
    }

    refreshPromise = (async () => {
      let attempt = 0
      let lastError = null

      while (attempt <= maxRetries) {
        try {
          const response = await authApi.refreshToken()

          if (response && response.code === 200 && response.data?.token) {
            const newToken = response.data.token
            const expiresIn = response.data.expires_in
              ? response.data.expires_in * 1000
              : 24 * 60 * 60 * 1000

            setToken(newToken, expiresIn)
            needsRelogin.value = false
            return true
          }

          lastError = new Error('Unexpected refresh token response')
          break
        } catch (error) {
          lastError = error
          attempt += 1
          if (attempt > maxRetries) {
            break
          }
          const delay = retryDelay * Math.pow(2, attempt - 1)
          await new Promise(resolve => setTimeout(resolve, delay))
        }
      }

      needsRelogin.value = true
      await logout({ remote: false })

      if (lastError) {
        throw lastError
      }
      return false
    })()

    try {
      return await refreshPromise
    } finally {
      refreshPromise = null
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
      const status = error?.response?.status
      if (status === 401 || status === 403) {
        await logout({ remote: false })
      }
      console.error('Failed to fetch current user:', error)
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

  async function logout(options = {}) {
    const { remote = true } = options
    const currentToken = token.value

    if (remote && currentToken) {
      try {
        await authApi.logout()
      } catch (error) {
        console.warn('Remote logout failed:', error)
      }
    }

    clearLocalAuthState()

    try {
      if (window.__USER_SYNC_MANAGER__) {
        window.__USER_SYNC_MANAGER__.stopAutoSync()
      }
    } catch (error) {
      console.warn('Failed to stop user sync manager:', error)
    }

    return true
  }

  return {
    token,
    user,
    tokenExpiry,
    isAuthenticated,
    needsRelogin,
    setToken,
    setUser,
    checkTokenExpiry,
    refreshToken,
    fetchCurrentUser,
    initAuth,
    logout,
  }
})
